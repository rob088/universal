// V6 · Kein PvP (Robin, 10.12.2026): Bändigen trifft nur Monster, Verbündete nehmen nie Schaden; Elemente ergänzen sich (Synergie), heben sich nie auf.
// Aufruf: node tests/v6/team.test.mjs
import { createPhysik } from '../../src/workers/physik.js';
import { createBaendigen } from '../../src/workers/baendigen.js';
import { nachricht, pruefe } from '../../src/net/protokoll.js';
import FIGUREN from '../../src/v6/figuren.json' with { type: 'json' };

let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) ok++; else fails.push(m); };
const out = [];
let physik, baendigen;
physik = createPhysik((m) => { out.push(m); if (m.typ === 'baendigen:kollision') baendigen(m); });
baendigen = createBaendigen((m) => { out.push(m); if (m.typ === 'baendigen:effekt') physik(m); });
const stand = { offen: ['wurzel', 'sakral'], erlaubt: ['wurzel', 'sakral'] };
const wirf = (element, faehigkeit) => baendigen(nachricht('baendigen:eingabe', { figur: 'doris', element, faehigkeit, richtung: [0, 0, 1], position: [0, 1, 0], stand }, 'hauptprozess', 1));
// Verbündeter steht direkt in der Flugbahn (z = 3), Monster dahinter (z = 9)
const ziele = [[0, 1, 3, 1.0, 'pferd', 'verbuendet'], [0, 1, 3, 1.0, 'figur:christine', 'verbuendet'], [0, 1, 9, 0.9, 'monster:erde:0', 'monster']];
const lauf = () => { for (let i = 0; i < 40; i++) physik(nachricht('physik:schritt', { dt: 0.05, boden: [], ziele }, 'hauptprozess', 2)); };

check(FIGUREN.team.freundTreffer === false && FIGUREN.team.ziele.join() === 'monster', 'figuren.json: freundTreffer aus, Ziele nur Monster');
wirf('wasser', 'wasserstrahl'); lauf();
const koll = out.filter((m) => m.typ === 'baendigen:kollision'), tr = out.filter((m) => m.typ === 'baendigen:treffer');
check(koll.length === 1 && koll[0].daten.objekt === 'monster:erde:0', 'Strahl fliegt durch Verbündete und trifft nur das Monster (' + koll.map((k) => k.daten.objekt).join(',') + ')');
check(!koll.some((k) => !/^monster:/.test(k.daten.objekt)) && !tr.some((t) => !/^monster:/.test(t.daten.objekt)), 'Verbündete: keine Kollision, kein Schaden');
check(tr.length === 1 && tr[0].daten.schaden > 0, 'Monster nimmt Schaden: ' + (tr[0] && tr[0].daten.schaden));
// Direkte (gefälschte) Kollision mit Verbündeten wird verworfen
const n0 = out.length;
baendigen(nachricht('baendigen:kollision', { figur: 'doris', objekt: 'figur:christine', position: [0, 1, 3], element: 'erde', stufe: 3 }, 'physik', 3));
baendigen(nachricht('baendigen:kollision', { figur: 'doris', objekt: 'pferd', position: [0, 1, 3], element: 'feuer', stufe: 3 }, 'physik', 3));
check(out.length === n0, 'Kollision mit Verbündeten (Figur, Pferd) erzeugt keinen Treffer');
// Erde + Wasser am selben Monster: beide Treffer zählen (ergänzen sich), keine Kombo-Werte, nichts hebt sich auf
baendigen(nachricht('baendigen:kollision', { figur: 'doris', objekt: 'monster:erde:1', position: [0, 1, 9], element: 'erde', stufe: 1 }, 'physik', 4));
baendigen(nachricht('baendigen:kollision', { figur: 'simon', objekt: 'monster:erde:1', position: [0, 1, 9], element: 'wasser', stufe: 1 }, 'physik', 4));
const t2 = out.filter((m) => m.typ === 'baendigen:treffer' && m.daten.objekt === 'monster:erde:1');
check(t2.length === 2 && t2[0].daten.schaden === t2[1].daten.schaden && t2.every((t) => t.daten.synergie === undefined), 'Erde + Wasser: beide Treffer zählen gleich, keine Kombo-Werte: ' + t2.map((t) => t.daten.schaden).join(' + '));
check(t2.every((t) => t.daten.schaden > 0), 'Kein Element hebt ein anderes auf (Schaden immer > 0)');
check(!FIGUREN.team.synergien, 'Keine Synergie-Tabelle mehr (Robin, 10:16)');
check(out.every((m) => !pruefe(m)), 'Alle Nachrichten gültig nach src/net/protokoll.js');
console.log(`\n${ok} OK, ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
