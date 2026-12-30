// Service worker — offline thật (cổng 11): precache shell, cache-first
// asset chương (nạp khi chơi), network-first điều hướng. Bump VERSION
// khi đổi shell; asset cũ tự dọn theo cache name.
const VERSION = "reptile-world-v4-20261227";
const SHELL = ["./", "index.html", "privacy.html", "manifest.webmanifest",
  "src/main.js", "src/core.js", "src/meta.js", "src/analytics.js",
  "src/i18n.js", "src/journey.js", "src/logic/billing.js",
  "src/logic/monetization.js", "src/app/billing.js",
  // Perf 27/12: main.js statically imports digitalGoods.js; missing from
  // SHELL meant first offline reload could fail the module graph.
  "src/logic/digitalGoods.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.headers.has("range")) return; // Perf r2 24/12: 206 khong vao cache
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put("index.html", copy));
      return r;
    }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.status === 200 && /\.(webp|png|jpg|js|json|webmanifest|glb)$/.test(url.pathname)) {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
    }
    return r;
  })));
});
