const CACHE_NAME = "workout-tracker-v76";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./muscle-map.png",
  "./feat-streak.png",
  "./feat-suggestion.png",
  "./feat-daily-share.png",
  "./feat-weekly-share.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // cache:"reload" bypasses the HTTP cache so a fresh deploy never stores a stale copy
      Promise.all(ASSETS.map((a) => cache.add(new Request(a, { cache: "reload" }))))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("workout-tracker-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Version-pinned libraries/fonts from CDNs: keep a copy so the app also starts offline (e.g. in a gym with poor signal).
const CDN_CACHE = "workout-cdn-v1";
const CDN_HOSTS = ["unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === "GET" && CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(event.request).then((hit) => {
          const net = fetch(event.request).then((res) => {
            if (res && (res.ok || res.type === "opaque")) cache.put(event.request, res.clone()).catch(() => {});
            return res;
          });
          if (hit) { net.catch(() => {}); return hit; }
          return net;
        })
      )
    );
    return;
  }
  // Only handle this app's own files; leave other apps on the same host alone.
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(new URL("./", self.location.href).pathname)) return;
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cached) => cached || fetch(event.request))
    )
  );
});
