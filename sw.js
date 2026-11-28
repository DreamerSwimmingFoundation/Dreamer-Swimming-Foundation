// Dreamer Swimming Foundation — service worker
// Network first: visitors always get the latest version when online; the cached copy is used only offline.
// Never touches Firebase or other sites: student data is not cached.
const CACHE = "dsf-v3";
const CORE = ["./", "index.html", "notices.html", "admission.html", "privacy.html", "style.css", "script.js", "config.js",
  "assets/dsf-logo.png", "assets/icon-192.png", "offline.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;           // Firebase, Google, CDNs: browser handles them
  if (/\/(student|admin|attend)\.html$/.test(url.pathname)) {                         // portal pages are never cached
    e.respondWith(fetch(req).catch(() => caches.match("offline.html")));
    return;
  }
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("offline.html") : undefined)))
  );
});
