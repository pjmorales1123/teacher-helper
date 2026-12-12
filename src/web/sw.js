// Service worker: keeps the student app shell on the phone so it opens offline.
// API calls always go to the network (never cached); offline GETs get a JSON 503.
const VERSION = "v7";
const CACHE = `th-${VERSION}`;
const SHELL = [
  "/student", "/student.html", "/app.css", "/js/api.js", "/js/ui.js", "/js/student/main.js",
  "/js/pwa.js", "/favicon.svg", "/manifest.webmanifest",
  "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-192.png",
  "/icons/maskable-512.png", "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // One missing file must not break the whole install, so add them one by one.
    await Promise.all(SHELL.map((url) =>
      cache.add(new Request(url, { cache: "reload" })).catch((err) => console.warn("precache failed", url, err))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("th-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

const offlineJson = () => new Response(JSON.stringify({ error: "offline", offline: true }), {
  status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

function cacheable(url, request) {
  if (request.mode === "navigate") return true;
  const p = url.pathname;
  return p.startsWith("/js/") || p.startsWith("/levels-art/") || p.startsWith("/icons/") ||
    p.endsWith(".css") || p.endsWith(".html") || p === "/favicon.svg" || p === "/manifest.webmanifest";
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE);
  const navigate = request.mode === "navigate";
  const cached = await cache.match(request, { ignoreSearch: navigate });
  const network = fetch(request).then((res) => {
    if (res.ok && res.type === "basic" && !res.redirected) cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const res = await network;
  if (res) return res;
  if (navigate) {
    const path = new URL(request.url).pathname;
    const fallback = await cache.match(path.startsWith("/teacher") ? "/teacher" : "/student");
    if (fallback) return fallback;
  }
  return new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // POST/PUT/DELETE: straight to the network
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(request).catch(() => offlineJson()));
    return;
  }
  if (url.pathname.startsWith("/setup") || url.pathname === "/sw.js") return;
  if (cacheable(url, request)) event.respondWith(staleWhileRevalidate(event, request));
});
