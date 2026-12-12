// V7 · Inhalt und Paket: gebautes main.js ohne Euro/Preise/Zahlung/externe Links, keine Sperrbegriffe im Repo,
// Welten begehbar (Start, Anleger und Figuren nicht in festen Kacheln), CI-Dateiliste vorhanden.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { baueWelt, T, istFest } from '../../src/v7/welt.js';
import { STARTKARTEN } from '../../src/v7/regeln.js';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const L = require('../blocked-lists.js');
const { scanRepo, scanText } = require('./sperr-scan.cjs');

test('Sperrsuche über das ganze Repo: 0 Treffer', () => {
  const { treffer } = scanRepo(root);
  assert.deepEqual(treffer, []);
});

test('Sperrsuche erkennt die V7-Begriffe (Gegenprobe)', () => {
  const j = (...p) => p.join('');
  for (const t of [j('Ava', 'tarin'), j('Meister aller ', 'vier Elemente'), j('Barba', 'rossa'), j('Rag', 'nar'), j('\u00c4g\u00e4is-', 'Kapit\u00e4n'), j('Air', 'bender'), j('Freund des ', 'Wassers'), j('Wie geht es den ', 'Dreien?')]) assert.ok(scanText(t).length > 0, t);
  for (const t of ['Herrin der vier Elemente', 'Ruhe des Wassers', 'Simon', 'Maya']) assert.equal(scanText(t).length, 0, t);
});

test('gebautes main.js: kein Euro, kein Preis, keine Zahlung, keine externen Links', () => {
  const js = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.ok(js.length > 1000, 'main.js gebaut');
  // V9: einzige Ausnahme ist die Zeile der V10-Vorschau (L.priceAllow); sonst kein Euro – auch nicht in der \u-Schreibweise
  const ohne = L.ohnePreisAusnahme(js); assert.ok(!ohne.includes('\u20ac') && !/\\u20ac/i.test(ohne));
  for (const { re } of [...L.pricePatterns, ...L.paymentPatterns]) assert.ok(!new RegExp(re.source, re.flags).test(ohne.replace(L.paymentAllow, '')), re.source);
  // einzige Adresse: Rücksprung der (abgeschalteten) Google-Anmeldung auf die eigene Seite (src/save/supabase.json, aus v6)
  const urls = [...js.matchAll(/https?:\/\/[^"'`\s)]+/g)].map((m) => m[0]).filter((u) => u !== 'https://rob088.github.io/universal/');
  assert.deepEqual(urls, [], 'keine externen Links im Spiel');
  assert.ok(!/three/i.test(js.slice(0, 2000)), 'keine 3D-Bibliothek');
});

test('index.html: noindex, Banner (V7 bzw. auf Branch v8: V8), keine fremden Skripte; robots sperrt alles', () => {
  const h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(h, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(h, /Prototyp V(?:[789]|1[0-9])/); // Branch v8/v9: Banner V8 bzw. V9 (eigene Prüfung in tests/v8/inhalt.test.mjs)
  assert.ok(!/<script[^>]+src="https?:/.test(h));
  assert.match(fs.readFileSync(path.join(root, 'robots.txt'), 'utf8'), /Disallow: \//);
});

test('Anzeigetexte deutsch: Element- und Fähigkeitsnamen', async () => {
  const FIG = JSON.parse(fs.readFileSync(path.join(root, 'src/v7/figuren.json'), 'utf8'));
  assert.deepEqual(Object.values(FIG.elemente).map((e) => e.name), ['Erde', 'Wasser', 'Feuer', 'Luft']);
  assert.deepEqual(Object.values(FIG.elemente).map((e) => e.faehigkeitName), ['Erdwand', 'Wasserstrahl', 'Feuerstoß', 'Windstoß']);
});

for (const id of ['moderne', 'antike']) {
  test(`Welt ${id}: begehbar, Figuren und Gesprächspartner frei`, () => {
    const w = baueWelt(id);
    const frei = (p) => !istFest(w, p.x, p.y - 1);
    assert.ok(frei(w.start), 'Start frei'); assert.ok(frei(w.anleger), 'Anleger frei');
    for (const a of [...STARTKARTEN, 'siva']) assert.ok(w.figurOrte[a] && frei(w.figurOrte[a]), a);
    for (const n of w.npc) assert.ok(frei(n), n.id);
    for (const m of w.monsterOrte) assert.ok(frei(m), 'Monster');
    const arten = new Set(w.obj.map((o) => o.art));
    for (const a of ['fels', 'feuer', 'dornen', 'laub']) assert.ok(arten.has(a), `${a} für die Elemente`);
    assert.ok(w.npc.some((n) => n.art === 'kapitaen'), 'Kapitän');
  });
}

test('CI-Dateiliste: alle Pflichtdateien vorhanden', () => {
  for (const f of ['index.html', 'main.js', 'og.png', 'robots.txt', '.nojekyll', 'manifest.webmanifest', 'sw.js', 'THIRD-PARTY.txt', 'CREDITS.md']) assert.ok(fs.existsSync(path.join(root, f)), f);
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const m of sw.matchAll(/'\.\/([^']+)'/g)) assert.ok(fs.existsSync(path.join(root, m[1])), 'sw.js-Datei ' + m[1]);
});

test('Service Worker: versionierter Cache-Name mit eigenem Präfix, nur relative Pfade (V8-Regeln in tests/v8)', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = 'universal-v(?:[789]|1[0-9])-\d+';/);
  assert.match(sw, /k\.startsWith\(PREFIX\) && k !== CACHE/, 'räumt eigene alte Caches auf');
  assert.match(sw, /const PREFIX = 'universal-v(?:[789]|1[0-9])-';/);
  const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(man.start_url, './'); assert.equal(man.scope, './'); assert.equal(man.id, './');
  const h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const m of h.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(m[1].startsWith('./'), 'relativ: ' + m[1]);
  const js = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.ok(!/register\(["']\//.test(js) && /register\(["']\.\/sw\.js/.test(js), 'Service Worker relativ registriert');
});

test('Schrift Philosopher lokal (SIL OFL), keine externe Anfrage', () => {
  for (const f of ['assets/fonts/philosopher-400.woff2', 'assets/fonts/philosopher-700.woff2', 'assets/fonts/OFL.txt']) assert.ok(fs.existsSync(path.join(root, f)), f);
  assert.match(fs.readFileSync(path.join(root, 'assets/fonts/OFL.txt'), 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/);
  const woff = fs.readFileSync(path.join(root, 'assets/fonts/philosopher-400.woff2'));
  assert.equal(woff.subarray(0, 4).toString('latin1'), 'wOF2');
  const h = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(h, /@font-face \{ font-family: "Philosopher";[^}]*url\("\.\/assets\/fonts\/philosopher-400\.woff2"\)/);
  assert.match(h, /url\("\.\/assets\/fonts\/philosopher-700\.woff2"\)/);
  const css = fs.readFileSync(path.join(root, 'src/v7/stil.css'), 'utf8');
  assert.match(css, /--held: "Philosopher", serif;/);
  assert.ok(!/system-ui/.test(css), 'HUD, Sprechblasen und Menüs nur mit Philosopher (Ersatz: serif)');
  for (const t of [h, css, fs.readFileSync(path.join(root, 'main.js'), 'utf8')]) assert.ok(!/fonts\.(googleapis|gstatic)|@import/.test(t), 'kein Schrift-CDN');
});
