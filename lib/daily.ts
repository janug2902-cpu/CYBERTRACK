import { z } from "zod";
import { createHash } from "node:crypto";
import { send } from "@vercel/queue";
import push from "web-push";
import { nextReminder } from "./reminders";

// Only send to browser push services, never to a caller-selected host or port.
export function validDestination(value: string) {
  try {
    const u = new URL(value);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      u.hash ||
      value !== u.href
    )
      return false;
    if (u.hostname === "fcm.googleapis.com")
      return /^\/(fcm\/send|wp)\//.test(u.pathname);
    if (u.hostname === "updates.push.services.mozilla.com")
      return u.pathname.startsWith("/wpush/");
    return (
      (u.hostname === "web.push.apple.com" ||
        /^[a-z0-9-]+\.push\.apple\.com$/.test(u.hostname) ||
        /^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname)) &&
      u.pathname.length > 1
    );
  } catch {
    return false;
  }
}
export const schedule = z.object({
  endpoint: z.string().max(2048).refine(validDestination),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  zone: z
    .string()
    .min(1)
    .max(80)
    .refine((zone) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }),
});
export const deviceKeys = z.object({
  publicKey: z.string().regex(/^B[\w-]{86}$/),
  privateKey: z.string().regex(/^[\w-]{43}$/),
});
export const delivery = schedule.extend({
  keys: deviceKeys,
  at: z.number().int().positive(),
});
type Delivery = z.infer<typeof delivery>;

export async function enqueue(
  device: Omit<Delivery, "at">,
  after = Date.now(),
) {
  const at = nextReminder(device.zone, device.time, after);
  const idempotencyKey = createHash("sha256")
    .update(device.endpoint + ":" + at)
    .digest("hex");
  await send(
    "study-reminders",
    { ...device, at },
    {
      idempotencyKey,
      delaySeconds: Math.max(1, Math.ceil((at - Date.now()) / 1000)),
      retentionSeconds: 3 * 86400,
    },
  );
}

export async function deliver(data: unknown) {
  const parsed = delivery.safeParse(data);
  if (!parsed.success) return;
  const { at, ...device } = parsed.data;
  const { endpoint, keys } = device;
  if (Math.abs(Date.now() - at) < 30 * 60000) {
    try {
      // A payload-free push wakes this installation only. The worker supplies the text.
      await push.sendNotification(
        { endpoint, keys: { p256dh: "", auth: "" } },
        null,
        {
          TTL: 900,
          timeout: 8000,
          topic: "cybertrack-study",
          vapidDetails: {
            ...keys,
            subject: "https://cybertrackjg.vercel.app/",
          },
        },
      );
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      if (code && code >= 400 && code < 500 && code !== 429) return; // Unsubscribed or revoked.
      throw Error("Push service unavailable");
    }
  }
  // Skip the repeated hour on the autumn DST transition.
  await enqueue(device, Math.max(Date.now(), at + 2 * 3600000));
}
