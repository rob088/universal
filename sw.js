// Service Worker Universal V9 (Comic-Abenteuer mit Siedlung): nur lokale Dateien, relative Pfade (läuft unter /<repo>/).
// Bei jeder Änderung an den Dateien die Versionsnummer im Cache-Namen erhöhen.
// V9 ersetzt V8 im Wurzelpfad (/universal/) mit demselben Scope: Beim Aktivieren werden alte eigene V9-Caches UND die
// Vorgänger-Caches (universal-v8-*, universal-v7-*, universal-v6-*) gelöscht. Andere Präfixe (z. B. universal-kids-*) bleiben unberührt.
//  - icons/, assets/ (Schrift), og.png: Cache zuerst (ändern sich praktisch nie)
//  - index.html, main.js und alles andere: Netz zuerst, Cache als Offline-Reserve
const PREFIX = 'universal-v13-';
const ABGELOEST = ['universal-v9-', 'universal-v8-', 'universal-v7-', 'universal-v6-']; // Vorgänger im selben Scope (Universal Kids braucht deshalb ein eigenes Präfix, z. B. universal-kids-)
const CACHE = 'universal-v13-3';
const FILES = ['./', './index.html', './main.js', './manifest.webmanifest', './assets/fonts/philosopher-400.woff2', './assets/fonts/philosopher-700.woff2',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './galaxy-mmo-client.js', './mmo-config.js', './mmo-protocol.js'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => { /* einzelne Datei fehlt: ignorieren */ })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith(PREFIX) && k !== CACHE) || ABGELOEST.some((p) => k.startsWith(p))).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
