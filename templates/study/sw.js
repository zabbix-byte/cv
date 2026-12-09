// The study app's service worker (served at /estudio/databricks/sw.js, scope: the page).
// - The page: network first, so a deploy shows up at once; the last copy when offline.
// - Built files, fonts and images under /static/: cache first (their names change when they do).
// - The list of recordings: network first. The MP3s themselves are left to the browser: Safari asks
//   for them in byte ranges, which a cached whole file can't answer.
const CACHE = "dep-app-v1";
const PAGE = "/estudio/databricks/";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(PAGE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const networkFirst = async (req, key) => {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(key ?? req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(key ?? req);
    if (hit) return hit;
    throw err;
  }
};

const cacheFirst = async (req) => {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate" && url.pathname === PAGE) return e.respondWith(networkFirst(req, PAGE));
  if (url.pathname.endsWith(".mp3")) return;
  if (url.pathname.startsWith("/static/audio/")) return e.respondWith(networkFirst(req));
  if (url.pathname.startsWith("/static/")) return e.respondWith(cacheFirst(req));
});
