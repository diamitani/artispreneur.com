/* Artispreneur PWA service worker.
 * Privacy rule: chat, account and any authenticated data are NEVER cached.
 * Only same-origin static build assets and the public icons get a cache;
 * HTML, /app, /api, auth and account routes go straight to the network. */
const STATIC_CACHE = "ap-static-v1";
const CACHEABLE = /^\/(_next\/static|icon-192\.png|icon-512\.png|artispreneur-logo(-knockout)?\.png)/;

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!CACHEABLE.test(url.pathname)) return; // network-only: pages, /app, /api, auth
  event.respondWith(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.match(request).then((hit) => {
        if (hit) return hit;
        return fetch(request).then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        });
      })
    )
  );
});
