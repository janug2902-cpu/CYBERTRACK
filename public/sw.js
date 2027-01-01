// Only the public app shell is cached. Workspace and attachment requests
// always bypass the cache, including on shared and cloud installations.
const prefix = "cybertrack-shell-";
const cacheName = prefix + "1";
const dev = new URL(self.location.href).searchParams.has("dev");
const icons = [
  "/icon-192.png",
  "/icon-512.png",
  "/badge.png",
  "/maskable-512.png",
  "/apple-touch-icon.png",
  "/manifest.webmanifest",
];
const isAsset = (url) =>
  url.origin === self.location.origin &&
  (url.pathname.startsWith("/_next/static/") || icons.includes(url.pathname));
async function prepare() {
  if (dev) return self.skipWaiting();
  const cache = await caches.open(cacheName);
  await cache.addAll(["/", ...icons]);
  await self.skipWaiting();
}
self.addEventListener("install", (event) => event.waitUntil(prepare()));
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
async function asset(request) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && !res.redirected)
    await cache.put(request, res.clone()).catch(() => {});
  return res;
}
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (dev || req.method !== "GET") return;
  const url = new URL(req.url);
  if (isAsset(url)) event.respondWith(asset(req));
  else if (
    req.mode === "navigate" &&
    url.origin === self.location.origin &&
    url.pathname === "/"
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        try {
          const res = await fetch(req);
          if (
            res.ok &&
            !res.redirected &&
            res.headers.get("content-type")?.includes("text/html")
          )
            await cache.put("/", res.clone()).catch(() => {});
          return res;
        } catch {
          return (await cache.match("/")) || Response.error();
        }
      })(),
    );
  }
});
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!dev && data?.type === "precache" && Array.isArray(data.urls)) {
    event.waitUntil(
      Promise.allSettled(
        data.urls
          .map((path) => new URL(path, self.location.origin))
          .filter(isAsset)
          .map((url) => asset(new Request(url))),
      ),
    );
  }
});
self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("CyberTrack", {
      body: "Time for your daily study check-in. See what’s due today.",
      tag: "cybertrack-daily",
      icon: "/icon-192.png",
      badge: "/badge.png",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const tab = tabs.find((client) => new URL(client.url).pathname === "/");
      if (tab) {
        tab.postMessage({ type: "show-reminders" });
        await tab.focus();
      } else await self.clients.openWindow("/#notifications");
    })(),
  );
});
