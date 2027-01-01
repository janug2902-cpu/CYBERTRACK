"use client";
import { useEffect, useState } from "react";
import {
  BellRing,
  ChevronRight,
  Download,
  Smartphone,
  CheckCheck,
} from "lucide-react";
import { elapsed, today, type Row } from "@/lib/model";
import { localClock, quietAt, reminders } from "@/lib/reminders";
import { useStore } from "./store";
type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
const enabledKey = "ct-system",
  dailyKey = "ct-daily";
const production = process.env.NODE_ENV === "production";
const swPath = production ? "/sw.js" : "/sw.js?dev";
function setting(key: string) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}
async function display(
  sw: ServiceWorkerRegistration,
  body: string,
  tag: string,
) {
  await sw.showNotification("CyberTrack", {
    body,
    tag,
    icon: "/icon-192.png",
    badge: "/badge.png",
  });
}
async function unsubscribe(sw: ServiceWorkerRegistration) {
  const sub = await sw.pushManager?.getSubscription();
  if (sub && !(await sub.unsubscribe()))
    throw Error("Reconnect to stop daily reminders.");
  localStorage.removeItem(dailyKey);
}

async function subscribe(
  sw: ServiceWorkerRegistration,
  time: string,
  zone: string,
) {
  async function request(data: object) {
    const response = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok)
      throw Error(
        "Daily scheduling is unavailable. You can still receive alerts while CyberTrack is open.",
      );
    return response.json();
  }
  await unsubscribe(sw);
  const { publicKey } = await request({ action: "register" });
  const key = Uint8Array.from(
    atob(publicKey.replace(/-/g, "+").replace(/_/g, "/") + "="),
    (c) => c.charCodeAt(0),
  );
  const sub = await sw.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key,
  });
  try {
    await request({ endpoint: sub.endpoint, time, zone, publicKey });
    localStorage.setItem(dailyKey, JSON.stringify({ time, zone }));
  } catch (e) {
    await sub.unsubscribe();
    throw e;
  }
}

export function useDevice(show: (name: string) => void) {
  const [prompt, setPrompt] = useState<InstallPrompt>(),
    [installed, setInstalled] = useState(false),
    [ios, setIOS] = useState(false),
    [sw, setSW] = useState<ServiceWorkerRegistration>(),
    [failed, setFailed] = useState(false),
    [permission, setPermission] = useState<
      NotificationPermission | "unsupported"
    >("unsupported"),
    [enabled, setEnabled] = useState(false),
    [daily, setDaily] = useState(""),
    [now, tick] = useState(0);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    function installedNow() {
      setInstalled(true);
      setPrompt(undefined);
    }
    function offer(e: Event) {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    }
    function refresh() {
      setPermission(
        "Notification" in window ? Notification.permission : "unsupported",
      );
      setEnabled(setting(enabledKey) === "on");
      setDaily(setting(dailyKey));
      tick(Date.now());
    }
    function messages(e: MessageEvent) {
      if (e.data?.type === "show-reminders") show("Notifications");
    }
    function hash() {
      if (location.hash === "#notifications") {
        show("Notifications");
        history.replaceState(null, "", location.pathname + location.search);
      }
    }
    hash();
    refresh();
    setIOS(
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    );
    if (
      standalone.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
      installedNow();
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installedNow);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("hashchange", hash);
    const id = setInterval(refresh, 30000);
    let alive = true;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", messages);
      navigator.serviceWorker
        .register(swPath, { updateViaCache: "none" })
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          if (!alive) return;
          setSW(reg);
          if (production) {
            const urls = performance
              .getEntriesByType("resource")
              .map((r) => r.name)
              .filter((url) =>
                url.startsWith(location.origin + "/_next/static/"),
              );
            reg.active?.postMessage({ type: "precache", urls });
          }
          if (setting(dailyKey))
            reg.pushManager
              ?.getSubscription()
              .then((sub) => {
                if (!sub) {
                  localStorage.removeItem(dailyKey);
                  refresh();
                }
              })
              .catch(() => {});
        })
        .catch(() => setFailed(true));
    } else setFailed(true);
    return () => {
      alive = false;
      clearInterval(id);
      navigator.serviceWorker?.removeEventListener("message", messages);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", installedNow);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("hashchange", hash);
    };
  }, [show]);
  return {
    installed,
    ios,
    prompt,
    setPrompt,
    sw,
    failed,
    permission,
    setPermission,
    enabled,
    setEnabled,
    daily,
    setDaily,
    now,
  };
}
type Device = ReturnType<typeof useDevice>;

