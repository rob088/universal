// V9 · Strategie-Regeln, Siedlung, Epochen, Helfer, Wellen, Speichern/Übernahme, große Welt, Nebel (Node, ohne Browser)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../src/v9/regeln9.js';
import { SCHLUESSEL_V9, migriereV8, AUFBAU, createReich } from '../../src/v9/reich.js';
import { createNebel } from '../../src/v9/nebel.js';
import { GROSS, REGIONEN, BAUPLAETZE, HERZ, regionAn, erreichbar } from '../../src/v9/grosswelt.js';
import { baueWelt, baueGrundwelt, istFest, T } from '../../src/v7/welt.js';
import { GEGNER } from '../../src/v8/regeln8.js';

const speicher = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const viel = { holz: 9999, stein: 9999, nahrung: 9999, kristall: 9999 };

test('Speicher-Schlüssel nur unter universal-v9-*', () => { for (const k of Object.values(SCHLUESSEL_V9)) assert.match(k, /^universal-v9-/); });

test('V8-Fortschritt wird übernommen, V8-Schlüssel bleiben, vorhandener V9-Stand wird nicht überschrieben', () => {
  const sp = speicher(); sp.setItem('universal-v8-spielstand', '{"v":1,"ep":77}'); sp.setItem('universal-v8-entdeckt', '{"orte":["a"]}'); sp.setItem('universal-v8-ton', '0');
  sp.setItem('universal-v9-ton', '1');
  const l = migriereV8(sp);
  assert.deepEqual(l.sort(), ['entdeckt', 'stand']);
  assert.equal(sp.getItem('universal-v9-spielstand'), '{"v":1,"ep":77}'); assert.equal(sp.getItem('universal-v9-ton'), '1', 'V9-Wert bleibt');
  assert.equal(sp.getItem('universal-v8-spielstand'), '{"v":1,"ep":77}', 'V8 bleibt stehen');
  assert.deepEqual(migriereV8(sp), [], 'nur einmal');
  assert.deepEqual(migriereV8(null), []);
});

test('Sammeln: Rohstoffe, Quellen mit Vorrat, Lager erhöht Ertrag', () => {
  assert.deepEqual(R.ROHSTOFFE, ['holz', 'stein', 'nahrung', 'kristall']);
  for (const [art, q] of Object.entries(R.QUELLEN)) { assert.ok(R.ROHSTOFFE.includes(q.res), art); assert.ok(q.vorrat > 0, art); }
  assert.ok(R.sammelMenge('holz', 1) > R.sammelMenge('holz', 0)); assert.equal(R.sammelMenge('kristall', 3), 1, 'Kristall bleibt selten');
  const r = createReich(speicher()); r.gib('holz', 5); r.gib('holz', -9); assert.equal(r.res.holz, 0, 'nie unter 0'); assert.equal(r.gib('gold', 5), 0, 'unbekannter Rohstoff');
});

test('Bauen: Plätze, Kosten, Epochen-Sperre, Ausbau bis zur Epochen-Grenze, Reparatur', () => {
  const r = createReich(speicher());
  assert.equal(r.baue('p0', 'haus').grund, 'rohstoffe');
  r.gibAlle({ holz: 100, stein: 100 });
  assert.ok(r.baue('p0', 'haus').ok); assert.equal(r.res.holz, 80); assert.equal(r.res.stein, 95);
  assert.equal(r.baue('p0', 'lager').grund, 'belegt'); assert.equal(r.baue('p99', 'lager').grund, 'platz');
  assert.equal(r.baue('p1', 'turm').grund, 'epoche', 'Turm erst in der Antike'); assert.equal(r.baue('p1', 'tempel').grund, 'epoche');
  assert.equal(r.ausbauen('p0').grund, 'epoche', 'Urzeit: nur Stufe 1');
  r.gibAlle(viel); r.setzeEpoche('antike'); const a = r.ausbauen('p0'); assert.ok(a.ok && a.stufe === 2);
  assert.deepEqual(R.gebaeudeKosten('haus', 2), { holz: 32, stein: 8 });
  assert.equal(r.ausbauen('p0').grund, 'epoche'); r.setzeEpoche('mittelalter'); assert.equal(r.ausbauen('p0').stufe, 3); assert.equal(r.ausbauen('p0').grund, 'max');
  r.setzeLeben('p0', 3); assert.ok(r.reparierKosten('p0').holz > 0); assert.ok(r.repariere('p0').ok); assert.equal(r.bauten.p0.leben, r.bauten.p0.max);
  assert.equal(BAUPLAETZE.length, 16);
});

