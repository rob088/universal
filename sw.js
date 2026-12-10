// Service Worker Universal (V7 Comic): nur lokale Dateien, relative Pfade (läuft unter /<repo>/).
// Bei jeder Änderung an den Dateien die Versionsnummer im Cache-Namen erhöhen.
// Unterpfad (/universal/v7/): eigener Cache-Name mit Präfix universal-v7-; beim Aufräumen nur eigene alte V7-Caches löschen,
// nie die Caches anderer Versionen auf demselben Origin (z. B. V6 im Wurzelpfad).
//  - icons/, assets/ (Schrift), og.png: Cache zuerst (ändern sich praktisch nie)
//  - index.html, main.js und alles andere: Netz zuerst, Cache als Offline-Reserve
const PREFIX = 'universal-v7-';
const CACHE = 'universal-v7-3';
const FILES = ['./', './index.html', './main.js', './manifest.webmanifest', './assets/fonts/philosopher-400.woff2', './assets/fonts/philosopher-700.woff2',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => { /* einzelne Datei fehlt: ignorieren */ })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const stable = /\/(icons|assets)\/|\/og\.png$/.test(url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (stable && hit) return hit;                      // Cache zuerst
    try {                                               // Netz zuerst, Cache als Reserve
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      if (hit) return hit;
      if (req.mode === 'navigate') { const idx = await cache.match('./index.html'); if (idx) return idx; }
      throw err;
    }
  })());
});