export function useReminders(device: Device, rows: Row[], p?: Row) {
  const { sw, enabled, permission, daily, setDaily, now } = device;
  const date = new Date(now || Date.now()),
    day = today(p?.zone, date);
  const quiet = quietAt(localClock(p?.zone, date), p?.quietStart, p?.quietEnd);
  const alerts = p ? reminders(rows, p, day) : [];
  const timer = rows.find((r) => r.kind === "Session" && r.status === "Active");
  const finished =
    timer?.running && +timer.limit > 0 && elapsed(timer, now) >= +timer.limit
      ? timer.id
      : "";
  const on = !!p && p.notifications !== "Off";
  const due = alerts.filter((a) => a.due <= day).length;
  const body =
    due +
    " " +
    (due === 1 ? "item is" : "items are") +
    " due or overdue. Open your study list.";
  useEffect(() => {
    if (!sw || !p || !daily) return;
    let planned;
    try {
      planned = JSON.parse(daily);
    } catch {
      return;
    }
    if (
      !on ||
      !enabled ||
      permission !== "granted" ||
      planned.zone !== p.zone ||
      quietAt(planned.time, p.quietStart, p.quietEnd)
    ) {
      unsubscribe(sw)
        .then(() => setDaily(""))
        .catch(() => {});
    }
  }, [p, sw, on, daily, enabled, permission, setDaily, now]);
  useEffect(() => {
    if (!sw || !on || quiet || !enabled || permission !== "granted") return;
    async function once(kind: string, id: string, message: string) {
      const key = "ct-last-" + kind;
      if (!sw || setting(key) === id) return;
      try {
        localStorage.setItem(key, id);
        await display(sw, message, "ct-" + kind);
      } catch {
        localStorage.removeItem(key);
      }
    }
    if (finished && !p?.muted?.split(",").some((s) => s.trim() === "Session"))
      void once("timer", finished, "Your study timer has finished.");
    if (due && !daily) void once("due", day, body);
  }, [
    on,
    sw,
    permission,
    enabled,
    quiet,
    due,
    daily,
    day,
    body,
    finished,
    p?.muted,
    now,
  ]);
  return { alerts, day, quiet, on };
}

