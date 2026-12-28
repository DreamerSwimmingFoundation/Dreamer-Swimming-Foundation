// Dreamer Swimming Foundation — service worker
// Network first: visitors always get the latest version when online; the cached copy is used only offline.
// Never touches Firebase or other sites: student data is not cached.
const CACHE = "dsf-v34";
const CORE = ["./", "index.html", "notices.html", "admission.html", "privacy.html", "style.css", "script.js", "config.js",
  "assets/dsf-logo.png", "assets/icon-192.png", "offline.html", "i18n.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;           // Firebase, Google, CDNs: browser handles them
  if (/\/(student|admin|attend)(\.html)?$/.test(url.pathname)) {                         // portal pages are never cached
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

// ---------- phone notifications (sent by Autopilot through Firebase Cloud Messaging) ----------
// Data-only messages: { title, body, url, tag }. Shown even when the website is closed.
self.addEventListener("push", (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (err) { p = { data: { body: e.data && e.data.text() } }; }
  const d = p.data || p.notification || p;
  const url = /^(student|admin|notices|magazine)(\.html)?([?#]|$)/.test(d.url || "") ? d.url : "student";
  e.waitUntil(self.registration.showNotification(String(d.title || "Dreamer Swimming Foundation").slice(0, 80), {
    body: String(d.body || "").slice(0, 300), icon: "assets/icon-192.png", badge: "assets/icon-192.png",
    tag: String(d.tag || "dsf").slice(0, 60), renotify: false, data: { url }, lang: "en-IN",
    timestamp: Date.now(),
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || "student", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && "focus" in c) { c.navigate(target); return c.focus(); }
    return self.clients.openWindow(target);
  }));
});
