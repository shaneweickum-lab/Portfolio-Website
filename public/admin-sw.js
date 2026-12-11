// Observatory (admin) service worker. It makes the app installable and shows a friendly
// screen when offline. It deliberately caches NOTHING else: admin pages and API responses
// contain private client data and must always come fresh from the network.
const OFFLINE_URL = "/admin-offline.html";
const CACHE = "observatory-offline-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(OFFLINE_URL, { cache: "reload" }))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error())
  );
});

// ---- Push notifications ---------------------------------------------------------------------
// Payload: { title, body, url, tag, badge }. The notification text is built on the server and
// deliberately omits client names (it can show on a lock screen). Taps only ever open /admin pages.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" && data.title ? data.title : "Observatory";
  const url = typeof data.url === "string" && data.url.startsWith("/admin") ? data.url : "/admin/dashboard";
  const tasks = [
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      icon: "/icons/admin-192.png",
      badge: "/icons/admin-192.png",
      tag: typeof data.tag === "string" ? data.tag : undefined,
      data: { url },
    }),
  ];
  // App-icon badge = requests awaiting payment.
  if (typeof data.badge === "number" && "setAppBadge" in self.navigator) {
    tasks.push(
      (data.badge > 0 ? self.navigator.setAppBadge(data.badge) : self.navigator.clearAppBadge()).catch(() => {})
    );
  }
  event.waitUntil(Promise.all(tasks));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data && event.notification.data.url;
  const target = new URL(typeof raw === "string" && raw.startsWith("/admin") ? raw : "/admin/dashboard", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of windows) {
        if (new URL(w.url).origin === self.location.origin && new URL(w.url).pathname.startsWith("/admin")) {
          await w.focus();
          if ("navigate" in w) await w.navigate(target).catch(() => {});
          return;
        }
      }
      await self.clients.openWindow(target);
    })()
  );
});

// If the browser rotates the subscription, re-subscribe and tell the server (best effort).
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const sub = await self.registration.pushManager.subscribe(
          (event.oldSubscription && event.oldSubscription.options) || { userVisibleOnly: true }
        );
        await fetch("/api/admin/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: sub.toJSON() }),
        });
      } catch {
        /* the account page shows when notifications need turning back on */
      }
    })()
  );
});