export function NotificationCenter({
  device,
  list,
}: {
  device: Device;
  list: ReturnType<typeof useReminders>;
}) {
  const { p, rows, open, browser } = useStore();
  const {
    installed,
    prompt,
    setPrompt,
    ios,
    sw,
    permission,
    setPermission,
    enabled,
    setEnabled,
    daily,
    setDaily,
  } = device;
  const { alerts, day, quiet, on } = list;
  const [help, setHelp] = useState(false),
    [busy, setBusy] = useState(false),
    [feedback, say] = useState(""),
    [time, pick] = useState("09:00");
  const active = enabled && permission === "granted";
  const unavailable = permission === "unsupported" || device.failed;
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(
        e instanceof Error
          ? e.message
          : "Couldn't update this device. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function enable() {
    if (!sw) return;
    const answer = await Notification.requestPermission();
    setPermission(answer);
    if (answer !== "granted") {
      say(
        "Permission wasn’t granted. You can try again in your browser settings.",
      );
      return;
    }
    localStorage.setItem(enabledKey, "on");
    setEnabled(true);
  }
  async function disable() {
    if (!sw) return;
    if (daily) {
      await unsubscribe(sw);
      setDaily("");
    }
    localStorage.removeItem(enabledKey);
    setEnabled(false);
    for (const notice of await sw.getNotifications()) notice.close();
  }
  async function install() {
    if (!prompt) {
      setHelp(!help);
      return;
    }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    setPrompt(undefined);
    if (choice.outcome === "accepted")
      say("Installation requested. Look for CyberTrack on your device.");
  }
  return (
    <div className="stack ct-center">
      <div className="ct-device">
        <div className="row">
          <h3>
            <BellRing size={17} /> System notifications
          </h3>
          {active ? (
            <button disabled={busy || !sw} onClick={() => act(disable)}>
              Turn off
            </button>
          ) : (
            !unavailable &&
            permission !== "denied" &&
            on && (
              <button
                className="primary"
                disabled={busy || !sw}
                onClick={() => act(enable)}
              >
                Enable
              </button>
            )
          )}
        </div>
        <p>
          {!on
            ? "Notifications are off in profile preferences."
            : ios && !installed
              ? "Install CyberTrack on your Home Screen and open it there to enable alerts."
              : unavailable
                ? "Notifications need a supported browser and a secure connection."
                : permission === "denied"
                  ? "Notifications are blocked. Allow them in your browser or device settings."
                  : active
                    ? "On for this device. Due items and timer alerts appear while CyberTrack is running."
                    : "Get due dates and timer alerts on this device while CyberTrack is running."}
        </p>
        {on && quiet && <small>Quiet hours until {p.quietEnd}</small>}
        {sw && active && on && (
          <>
            <div className="actions">
              <button
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    await display(
                      sw,
                      "System notifications are working on this device.",
                      "ct-test",
                    );
                    say(
                      "Test notification sent. Check your device’s notification center.",
                    );
                  })
                }
              >
                Send test
              </button>
            </div>
            {(browser || daily) && sw.pushManager && (
              <div className="ct-schedule">
                <h3>Daily study reminder</h3>
                {daily ? (
                  <div className="row">
                    <small>
                      Every day at {JSON.parse(daily).time} · {p.zone}
                    </small>
                    <button
                      disabled={busy}
                      onClick={() =>
                        act(async () => {
                          await unsubscribe(sw);
                          setDaily("");
                        })
                      }
                    >
                      Stop daily reminder
                    </button>
                  </div>
                ) : (
                  <>
                    <p>
                      Get one check-in even when the app is closed. Only your
                      device subscription, time and time zone are shared for
                      delivery. This replaces the open-app due alert.
                    </p>
                    <div className="actions">
                      <input
                        aria-label="Reminder time"
                        type="time"
                        value={time}
                        onChange={(e) => pick(e.target.value)}
                      />
                      <button
                        disabled={busy || !time}
                        onClick={() =>
                          act(async () => {
                            if (quietAt(time, p.quietStart, p.quietEnd)) {
                              say("Choose a time outside your quiet hours.");
                              return;
                            }
                            await subscribe(sw, time, p.zone);
                            setDaily(setting(dailyKey));
                            say("Daily reminder scheduled.");
                          })
                        }
                      >
                        Set daily reminder
                      </button>
                    </div>
                    <small>{p.zone}</small>
                  </>
                )}
              </div>
            )}
          </>
        )}
        <div className="ct-schedule">
          <div className="row">
            <h3>
              <Smartphone size={17} /> CyberTrack app
            </h3>
            {installed ? (
              <small>Installed</small>
            ) : (
              <button disabled={busy} onClick={() => act(install)}>
                <Download size={15} /> Install app
              </button>
            )}
          </div>
          {help && (
            <p>
              {ios
                ? "Open this site in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add."
                : "Open the browser menu and choose Install CyberTrack or Add to Home screen. On Mac Safari, use File → Add to Dock."}
            </p>
          )}
        </div>
        {feedback && <p role="status">{feedback}</p>}
      </div>
      <div className="row">
        <h3>Due and upcoming</h3>
        <small>
          {alerts.length} {alerts.length === 1 ? "item" : "items"}
        </small>
      </div>
      <div>
        {alerts.length ? (
          alerts.map((r) => (
            <button
              className="line ct-reminder"
              key={r.id}
              onClick={() => open(rows.find((x) => x.id === r.id)!)}
            >
              <span>
                {r.title}
                <small>{r.kind}</small>
              </span>
              <small className={r.due < day ? "danger" : ""}>
                {r.due === day
                  ? "Today"
                  : r.due < day
                    ? "Overdue · " + r.due
                    : "Tomorrow"}
              </small>
              <ChevronRight size={15} />
            </button>
          ))
        ) : (
          <div className="ct-clear">
            <CheckCheck size={20} /> You’re all caught up.
          </div>
        )}
      </div>
    </div>
  );
}
