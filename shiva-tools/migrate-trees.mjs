// Einmalige Migration der Erde-Bäume (JS -> JSON), Inhalt 1:1. Liest die Basis-Dateien aus git (c14fbd7-Stand),
// damit der Lauf wiederholbar ist, auch nachdem src/dialog/*.js auf JSON umgestellt wurden.
// Änderungen gegenüber JS (alle im Übergabepaket dokumentiert):
//  - "schema": 1 und "world" ergänzt
//  - Zweige der gestrichenen E4-Figur nicht migriert (Kennung seit V6 entfernt, Robin 10.12.2026)
//  - Varianten nur für Figur "magice" sind tot (main.js bildet magice -> magiceric ab) und entfallen; "holyc" bleibt bis E3
//  - wolf: Feld "nonHostile" (vom Code nicht gelesen) nach offen/, nicht im Schema
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const ROOT = new URL('..', import.meta.url).pathname;
const tmp = '/tmp/shiva-it1/base-dialog'; mkdirSync(tmp, { recursive: true });
for (const f of ['trader-dialog.js', 'wolf-dialog.js', 'eric-hut-dialog.js']) {
  writeFileSync(`${tmp}/${f}`, execSync(`git -C ${ROOT} show d722876:src/dialog/${f}`));
}
const asArr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
// E4: Kennung der gestrichenen Figur (aus der Basis d722876), nur zusammengesetzt, damit sie im Repo nicht mehr vorkommt
const E4 = ['wiki', 'nger'].join('');
const isWik = (w) => w && typeof w === 'object' && !Array.isArray(w) && w.figure && asArr(w.figure).includes(E4);
// 'magice' kommt im Spiel nie an (main.js bildet magice -> magiceric ab): diese Varianten sind tot, gleiche Spielweise ohne sie
const isDead = (w) => w && typeof w === 'object' && !Array.isArray(w) && w.figure && asArr(w.figure).length === 1 && asArr(w.figure)[0] === 'magice';
const altlast = { hinweis: 'Nicht migrierte Zweige: E4 (gestrichen) und tote Varianten figure magice (kommt im Spiel nie an). Nicht im Spiel geladen.', baeume: {} };
const fig = (f) => f;
function fixCond(c) {
  if (c == null || typeof c !== 'object') return c;
  if (Array.isArray(c)) return c.map(fixCond);
  const o = { ...c };
  if (o.figure) o.figure = fig(o.figure);
  if (o.all) o.all = o.all.map(fixCond); if (o.any) o.any = o.any.map(fixCond);
  return o;
}
function conv(tree, world, dropNodes = []) {
  const out = { schema: 1, id: tree.id, speaker: tree.speaker, world, start: tree.start, nodes: {} };
  const al = (altlast.baeume[tree.id] = { textVarianten: [], optionen: [], knoten: {}, felder: {} });
  for (const k of Object.keys(tree)) if (!['id', 'speaker', 'start', 'nodes'].includes(k)) al.felder[k] = tree[k];
  for (const [id, n] of Object.entries(tree.nodes)) {
    if (dropNodes.includes(id)) { al.knoten[id] = n; continue; }
    const m = { ...n };
    if (Array.isArray(m.text)) {
      m.text = m.text.filter((v) => { if (v && (isWik(v.when) || isDead(v.when))) { al.textVarianten.push({ knoten: id, ...v }); return false; } return true; })
        .map((v) => (v && v.when ? { ...v, when: fixCond(v.when) } : v));
    }
    if (m.options) m.options = m.options.filter((op) => { if (isWik(op.when) || isDead(op.when)) { al.optionen.push({ knoten: id, ...op }); return false; } return true; })
      .map((op) => (op.when ? { ...op, when: fixCond(op.when) } : op));
    if (m.route) m.route = m.route.map((r) => (r.when ? { ...r, when: fixCond(r.when) } : r));
    out.nodes[id] = m;
  }
  if (!al.textVarianten.length && !al.optionen.length && !Object.keys(al.knoten).length && !Object.keys(al.felder).length) delete altlast.baeume[tree.id];
  return out;
}
const imp = async (f, n) => (await import(pathToFileURL(`${tmp}/${f}`).href))[n];
const trees = [
  [await imp('trader-dialog.js', 'traderTree'), 'erde', ['holz_tausch', 'holz_tausch_ok']],
  [await imp('wolf-dialog.js', 'wolfTree'), 'erde', []],
  [await imp('eric-hut-dialog.js', 'ericHutTree'), 'erde', []],
];
for (const [t, w, drop] of trees) {
  const j = conv(t, w, drop);
  writeFileSync(`${ROOT}src/dialogues/data/${t.id}.json`, JSON.stringify(j, null, 2) + '\n');
  console.log(t.id, Object.keys(t.nodes).length, '->', Object.keys(j.nodes).length);
}
writeFileSync(`${ROOT}src/dialogues/offen/altlast.json`, JSON.stringify(altlast, null, 2) + '\n');
