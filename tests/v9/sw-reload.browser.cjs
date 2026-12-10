#!/usr/bin/env node
// V9 · Neulade-Test für Besucher, die vorher V8 hatten (lokal, nicht Teil der CI).
// Ein lokaler Server liefert unter /universal/ zuerst die V8-Seite (Ordner V8_SITE), danach die V9-Seite (V9_SITE), wie beim
// späteren Austausch im Wurzelpfad. Prüft: V9 kommt beim Neuladen an, der V8-Cache wird gelöscht, fremde Caches bleiben, keine Fehler.
// Aufruf: V8_SITE=/tmp/v8site V9_SITE=/tmp/v9site SHOTS=./shots CHROME=/usr/bin/google-chrome node tests/v9/sw-reload.browser.cjs
'use strict';
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require(require('path').join(__dirname, '..', 'playwright', 'node_modules', 'playwright-core'))); }
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const SHOTS = path.resolve(process.env.SHOTS || './shots'); fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };
let wurzel = process.env.V8_SITE;
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!u.startsWith('/universal/')) { r.writeHead(404); return r.end(); }
  let f = path.join(wurzel, u.slice('/universal/'.length)); if (f.endsWith('/') || f === wurzel) f = path.join(f, 'index.html');
  if (!f.startsWith(wurzel) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); fs.createReadStream(f).pipe(r);
});
const fehler = []; const pruef = (n, ok, info = '') => { if (!ok) fehler.push(n); console.log(`  ${ok ? '✔' : '✘'} ${n}${info ? ' · ' + info : ''}`); };
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const URL0 = `http://127.0.0.1:${server.address().port}/universal/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const err = [], extern = [];
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1') { extern.push(u.href); return r.abort(); } return r.continue(); });
  const caches = () => p.evaluate(() => caches.keys());
  console.log('== Besuch mit V8');
  await p.goto(URL0); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(800);
  await p.evaluate(async () => { const c = await caches.open('fremd-test-1'); await c.put('./fremd.txt', new Response('x')); const k = await caches.open('universal-kids-1'); await k.put('./kids.txt', new Response('k')); });
  const b7 = await p.evaluate(() => document.getElementById('banner').textContent);
  pruef('V8 läuft, Seite wird vom Service Worker gesteuert', b7 === 'Prototyp V8' && await p.evaluate(() => !!navigator.serviceWorker.controller), b7);
  const k7 = await caches(); pruef('V8-Cache angelegt', k7.some((k) => k.startsWith('universal-v8-')), k7.join(','));
  await p.screenshot({ path: path.join(SHOTS, 'reload-1-vorher-v8.png') });
  console.log('== Austausch V8 → V9 im selben Pfad, dann neu laden');
  wurzel = process.env.V9_SITE;
  await p.reload(); await p.waitForTimeout(1500);
  const b8a = await p.evaluate(() => document.getElementById('banner').textContent);
  pruef('Erstes Neuladen zeigt schon V9 (Netz zuerst)', b8a === 'Prototyp V9', b8a);
  let k8 = []; for (let i = 0; i < 30; i++) { k8 = await caches(); if (!k8.some((k) => k.startsWith('universal-v8-'))) break; await p.waitForTimeout(200); }
  await p.reload(); await p.waitForTimeout(1200);
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const t = await (await fetch('./sw.js', { cache: 'no-store' })).text(); return { scope: r && r.scope, aktiv: !!(r && r.active), v9: /universal-v9-/.test(t) }; });
  k8 = await caches();
  pruef('V8-Caches gelöscht, V9-Cache aktiv', !k8.some((k) => k.startsWith('universal-v8-')) && k8.some((k) => /^universal-v9-\d+$/.test(k)), k8.join(','));
  pruef('Fremder Cache bleibt unberührt', k8.includes('fremd-test-1'));
  pruef('Universal-Kids-Cache bleibt unberührt (universal-kids-1)', k8.includes('universal-kids-1') && await p.evaluate(async () => !!(await (await caches.open('universal-kids-1')).match('./kids.txt'))), k8.join(','));
  pruef('Ein Service Worker, Scope /universal/', sw.aktiv && /\/universal\/$/.test(sw.scope) && sw.v9, sw.scope);
  pruef('Nach zweitem Neuladen weiter V9, Weltwahl sichtbar', (await p.evaluate(() => document.getElementById('banner').textContent)) === 'Prototyp V9' && await p.locator('.v7-welt').count() === 2);
  await p.screenshot({ path: path.join(SHOTS, 'reload-2-nachher-v9.png') });
  pruef('Keine Seitenfehler', err.length === 0, err.slice(0, 3).join(' | ')); pruef('Keine externen Anfragen', extern.length === 0, extern.join(' '));
  await browser.close(); server.close();
  console.log(`\nSW-NEULADE-TEST: ${fehler.length ? fehler.length + ' Fehler' : 'alles grün'}`); process.exit(fehler.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
