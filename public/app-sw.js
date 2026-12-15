// Sanctuary (client app) service worker. It makes the site installable, keeps it fast on a phone
// and shows a friendly screen when offline.
//
// Privacy rule: it only ever caches PUBLIC, immutable files (build assets, card art, icons, fonts).
// Pages and /api responses hold private client data and always come fresh from the network.
// /admin is left to the admin's own service worker.
const VERSION = "v1";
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
