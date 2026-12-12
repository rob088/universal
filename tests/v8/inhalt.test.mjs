// V8 · Paket und Auslieferung: Banner, Service Worker für den Wurzelpfad (löst V7 ab), Spielstand-Verträge, Inhaltsregeln, Budgets.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baueWelt, istFest, T } from '../../src/v7/welt.js';
import { createRequire } from 'node:module';
const L = createRequire(import.meta.url)('../blocked-lists.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('index.html: Banner V8 (Branch v9: V9), noindex/nofollow, nur relative Pfade, deutsch', () => {
  const h = lies('index.html');
  assert.match(h, /<div id="banner">Prototyp V(?:[89]|1[0-9])<\/div>/); assert.match(h, /<html lang="de">/);
  assert.match(h, /<meta name="robots" content="noindex, nofollow">/);
  for (const m of h.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(m[1].startsWith('./'), m[1]);
  assert.match(lies('robots.txt'), /^Disallow: \/$/m);
});
test('Service Worker V8/V9: eigenes Präfix, löst Vorgänger-Caches im selben Scope ab, sonst nichts Fremdes', async () => {
  const sw = lies('sw.js');
  const PREFIX = sw.match(/const PREFIX = '(universal-v(?:[89]|1[0-9])-)';/)[1]; assert.match(sw, /const CACHE = 'universal-v(?:[89]|1[0-9])-\d+';/);
  // Aufräumlogik nachstellen
  const abgeloest = JSON.parse(sw.match(/const ABGELOEST = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  const CACHE = sw.match(/const CACHE = '([^']+)'/)[1];
  const weg = (k) => (k.startsWith(PREFIX) && k !== CACHE) || abgeloest.some((p) => k.startsWith(p));
  assert.ok(weg('universal-v7-3') && weg('universal-v7-1') && weg('universal-v8-0'));
  assert.ok(!weg(CACHE) && !weg('universal-kids-1') && !weg('mymatch-1') && !weg('workbox-precache'));
  assert.match(sw, /self\.skipWaiting\(\)/); assert.match(sw, /clients\.claim\(\)/);
  const man = JSON.parse(lies('manifest.webmanifest')); assert.equal(man.start_url, './'); assert.equal(man.scope, './');
  assert.ok(/register\(["']\.\/sw\.js/.test(lies('main.js')), 'SW relativ registriert (Scope = Verzeichnis)');
});
test('Bestehende Verträge: alte Spielstand-Schlüssel und Ereignisnamen bleiben', () => {
  const js = lies('main.js');
  for (const k of ['universal-welt-1', 'universal-v2-figur', 'universal-save-1', 'universal-v8-spielstand', 'universal-v8-entdeckt']) assert.ok(js.includes(k), k);
  for (const e of ['element:gebaendigt', 'monster:besiegt', 'entdeckt:', 'welt:wandel', 'gruppe:dazu']) assert.ok(js.includes(e), e);
  assert.ok(!lies('src/v8/abenteuer.js').includes('universal-v7-'), 'V8 schreibt nie in V7-Schlüssel');
});
test('Inhaltsregeln im Spielcode: kein Euro, keine externen Adressen, keine Bilder/Audiodateien von außen', () => {
  const js = L.ohnePreisAusnahme(lies('main.js')); // V9: nur die V10-Vorschau-Zeile ist ausgenommen
  assert.ok(!js.includes('\u20ac') && !/\\u20ac/i.test(js));
  const urls = [...js.matchAll(/https?:\/\/[^"'`\s)]+/g)].map((m) => m[0]).filter((u) => u !== 'https://rob088.github.io/universal/');
  assert.deepEqual(urls, []);
  for (const f of fs.readdirSync(path.join(root, 'src/v8'))) assert.match(f, /\.(js|css)$/, 'nur Code, keine Asset-Dateien: ' + f);
  const ui = fs.readdirSync(path.join(root, 'src/v8')).map((f) => lies('src/v8/' + f)).join('\n');
  const j = (...p) => p.join('');
  for (const w of [j('Ava', 'tar'), j('Meister', ' der vier'), j('Meisterin', ' der vier'), j('Raum', 'schiff'), j('Flug', 'gerät')]) assert.ok(!ui.toLowerCase().includes(w.toLowerCase()), w);
  assert.ok(!/fonts\.(googleapis|gstatic)|@import|<audio|new Audio\(|\.mp3|\.ogg/.test(ui), 'Töne nur per WebAudio im Code');
});
test('Kolosse erscheinen auf begehbarem Boden (nahe Windmühle bzw. Theater)', () => {
  for (const [w, x, y] of [['moderne', 91, 19], ['antike', 88, 20]]) {
    const welt = baueWelt(w); let ok = false;
    for (let r = 0; r <= 4 && !ok; r += 0.5) for (let a = 0; a < 16 && !ok; a++) if (!istFest(welt, (x + Math.cos(a) * r) * T, (y + Math.sin(a) * r) * T - 1)) ok = true;
    assert.ok(ok, w);
  }
});
test('Größenbudget: main.js bleibt klein (Canvas2D, ohne 3D-Bibliothek)', () => {
  const n = fs.statSync(path.join(root, 'main.js')).size; assert.ok(n < 340 * 1024, `${n} Bytes`); // V9: Budget 340 KB (V8: 260 KB) für große Welt, Siedlung, Vorschau
  assert.ok(!/three/i.test(lies('main.js').slice(0, 2000)));
});
