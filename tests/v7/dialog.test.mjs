// V7 · Sprechblasen nutzen die vorhandenen Dialog-JSON-Bäume (keine neuen Story-Texte).
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAEUME, createAblauf } from '../../src/v7/dialog.js';

const speicher = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const zustand = (figur = 'doris') => () => ({ figure: figur, trades: 1, total: { fell: 1 }, res: {}, done: {} });

test('alle Bäume des Spiels sind geladen und öffnen', () => {
  for (const id of ['eric-huette', 'wolf-wald', 'v5-kapitaen-erde', 'v5-kapitaen-antike', 'v5-sokrates', 'haendler-forum-antike', 'bewohner-waechter-antike', 'bewohner-gelehrte-antike']) {
    assert.ok(BAEUME[id], id);
    const a = createAblauf({ zustand: zustand(), speicher: speicher() });
    const b = a.open(id);
    assert.ok(b && b.text.length > 0 && b.optionen.length > 0, id);
  }
});

test('Kapitän: keine Crew-Option, Reise löst den Welt-Wechsel aus', () => {
  for (const [id, ziel] of [['v5-kapitaen-erde', 'antike'], ['v5-kapitaen-antike', 'erde']]) {
    const reisen = [];
    // Breitensuche über die Antworten (bis Tiefe 4), bis eine Reise ausgelöst wird
    const pfade = [[]]; let gefunden = null;
    while (pfade.length && !gefunden) {
      const p = pfade.shift(); if (p.length > 4) continue;
      const a = createAblauf({ zustand: zustand(), speicher: speicher(), hooks: { schiffReise: (e) => reisen.push(e.ziel) } });
      let b = a.open(id); for (const i of p) b = a.waehle(i);
      if (reisen.length) { gefunden = p; break; }
      if (!b) continue;
      for (const t of b.optionen) assert.ok(!/crew/i.test(t), 'keine Crew-Antwort: ' + t);
      b.optionen.forEach((_, i) => pfade.push([...p, i]));
    }
    assert.ok(gefunden, id + ': Reise erreichbar');
    assert.equal(reisen[0], ziel);
  }
});

test('Figurenname wird eingesetzt, kein Platzhalter bleibt stehen', () => {
  const a = createAblauf({ zustand: zustand('maya'), speicher: speicher() });
  const b = a.open('v5-kapitaen-erde');
  assert.ok(!/\{figur\}/.test(b.text));
});
