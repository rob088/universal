// V9 · Paket und Inhalt: Service Worker (V9 löst V6/V7/V8 ab, Universal Kids bleibt), V10-Vorschau (genau eine Preis-Zeile),
// keine fremden Spieltitel, Sternengleiter nur in der Vorschau, Anmeldung aus, keine Geheimnisse.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { TEASER_TEXT, PLANETEN, bahnPunkt, TEASER_DAUER } from '../../src/v9/teaser.js';
const L = createRequire(import.meta.url)('../blocked-lists.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lies = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const alle = (dir) => fs.readdirSync(path.join(root, dir), { recursive: true }).filter((f) => /\.(js|mjs|cjs|css|html|json|md)$/.test(f)).map((f) => path.join(dir, f));
const quellen = [...alle('src'), 'index.html', 'sw.js', 'manifest.webmanifest'];

test('Banner V9, noindex/nofollow und robots bleiben', () => {
  const h = lies('index.html'); assert.match(h, /<div id="banner">Prototyp V9<\/div>/);
  assert.match(h, /<meta name="robots" content="noindex, nofollow">/); assert.match(lies('robots.txt'), /^Disallow: \/$/m);
});

test('Service Worker V9: Cache universal-v9-1, löscht nur v6/v7/v8 und alte v9, nie universal-kids-*', () => {
  const sw = lies('sw.js');
  assert.match(sw, /const CACHE = 'universal-v9-1';/); assert.match(sw, /const PREFIX = 'universal-v9-';/);
  const abgeloest = JSON.parse(sw.match(/const ABGELOEST = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  assert.deepEqual(abgeloest.sort(), ['universal-v6-', 'universal-v7-', 'universal-v8-']);
  const weg = (k) => (k.startsWith('universal-v9-') && k !== 'universal-v9-1') || abgeloest.some((p) => k.startsWith(p));
  for (const k of ['universal-v6-3', 'universal-v7-2', 'universal-v8-1', 'universal-v9-0']) assert.ok(weg(k), k);
  for (const k of ['universal-v9-1', 'universal-kids-1', 'universal-kids-v2-7', 'universal-kids', 'mymatch-1', 'workbox-precache']) assert.ok(!weg(k), k);
  assert.ok(!/kids/.test(sw.replace(/\/\/.*$/gm, '')), 'kein Code, der Kids-Caches anfasst');
});

test('V10-Vorschau: genau der Text mit 5,99 €, kommt im Bundle genau einmal vor', () => {
  assert.equal(TEASER_TEXT, 'Universal V10 · Reise zu vielen Planeten · ab 01.01.2027 · 5,99 € · nur 200 Plätze');
  assert.equal(L.teaserText, TEASER_TEXT, 'Ausnahme-Liste passt zum Spieltext');
  assert.ok(!/9,99/.test(lies('src/v9/teaser.js')), 'alter Preis entfernt');
  const js = lies('main.js'); const roh = (js.match(/\\u20AC|\u20ac/gi) || []).length; assert.equal(roh, 1, 'genau ein Euro-Zeichen im Bundle');
  const ohne = L.ohnePreisAusnahme(js); assert.ok(!/\\u20AC|\u20ac/i.test(ohne), 'Euro nur in der Vorschau-Zeile');
  for (const f of quellen) { const t = lies(f); if (f !== path.join('src', 'v9', 'teaser.js')) assert.ok(!t.includes('\u20ac'), 'Euro in ' + f); }
  assert.ok(!/\u20ac/.test(L.ohnePreisAusnahme(TEASER_TEXT)), 'Ausnahme greift genau');
  assert.ok(/\u20ac/.test(L.ohnePreisAusnahme(TEASER_TEXT.replace('5,99', '7,99'))), 'anderer Preis fällt auf');
});

test('V10-Vorschau: keine Links, kein Formular, kein Kauf/Anmelden, nur Text', () => {
  const t = lies('src/v9/teaser.js');
  for (const re of [/https?:/i, /<a[\s>]/i, /href/i, /<form/i, /<input/i, /\bkaufen\b/i, /\bbuchen\b/i, /anmelden/i, /registrier/i, /bezahl/i, /checkout/i, /mailto/i]) assert.ok(!re.test(t), re.source);
  for (const { re } of L.paymentPatterns) assert.ok(!new RegExp(re.source, re.flags).test(t.replace(L.paymentAllow, '')), re.source);
});

test('V10-Vorschau: mindestens 4 erfundene Planeten auf verschiedenen Bahnen, Dauer passt', () => {
  const ziele = PLANETEN.filter((p) => p.bahn); assert.ok(ziele.length >= 4);
  assert.equal(new Set(ziele.map((p) => p.bahn)).size, ziele.length, 'jede Bahn anders');
  for (let i = 1; i < PLANETEN.length; i++) { const a = PLANETEN[i - 1], b = PLANETEN[i];
    const s = bahnPunkt(a, b, b.bahn, 0), e = bahnPunkt(a, b, b.bahn, 1); assert.ok(Math.hypot(s.x - a.x, s.y - a.y) < 1 && Math.hypot(e.x - b.x, e.y - b.y) < 1, b.id);
    const m = bahnPunkt(a, b, b.bahn, 0.5); assert.ok(Number.isFinite(m.x) && Number.isFinite(m.y)); }
  assert.ok(TEASER_DAUER >= 10 && TEASER_DAUER <= 20, String(TEASER_DAUER));
  const namen = PLANETEN.map((p) => p.name).join(' '); for (const n of L.blockedGames) assert.ok(!namen.toLowerCase().includes(n.toLowerCase()), n);
});

test('Fluggerät nur in der Vorschau (src/v9/teaser.js)', () => {
  const re = /raumschiff|rakete|sternengleiter|flugzeug|fluggerät|luftschiff|ufo\b|raumfähre|spaceship|rocket/i;
  for (const f of quellen) if (f !== path.join('src', 'v9', 'teaser.js')) assert.ok(!re.test(lies(f)), f);
});

test('Keine fremden Spieltitel oder deren Begriffe in Code, Oberfläche und Doku', () => {
  const dateien = [...quellen, ...alle('docs'), 'README.md'].filter((f) => fs.existsSync(path.join(root, f)));
  const extra = [/\bsiedler\b/i, /\bage of\b/i, /\bciv(ilization|ilisation)?\b/i];
  for (const f of dateien) { const t = lies(f).toLowerCase(); for (const n of L.blockedGames) assert.ok(!t.includes(n.toLowerCase()), `${n} in ${f}`); for (const re of extra) assert.ok(!re.test(t), `${re.source} in ${f}`); }
});

test('Anmeldung bleibt aus, keine Geheimnisse, keine externen Adressen in V9-Code', () => {
  const cfg = JSON.parse(lies('src/save/supabase.json')); assert.equal(cfg.enabled, false);
  for (const f of alle('src/v9')) { const t = lies(f); assert.ok(!/https?:\/\//.test(t), f); for (const { re } of L.secretPatterns) assert.ok(!new RegExp(re.source, re.flags).test(t), `${re.source} in ${f}`); }
});

test('Bundle-Budget und Philosopher-Schrift lokal', () => {
  const n = fs.statSync(path.join(root, 'main.js')).size; assert.ok(n < 340 * 1024, `${n} Bytes`);
  assert.ok(!/fonts\.googleapis|cdn\.|unpkg|jsdelivr/i.test(lies('main.js') + lies('index.html')));
});
