// V8 · Kampf- und Fortschrittsregeln (Node, ohne Browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GEGNER, BOSSE, STAERKER_ALS, schwaecheGegen, schadenAn, grundSchaden, gegnerSchaden, epBis, epFuer, stufeAus, stufenAnteil, maxHerzen, abklingFaktor, neuAufStufe, lebenVon, MAX_STUFE } from '../../src/v8/regeln8.js';
import { createAbklingen, ELEMENTE } from '../../src/v7/regeln.js';

test('Element-Kreis: jedes Element schlägt genau eines, jedes hat genau eine Schwäche', () => {
  assert.deepEqual(Object.keys(STAERKER_ALS).sort(), [...ELEMENTE].sort());
  assert.deepEqual(Object.values(STAERKER_ALS).sort(), [...ELEMENTE].sort());
  assert.equal(schwaecheGegen('feuer'), 'wasser'); assert.equal(schwaecheGegen('luft'), 'feuer'); assert.equal(schwaecheGegen('erde'), 'luft'); assert.equal(schwaecheGegen('wasser'), 'erde');
});
test('Vier Gegnerarten, je ein Element; zwei Kolosse', () => {
  assert.deepEqual(Object.values(GEGNER).map((g) => g.element).sort(), [...ELEMENTE].sort());
  assert.equal(Object.keys(BOSSE).length, 2); for (const b of Object.values(BOSSE)) assert.ok(b.boss && b.leben >= 30);
});
test('Schaden: Schwäche ×2, gleiches Element zäh (mind. 1), sonst normal; Bosse ohne Schutz', () => {
  assert.deepEqual(schadenAn('wasser', 'glutling', 1), { wert: 4, art: 'stark' });
  assert.deepEqual(schadenAn('feuer', 'glutling', 1), { wert: 1, art: 'zaeh' });
  assert.deepEqual(schadenAn('erde', 'glutling', 1), { wert: 2, art: 'normal' });
  assert.deepEqual(schadenAn('luft', 'sturmkoloss', 1), { wert: 2, art: 'normal' }, 'Boss: kein Schutz, jede Figur kann gewinnen');
  assert.deepEqual(schadenAn('feuer', 'sturmkoloss', 1), { wert: 4, art: 'stark' });
  assert.equal(schadenAn('blitz', 'glutling').wert, 0);
  assert.equal(grundSchaden(1), 2); assert.equal(grundSchaden(3), 3); assert.equal(grundSchaden(5), 4);
  assert.equal(gegnerSchaden('glutling'), 1); assert.equal(gegnerSchaden('glutkoloss'), 2);
});
test('Jede Startfigur kann jeden Gegner besiegen (mind. 1 Schaden je Treffer)', async () => {
  const FIG = (await import('../../src/v7/figuren.json', { with: { type: 'json' } })).default;
  for (const f of FIG.startkarten) for (const typ of [...Object.keys(GEGNER), ...Object.keys(BOSSE)]) assert.ok(Math.max(...FIG.figuren[f].elemente.map((e) => schadenAn(e, typ, 1).wert)) >= 1, `${f} gegen ${typ}`);
});
test('Antike-Gegner etwas zäher', () => { assert.equal(lebenVon('glutling', 'antike'), lebenVon('glutling', 'moderne') + 2); assert.equal(lebenVon('glutkoloss', 'antike'), BOSSE.glutkoloss.leben); });
test('EP und Stufen', () => {
  assert.equal(epFuer(1), 30); assert.equal(epBis(1), 0); assert.equal(epBis(2), 30); assert.equal(epBis(3), 80);
  assert.equal(stufeAus(0), 1); assert.equal(stufeAus(29), 1); assert.equal(stufeAus(30), 2); assert.equal(stufeAus(80), 3); assert.equal(stufeAus(1e9), MAX_STUFE);
  assert.deepEqual(stufenAnteil(40), { stufe: 2, hier: 10, noetig: 50, anteil: 0.2 });
  assert.equal(maxHerzen(1), 5); assert.equal(maxHerzen(3), 6); assert.equal(maxHerzen(10), 9);
  assert.equal(abklingFaktor(1), 1); assert.equal(abklingFaktor(3), 0.85); assert.equal(abklingFaktor(5), 0.7);
  assert.ok(neuAufStufe(3).some((t) => /Elementkraft II/.test(t)));
});
test('Abklingzeit: Element-Ausbau lädt schneller, V7-Aufruf ohne Faktor unverändert', () => {
  const a = createAbklingen(); a.starten('feuer', 0); assert.equal(a.rest('feuer', 0), 0.8);
  const b = createAbklingen(); b.starten('feuer', 0, 0.5); assert.equal(b.rest('feuer', 0), 0.4); assert.equal(b.anteil('feuer', 0), 1); assert.ok(b.bereit('feuer', 0.41));
});
