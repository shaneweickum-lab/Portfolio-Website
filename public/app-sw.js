// Sanctuary (client app) service worker. It makes the site installable, keeps it fast on a phone
// and shows a friendly screen when offline.
//
// Privacy rule: it only ever caches PUBLIC, immutable files (build assets, card art, icons, fonts).
// Pages and /api responses hold private client data and always come fresh from the network.
// /admin is left to the admin's own service worker.
const VERSION = "v3";
const SHELL = `sanctuary-shell-${VERSION}`;
const ASSETS = `sanctuary-assets-${VERSION}`;
const OFFLINE_URL = "/app-offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/app-192.png"];
const MAX_ASSETS = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" }))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith("sanctuary-") && k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))
      );
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
      await self.clients.claim();
    })()
  );
});

/** Public files that never change at the same URL (or change rarely and are safe to show stale). */
function isCacheableAsset(url) {
  if (url.origin !== self.location.origin) return false;
  const p = url.pathname;
  return (
    p.startsWith("/_next/static/") ||
    p.startsWith("/tarot/") ||
    p.startsWith("/icons/") ||
    p.startsWith("/runes/") ||
    p.startsWith("/oracle/") ||
    /\.(?:woff2?|ttf|otf)$/.test(p)
  );
}

async function trim(cacheName) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > MAX_ASSETS) await Promise.all(keys.slice(0, keys.length - MAX_ASSETS).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api/")) return;

  // Pages: always the network (private and fresh); the offline screen only when it can't be reached.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse;
          if (preloaded) return preloaded;
          return await fetch(req);
        } catch {
          return (await caches.match(OFFLINE_URL)) || Response.error();
        }
      })()
    );
    return;
  }

  // Public static files: cache first, filled as they are used.
  if (isCacheableAsset(url)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          event.waitUntil(caches.open(ASSETS).then((c) => c.put(req, copy)).then(() => trim(ASSETS)));
        }
        return res;
      })()
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

// ---- Push notifications ---------------------------------------------------------------------
// Payload: { title, body, url, tag }. Text is written on the server to be safe on a lock screen.
// Taps only ever open Sanctuary pages.
const safeUrl = (raw) => (typeof raw === "string" && raw.startsWith("/client") ? raw : "/client/dashboard");

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" && data.title ? data.title : "DreamWell";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      icon: "/icons/app-192.png",
      badge: "/icons/app-192.png",
      tag: typeof data.tag === "string" ? data.tag : undefined,
      data: { url: safeUrl(data.url) },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(safeUrl(event.notification.data && event.notification.data.url), self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of windows) {
        const u = new URL(w.url);
        if (u.origin === self.location.origin && !u.pathname.startsWith("/admin")) {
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
        await fetch("/api/client/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: sub.toJSON() }),
        });
      } catch {
        /* Settings shows when notifications need turning back on */
      }
    })()
  );
});
