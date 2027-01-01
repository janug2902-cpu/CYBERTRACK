import { type NextRequest, NextResponse } from "next/server";
import push from "web-push";
import { deviceKeys, schedule, enqueue } from "@/lib/daily";
import { originOK } from "@/lib/server";

const keyName = "__Host-ct-registration";
export async function POST(req: NextRequest) {
  if (!originOK(req) || req.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 403 });
  if (process.env.VERCEL !== "1") return new Response(null, { status: 503 });
  if (Number(req.headers.get("content-length")) > 4096)
    return new Response(null, { status: 413 });
  const input = await req.json().catch(() => null);
  if (input?.action === "register") {
    // Each installation gets its own key pair. Only the public key goes into
    // PushManager. The temporary HttpOnly cookie bridges the two signup requests.
    const keys = push.generateVAPIDKeys();
    const res = NextResponse.json(
      { publicKey: keys.publicKey },
      { headers: { "Cache-Control": "no-store" } },
    );
    res.cookies.set(keyName, JSON.stringify(keys), {
      httpOnly: true,
      sameSite: "strict",
      secure: true,
      path: "/",
      maxAge: 300,
    });
    return res;
  }
  let value;
  try {
    value = JSON.parse(req.cookies.get(keyName)?.value || "null");
  } catch {
    return new Response(null, { status: 400 });
  }
  const keys = deviceKeys.safeParse(value),
    device = schedule.safeParse(input);
  if (
    !keys.success ||
    !device.success ||
    keys.data.publicKey !== input.publicKey
  )
    return new Response(null, { status: 400 });
  try {
    await enqueue({ ...device.data, keys: keys.data });
  } catch {
    return new Response(null, { status: 503 });
  }
  const res = NextResponse.json({ scheduled: true });
  res.cookies.set(keyName, "", {
    secure: true,
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return res;
}