test('Epochen: Urzeit → Antike → Mittelalter → Moderne, mit Gebäuden und Kosten', () => {
  assert.deepEqual(R.EPOCHEN.map((e) => e.name), ['Urzeit', 'Antike', 'Mittelalter', 'Moderne']);
  const r = createReich(speicher()); assert.equal(r.epoche, 'urzeit');
  assert.equal(r.aufsteigen().grund, 'gebaeude'); assert.deepEqual(r.epocheFehlt(), ['Haus', 'Lager', 'Rohstoffe']);
  r.gibAlle({ holz: 45, stein: 5 }); r.baue('p0', 'haus'); r.baue('p1', 'lager');
  assert.equal(r.aufsteigen().grund, 'rohstoffe');
  r.gibAlle({ holz: 60, stein: 30, nahrung: 40 }); assert.ok(r.aufsteigen().ok); assert.equal(r.epoche, 'antike'); assert.deepEqual(r.res, { holz: 0, stein: 0, nahrung: 0, kristall: 0 });
  r.gibAlle(viel); assert.equal(r.aufsteigen().grund, 'gebaeude'); r.baue('p2', 'werkstatt'); r.baue('p3', 'turm');
  assert.ok(r.aufsteigen().ok); assert.equal(r.epoche, 'mittelalter'); r.baue('p4', 'tempel'); assert.ok(r.aufsteigen().ok); assert.equal(r.epoche, 'moderne');
  assert.equal(r.aufsteigen().grund, 'max'); assert.ok(R.epochenFaktor('moderne') > R.epochenFaktor('urzeit'));
});

test('Helfer: Sammler, Wächter (Werkstatt), Bogenschützen (Turm), Platz durch Häuser (max 12)', () => {
  const r = createReich(speicher()); r.gibAlle(viel);
  assert.equal(r.platz(), 2); assert.ok(r.rekrutiere('sammler').ok); assert.ok(r.rekrutiere('sammler').ok); assert.equal(r.rekrutiere('sammler').grund, 'platz');
  r.baue('p0', 'haus'); assert.equal(r.platz(), 4);
  assert.equal(r.rekrutiere('waechter').grund, 'gesperrt'); r.setzeEpoche('antike'); assert.equal(r.rekrutiere('waechter').grund, 'gesperrt', 'braucht Werkstatt');
  r.baue('p1', 'werkstatt'); assert.ok(r.rekrutiere('waechter').ok); r.baue('p2', 'turm'); assert.ok(r.rekrutiere('schuetze').ok);
  assert.equal(r.rekrutiere('drache').grund, 'typ');
  assert.equal(R.einheitenPlatz(99), 12); assert.deepEqual(Object.keys(R.EINHEITEN), ['sammler', 'waechter', 'schuetze']);
  assert.equal(new Set(r.einheiten.map((e) => e.id)).size, r.einheiten.length, 'eindeutige Ids');
});

test('Wellen: wachsen mit Nummer und Epoche, Belohnung, Typen aus allen Elementen', () => {
  assert.ok(R.wellenGroesse(1, 'urzeit') >= 2 && R.wellenGroesse(6, 'moderne') > R.wellenGroesse(1, 'urzeit')); assert.ok(R.wellenGroesse(99, 'moderne') <= 14);
  assert.ok(R.wellenStufe('moderne') > R.wellenStufe('urzeit')); assert.ok(R.wellenLohn(3).holz > R.wellenLohn(1).holz);
  const t = R.wellenTypen(4, 8); assert.equal(t.length, 8); for (const x of t) assert.ok(GEGNER[x] || R.GEGNER9[x], x);
  assert.ok(R.WELLE.abstand >= 120 && R.WELLE.warnung >= 10, 'genug Zeit zwischen Wellen und Vorwarnung');
  const r = createReich(speicher()); assert.equal(r.welleGehalten(), 1); assert.equal(r.welleVorbei(), 2); assert.deepEqual(r.welle, { nr: 2, gehalten: 1 });
});

test('Kampf: neue Wildlinge (Fern, Heiler), Stufen, Ausweichen, Kombos', () => {
  assert.ok(R.GEGNER9.schleuderling.fern && R.GEGNER9.funkler.fern && R.GEGNER9.pflegling.heiler);
  for (const g of Object.values(R.GEGNER9)) assert.ok(['erde', 'feuer', 'wasser', 'luft'].includes(g.element));
  assert.equal(R.stufeLeben(10, 1), 10); assert.ok(R.stufeLeben(10, 4) > 18); assert.ok(R.ausholZeit(3) < R.ausholZeit(1));
  assert.ok(R.AUSWEICHEN.abklingen > R.AUSWEICHEN.dauer && R.AUSWEICHEN.schutz > 0);
  assert.equal(R.komboAus('wasser', 'feuer').id, 'dampf'); assert.equal(R.komboAus('feuer', 'wasser').id, 'dampf'); assert.equal(R.komboAus('feuer', 'feuer'), null);
  const paare = new Set(); for (const a of ['erde', 'feuer', 'wasser', 'luft']) for (const b of ['erde', 'feuer', 'wasser', 'luft']) { const k = R.komboAus(a, b); if (k) paare.add(k.id); }
  assert.equal(paare.size, 6, 'jedes Element-Paar hat eine Kombo'); assert.equal(R.serienBonus(2), 0); assert.ok(R.serienBonus(3) >= 1);
});

