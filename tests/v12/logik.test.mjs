// Node-Tests für die reine V12-Spiellogik: node tests/v12/logik.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../../v12/js/logik.js';

let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
t('Kids ohne Waffen und Kriminalität', () => {
  const inhalte = [{ id: 'laser', waffe: true }, { id: 'raub', kriminalitaet: true }, { id: 'sterne' }];
  assert.deepEqual(L.filtere('kids', inhalte).map((x) => x.id), ['sterne']);
  assert.deepEqual(L.filtere('standard', inhalte).map((x) => x.id), ['laser', 'sterne']);
  assert.equal(L.edition('kids').waffen, false); assert.equal(L.edition('kids').kriminalitaet, false);
});
t('Outfit blättern und prüfen', () => {
  let o = { ...L.STANDARD_OUTFIT }; o = L.blaettere(o, 'kopf', 1); assert.equal(o.kopf, 'kappe');
  o = L.blaettere(o, 'kopf', -2); assert.equal(o.kopf, 'helm');
  assert.equal(L.pruefeOutfit({ oberteil: 'xx', farbeOben: 123 }).oberteil, 'shirt');
});
t('Auto fährt, Kids gedrosselt', () => {
  const w = L.auto('sport'); const z = { x: 0, z: 0, winkel: 0, v: 0 };
  for (let i = 0; i < 600; i++) L.autoSchritt(z, w, { gas: 1 }, 1 / 60);
  assert.ok(z.v <= w.vmax && z.v > 30); assert.ok(z.z > 50);
  const k = { x: 0, z: 0, winkel: 0, v: 0 };
  for (let i = 0; i < 600; i++) L.autoSchritt(k, w, { gas: 1 }, 1 / 60, 'kids');
  assert.ok(k.v <= L.KIDS_VMAX);
});
t('Karte Heidelberg-Platzhalter gültig', () => {
  const k = JSON.parse(readFileSync(new URL('../../v12/karten/heidelberg-platzhalter.json', import.meta.url)));
  const r = L.pruefeKarte(k); assert.ok(r.ok, r.fehler.join(', ')); assert.ok(r.karte.gebaeude.length > 50);
  assert.equal(L.pruefeKarte({}).ok, false);
});
t('Kartenpfad nur lokal', () => {
  assert.ok(L.kartenPfadErlaubt('./karten/x.json')); assert.ok(!L.kartenPfadErlaubt('https://example.org/x.json')); assert.ok(!L.kartenPfadErlaubt('//x/y.json'));
});
t('Stand speichern/laden', () => {
  const m = new Map(); const sp = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const s = L.neuerStand(); s.outfit.kopf = 'helm'; s.auto = 'bus'; L.speichere(sp, s);
  const g = L.lade(sp); assert.equal(g.outfit.kopf, 'helm'); assert.equal(g.auto, 'bus');
});
console.log(n, 'Tests grün');
