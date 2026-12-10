// V8 · Aufträge, EP, Speichern unter universal-v8-* (Node, ohne Browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import { AUFTRAEGE, SCHLUESSEL_V8, createFortschritt, zielText } from '../../src/v8/fortschritt.js';
import { baueWelt } from '../../src/v7/welt.js';

const speicher = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };

test('Schlüssel nur im Namensraum universal-v8-', () => { for (const k of Object.values(SCHLUESSEL_V8)) assert.match(k, /^universal-v8-/); });
test('Je Welt eine vollständige Kette, endet mit Koloss; Orte existieren in der Welt', () => {
  for (const w of ['moderne', 'antike']) {
    const a = AUFTRAEGE[w]; const welt = baueWelt(w); assert.ok(a.schritte.length >= 5);
    assert.equal(a.schritte.at(-1).typ, 'boss');
    for (const s of a.schritte) { assert.ok(s.text && s.siva, s.id); assert.ok(s.siva.length <= 95, 'Siva-Satz passt in die Sprechblase: ' + s.id); if (s.typ === 'ort') assert.ok(welt.orte.some((o) => o.id === s.ort), s.ort); }
    assert.equal(new Set(a.schritte.map((s) => s.id)).size, a.schritte.length);
  }
});
test('Kette Moderne komplett durchspielen: Schritte, EP, Bilanz, Speichern', () => {
  const sp = speicher(); let t = 1000; const f = createFortschritt(sp, () => t);
  assert.equal(f.starte('moderne').id, 'm-ueben');
  for (let i = 0; i < 3; i++) f.verarbeite('moderne', { typ: 'wirken' });
  assert.equal(f.schritt('moderne').id, 'm-raetsel');
  f.verarbeite('moderne', { typ: 'besiegen' }); assert.equal(f.schritt('moderne').id, 'm-raetsel', 'falscher Typ zählt nicht für den Schritt');
  f.verarbeite('moderne', { typ: 'raetsel' }); const r = f.verarbeite('moderne', { typ: 'raetsel' });
  assert.equal(r.schrittFertig.id, 'm-raetsel'); assert.equal(r.neuerSchritt.id, 'm-wildlinge');
  for (let i = 0; i < 3; i++) f.verarbeite('moderne', { typ: 'besiegen', staerke: i === 0 });
  for (let i = 0; i < 3; i++) f.verarbeite('moderne', { typ: 'fund' });
  f.verarbeite('moderne', { typ: 'ort', id: 'hafen' }); assert.equal(f.schritt('moderne').id, 'm-muehle', 'falscher Ort zählt nicht');
  f.verarbeite('moderne', { typ: 'ort', id: 'muehle' });
  f.verarbeite('moderne', { typ: 'boss', boss: 'glutkoloss' }); assert.equal(f.schritt('moderne').id, 'm-boss', 'falscher Koloss zählt nicht');
  f.verarbeite('moderne', { typ: 'niederlage' });
  t = 61000; const e = f.verarbeite('moderne', { typ: 'boss', boss: 'sturmkoloss' });
  assert.ok(e.ketteFertig); assert.equal(f.schritt('moderne'), null); assert.ok(e.stufe.nachher > e.stufe.vorher);
  const z = f.zusammenfassung('moderne'); assert.equal(z.dauerSek, 60); assert.equal(z.besiegt, 6, '1 vor dem Schritt + 3 Wildlinge + 2 Kolosse (auch der falsche zählt als vertrieben)'); assert.equal(z.funde, 3); assert.equal(z.niederlagen, 1); assert.equal(z.epGewonnen, f.ep);
  // Speichern und Laden
  const g = createFortschritt(sp); assert.equal(g.ep, f.ep); assert.ok(g.kette('moderne').fertig); assert.equal(g.statistik.bosse, 2);
  assert.ok([...sp.m.keys()].every((k) => k.startsWith('universal-v8-')));
  g.ketteNeu('moderne'); assert.equal(g.schritt('moderne').id, 'm-ueben'); assert.equal(g.ep, f.ep, 'EP bleiben beim Neuspielen');
});
test('Kaputter oder fremder Spielstand: sauberer Neustart', () => {
  const sp = speicher(); sp.setItem(SCHLUESSEL_V8.stand, '{kaputt'); assert.equal(createFortschritt(sp).ep, 0);
  sp.setItem(SCHLUESSEL_V8.stand, JSON.stringify({ v: 99, ep: 5 })); assert.equal(createFortschritt(sp).ep, 0);
  assert.equal(createFortschritt(null).starte('antike').id, 'a-agora');
  assert.equal(createFortschritt(null).starte('mond'), null);
});
test('Zielzeile', () => { assert.equal(zielText({ text: 'Sammle Funde', anzahl: 3 }, 1), 'Sammle Funde (1/3)'); assert.equal(zielText({ text: 'Geh zur Agora' }, 0), 'Geh zur Agora'); assert.equal(zielText(null), ''); });
