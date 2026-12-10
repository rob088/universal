// V7 · Regeln: Elemente je Figur, Startkarten, Paare, Begleiter, Abklingzeiten, kein Treffer auf Verbündete, Wirkungen in der Welt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIG, ELEMENTE, STARTKARTEN, elementeVon, darfWirken, nameVon, rolleVon, paarVon, elementZuTaste, tasteVon, createAbklingen, pruefeWirken, trifft, schaden, wirkung, imKegel, abstandZurStrecke } from '../../src/v7/regeln.js';

test('sechs Startkarten in fester Reihenfolge, Siva ist keine Startkarte', () => {
  assert.deepEqual(STARTKARTEN, ['doris', 'robinhood', 'simon', 'christine', 'magiceric', 'maya']);
  assert.equal(FIG.figuren.siva.startkarte, false);
  assert.ok(!STARTKARTEN.includes('siva'));
  assert.deepEqual(STARTKARTEN.map(nameVon), ['Doris', 'Robin Hood', 'Simon', 'Christine Fee', 'Magic Eric', 'Maya']);
});

test('Elemente je Figur laut Entscheidung', () => {
  assert.deepEqual(elementeVon('doris'), ['erde', 'wasser']);
  assert.deepEqual(elementeVon('robinhood'), ['luft']);
  assert.deepEqual(elementeVon('simon'), ['luft', 'feuer']);
  assert.deepEqual(elementeVon('christine'), ['erde']);
  assert.deepEqual(elementeVon('magiceric'), ['erde']);
  assert.deepEqual(elementeVon('maya'), ['erde', 'wasser', 'feuer', 'luft']);
  assert.equal(rolleVon('maya'), 'Herrin der vier Elemente');
  for (const n of ['katze', 'kapitaen', 'sokrates']) assert.deepEqual(elementeVon(n), [], n + ' bändigt nicht');
  assert.equal(darfWirken('robinhood', 'feuer'), false);
  assert.equal(darfWirken('simon', 'feuer'), true);
});

test('Paar Christine Fee und Magic Eric, Maya immer mit Katze, keine feste Gruppe für Simon', () => {
  assert.equal(paarVon('christine'), 'magiceric');
  assert.equal(paarVon('magiceric'), 'christine');
  assert.equal(FIG.figuren.maya.begleiter, 'katze');
  assert.equal(paarVon('simon'), null);
  assert.equal(rolleVon('simon'), '');
});

test('eine Taste je Element, Tasten 1 bis 4', () => {
  assert.deepEqual(ELEMENTE.map(tasteVon), ['1', '2', '3', '4']);
  for (const e of ELEMENTE) assert.equal(elementZuTaste(tasteVon(e)), e);
  assert.equal(elementZuTaste('5'), null);
});

test('Abklingzeit kurz und wirksam', () => {
  const ab = createAbklingen();
  assert.deepEqual(pruefeWirken('doris', 'erde', ab, 0), { ok: true });
  ab.starten('erde', 0);
  assert.equal(pruefeWirken('doris', 'erde', ab, 0.1).grund, 'abklingen');
  assert.ok(ab.anteil('erde', 0.1) > 0.5);
  assert.deepEqual(pruefeWirken('doris', 'wasser', ab, 0.1), { ok: true }, 'andere Elemente sind frei');
  assert.deepEqual(pruefeWirken('doris', 'erde', ab, FIG.elemente.erde.abklingSek + 0.01), { ok: true });
  assert.equal(pruefeWirken('doris', 'feuer', ab, 9).grund, 'fremdes Element');
  for (const e of ELEMENTE) assert.ok(FIG.elemente[e].abklingSek > 0 && FIG.elemente[e].abklingSek <= 1.5, e + ' kurz');
});

test('kein PvP, kein Treffer auf Verbündete', () => {
  assert.equal(trifft('monster'), true);
  for (const z of ['spieler', 'figur', 'begleiter', 'katze', 'npc', 'verbuendeter']) assert.equal(trifft(z), false, z);
  assert.equal(FIG.team.freundTreffer, false);
  assert.ok(schaden('feuer') > 0);
});

test('Elemente wirken auf die Welt', () => {
  assert.equal(wirkung('erde', 'fels'), 'zerbrochen');
  assert.equal(wirkung('wasser', 'feuer'), 'geloescht');
  assert.equal(wirkung('feuer', 'dornen'), 'verbrannt');
  assert.equal(wirkung('feuer', 'schale'), 'entzuendet');
  assert.equal(wirkung('luft', 'laub'), 'verweht');
  assert.equal(wirkung('luft', 'fels'), null);
  assert.ok(imKegel(0, 0, 1, 0, 3, 0.5, 4, 0.6));
  assert.ok(!imKegel(0, 0, 1, 0, -3, 0, 4, 0.6));
  assert.equal(abstandZurStrecke(5, 2, 0, 0, 10, 0), 2);
});
