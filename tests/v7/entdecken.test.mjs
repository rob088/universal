// V7-Ausbau · Erkunden: größere Welten, Orte, Funde, Erreichbarkeit, Zähler, Speicherung nur der Entdeckungen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { baueWelt, T, istFest, ARTEN, objKacheln, FUND_ARTEN, KACHEL } from '../../src/v7/welt.js';
import { createEntdecken, SCHLUESSEL_ENTDECKT } from '../../src/v7/entdecken.js';
import { STARTKARTEN } from '../../src/v7/regeln.js';

const speicher = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }; };
/** Erreichbare Kacheln ab Start; Element-Ziele (Felsen, Dornen …) zählen als begehbar, weil man sie wegräumen kann. */
function erreichbar(w, ohneZiele = false) {
  const frei = Array.from({ length: w.h }, (_, y) => Array.from({ length: w.w }, (_, x) => !istFest(w, (x + 0.5) * T, (y + 0.5) * T)));
  if (!ohneZiele) for (const o of w.obj) if (ARTEN[o.art] && ARTEN[o.art].ziel) for (const [x, y] of objKacheln(o)) if (frei[y] && ![KACHEL.wasser, KACHEL.klippe].includes(w.karte[y][x])) frei[y][x] = true;
  const k = (p) => Math.floor(p.x / T) + ',' + Math.floor((p.y - 1) / T);
  const s = k(w.start).split(',').map(Number); const seen = new Set([s.join()]); const st = [s];
  while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (frei[ny] && frei[ny][nx] && !seen.has(nx + ',' + ny)) { seen.add(nx + ',' + ny); st.push([nx, ny]); } } }
  return (p) => seen.has(k(p));
}

for (const id of ['moderne', 'antike']) {
  test(`${id}: Welt ist größer (mind. 112×66) und abwechslungsreich`, () => {
    const w = baueWelt(id);
    assert.ok(w.w >= 112 && w.h >= 66, `${w.w}×${w.h}`);
    assert.ok(w.orte.length >= 14, 'mind. 14 Orte');
    assert.ok(w.funde.length >= 14, 'mind. 14 Funde');
    const kacheln = new Set(w.karte.flatMap((z) => [...z])); assert.ok(kacheln.size >= 7, 'viele Bodenarten');
    const neu = id === 'moderne' ? ['leuchtturm', 'muehle', 'fernrohr'] : ['leuchtturm', 'theater', 'ruine', 'quelle', 'rebe'];
    for (const a of neu) assert.ok(w.obj.some((o) => o.art === a), 'Wahrzeichen ' + a);
    assert.ok(w.orte.some((o) => o.x / T > 72) && w.funde.some((f) => f.x / T > 72), 'neue Gebiete im Osten');
    assert.ok(w.orte.some((o) => o.y / T > 54), 'Insel im Süden');
  });
  test(`${id}: Orte, Funde und Figuren sind erreichbar und nicht verbaut`, () => {
    const w = baueWelt(id); const ok = erreichbar(w);
    for (const p of [...w.orte, ...w.funde]) { assert.ok(!istFest(w, p.x, p.y - 1), 'frei ' + p.id); assert.ok(ok(p), 'erreichbar ' + p.id); }
    for (const a of [...STARTKARTEN, 'siva']) assert.ok(ok(w.figurOrte[a]), 'Figur ' + a);
    // Auch ohne Elemente (Robin Hood hat nur Luft): alle Orte erreichbar
    const ohne = erreichbar(w, true); for (const o of w.orte) assert.ok(ohne(o), 'ohne Elemente erreichbar: ' + o.id);
  });
  test(`${id}: eindeutige IDs, deutsche Namen, nur bekannte Fund-Arten`, () => {
    const w = baueWelt(id);
    const ids = [...w.orte.map((o) => o.id), ...w.funde.map((f) => f.id)]; assert.equal(new Set(ids).size, ids.length);
    for (const o of w.orte) assert.match(o.name, /^[A-ZÄÖÜ][\p{L} -]+$/u, o.name);
    for (const f of w.funde) assert.ok(FUND_ARTEN[f.art], f.art);
    for (const n of Object.values(FUND_ARTEN)) assert.match(n, /^[A-ZÄÖÜ][a-zäöüß]+$/);
  });
}

test('Entdecken: Ort in Reichweite wird einmal gemeldet, Fund eingesammelt, Zähler stimmt, nur Entdeckungen gespeichert', () => {
  const sp = speicher(); const e = createEntdecken(sp); const w = baueWelt('moderne'); e.setzeWelt(w);
  assert.deepEqual(e.zaehler(), { orte: 0, orteGesamt: w.orte.length, funde: 0, fundeGesamt: w.funde.length });
  const o = w.orte[0]; const n1 = e.pruefe(o.x, o.y); assert.equal(n1.length, 1); assert.equal(n1[0].typ, 'ort'); assert.equal(n1[0].name, o.name);
  assert.equal(e.pruefe(o.x, o.y).length, 0, 'nicht doppelt');
  const f = w.funde[0]; const n2 = e.pruefe(f.x + 0.3 * T, f.y); assert.equal(n2.filter((x) => x.typ === 'fund').length, 1);
  assert.equal(e.pruefe(f.x + 5 * T, f.y + 5 * T).filter((x) => x.typ === 'fund').length, 0);
  assert.equal(e.zaehler().funde, 1); assert.ok(e.istGefunden(f.id)); assert.ok(e.istEntdeckt(o.id));
  const gespeichert = JSON.parse(sp.getItem(SCHLUESSEL_ENTDECKT)); assert.deepEqual(Object.keys(gespeichert), ['moderne']);
  assert.deepEqual(Object.keys(gespeichert.moderne).sort(), ['funde', 'orte']);
  // neu laden: Stand bleibt; andere Welt getrennt
  const e2 = createEntdecken(sp); e2.setzeWelt(w); assert.equal(e2.zaehler().funde, 1);
  e2.setzeWelt(baueWelt('antike')); assert.equal(e2.zaehler().orte, 0);
  e2.setzeWelt(w); e2.zuruecksetzen(); assert.equal(e2.zaehler().orte, 0);
});
test('Entdecken: ohne Speicher (gesperrt) kein Fehler', () => {
  const e = createEntdecken({ getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } }); const w = baueWelt('antike'); e.setzeWelt(w);
  assert.equal(e.pruefe(w.orte[0].x, w.orte[0].y).length, 1);
});
