// Simple offline cache for Fruit Math Park.
const CACHE = "fruit-math-park-v2";
const ASSETS = [
  "./", "./index.html", "./css/style.css", "./manifest.webmanifest", "./icons/icon.svg",
  "./content-pack.json", "./js/app.js", "./js/content.js", "./js/art.js", "./js/audio.js", "./js/detective.js", "./js/hands.js", "./js/i18n.js",
  "./js/judge.js", "./js/life.js", "./js/progress.js", "./js/questions.js", "./js/rng.js", "./js/shop.js",
  "./js/speech.js", "./js/stickers.js", "./js/stories.js"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