test('Aufbau-Kette: 12 Schritte, Siva-Sätze kurz, verarbeite/pruefeErfuellt', () => {
  assert.equal(AUFBAU.schritte.length, 12); for (const s of AUFBAU.schritte) assert.ok(s.siva.length <= 140 && s.text, s.id);
  const r = createReich(speicher());
  r.verarbeite({ typ: 'erkunden', region: 'berge' }); assert.equal(r.schritt().id, 'b-erkunden', 'falsche Region zählt nicht');
  r.verarbeite({ typ: 'erkunden', region: 'siedlung' }); assert.equal(r.schritt().id, 'b-holz');
  r.verarbeite({ typ: 'sammeln', res: 'stein', n: 50 }); assert.equal(r.schritt().id, 'b-holz');
  r.verarbeite({ typ: 'sammeln', res: 'holz', n: 9 }); r.verarbeite({ typ: 'sammeln', res: 'holz', n: 9 }); assert.equal(r.schritt().id, 'b-haus');
  r.gibAlle(viel); r.baue('p0', 'haus'); r.pruefeErfuellt(); assert.equal(r.schritt().id, 'b-sammler');
  r.setzeSchritt(11); r.setzeEpoche('mittelalter'); const e = r.pruefeErfuellt(); assert.ok(e.ketteFertig); assert.equal(r.schritt(), null);
});

test('Stand wird gespeichert und neu geladen', () => {
  const sp = speicher(); const r = createReich(sp); r.gibAlle({ holz: 30, stein: 5 }); r.baue('p3', 'haus'); r.regionEntdeckt('berge'); r.reisesteinAn('rs-berge');
  const r2 = createReich(sp); assert.equal(r2.bauten.p3.typ, 'haus'); assert.ok(r2.regionBekannt('berge') && r2.reisesteinAktiv('rs-berge') && r2.reisesteinAktiv('rs-heimat'));
  sp.setItem(SCHLUESSEL_V9.reich, '{kaputt'); assert.equal(createReich(sp).epoche, 'urzeit', 'kaputter Stand → neu');
});

for (const id of ['moderne', 'antike']) {
  test(`${id}: große Welt mindestens 4× V8, Regionen, alles erreichbar`, () => {
    const g = baueGrundwelt(id), w = baueWelt(id);
    assert.equal(w.w, GROSS.w); assert.equal(w.h, GROSS.h); assert.ok(w.w * w.h >= 4 * g.w * g.h, `${w.w}×${w.h} vs ${g.w}×${g.h}`);
    assert.equal(w.regionen.length, 5); assert.deepEqual(w.regionen.map((r) => r.id).sort(), REGIONEN[id].map((r) => r.id).sort());
    assert.equal(regionAn(w, 140, 30).id, 'siedlung'); assert.equal(regionAn(w, 200, 20).id, 'berge');
    const ok = erreichbar(w, w.start);
    for (const rs of w.reisesteine) assert.ok(ok({ x: rs.x, y: rs.y + 1.6 * T }), 'Reisestein erreichbar (Ankunftspunkt der Schnellreise): ' + rs.id);
    for (const o of w.orte) assert.ok(ok(o), 'Ort erreichbar: ' + o.id);
    assert.ok(ok({ x: w.herz.x, y: w.herz.y + 2 * T }), 'Siedlung erreichbar'); for (const p of w.wellenStart) assert.ok(ok(p), 'Wellen-Start erreichbar');
    assert.equal(w.reisesteine.length, 5); for (const p of BAUPLAETZE) for (let y = p.ty; y < p.ty + p.h; y++) for (let x = p.tx; x < p.tx + p.w; x++) assert.ok(!istFest(w, (x + 0.5) * T, (y + 0.5) * T), `Bauplatz frei ${p.id}`);
    for (const art of ['beerenbusch', 'steinhaufen', 'kristall']) assert.ok(w.obj.filter((o) => o.art === art).length >= 6, art);
    assert.ok(w.lager.length >= 10 && w.lager.some((l) => l.stufe >= 3), 'Lager mit Gefahrenstufen');
    assert.equal(HERZ.tx, Math.floor(w.herz.x / T));
  });
}

test('Nebel: aufdecken, Anteil, speichern je Welt, zurücksetzen', () => {
  const sp = speicher(); const w = baueWelt('moderne'); const n = createNebel(sp); n.setzeWelt(w);
  assert.equal(n.anteil(), 0); assert.ok(n.aufdecken(40 * T, 30 * T, 11) > 0); assert.ok(n.offen(5, 3)); assert.ok(!n.offen(25, 15));
  assert.equal(n.aufdecken(40 * T, 30 * T, 11), 0, 'nicht doppelt'); const a = n.anteil(); assert.ok(a > 0 && a < 0.1);
  n.speichern(); const n2 = createNebel(sp); n2.setzeWelt(w); assert.equal(n2.anteil(), a);
  n2.setzeWelt(baueWelt('antike')); assert.equal(n2.anteil(), 0, 'eigene Karte je Welt');
  n2.allesAuf(); assert.equal(n2.anteil(), 1); n2.zuruecksetzen(); assert.equal(n2.anteil(), 0); assert.equal(sp.getItem('universal-v9-nebel'), null);
});
