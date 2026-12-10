// V5-Geschichte ohne Browser: Bäume, Aufträge, Ereignis-Vertrag. Aufruf: node shiva-tools/v5-story.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { checkCond } from '../src/dialog/dialog.js';
import { getTree, V5, QUESTS, questsFor } from '../src/dialogues/index.js';
import { questDone, questProgress } from '../src/ui/quest-hud.js';
const require = createRequire(import.meta.url);
const BL = require('../tests/blocked-lists.js');
const j = (...p) => p.join(''); // zusammengesetzt, damit die Liste sich nicht selbst meldet
// Weitere Fremdtitel, die in keinem Diff stehen dürfen (Teile zusammengesetzt)
const FREMD = [j('Cr', 'eed'), j('Odys', 'sey'), j('Val', 'halla'), j('Assas', 'sin'), j('Vik', 'ings'), j('Wikin', 'ger')];
let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };
const asArr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const DATA = new URL('../src/dialogues/data/', import.meta.url).pathname;
const treeIds = readdirSync(DATA).filter((f) => /^v5-.+\.json$/.test(f) && f !== 'v5.json').map((f) => f.replace('.json', ''));
const qids = new Set(QUESTS.map((q) => q.id));
const ZIELE = ['antike', 'erde'];

check(treeIds.length === 6, `6 V5-Bäume gefunden: ${treeIds.join(', ')}`);
for (const id of treeIds) check(!!getTree(id), `${id}: in index.js registriert`);
// ablauf zeigt auf echte Bäume
for (const z of ZIELE) for (const ph of ['hafen', 'reise', 'ankunft']) check(!!V5.baum(z, ph), `V5.baum('${z}','${ph}') -> ${V5.ablauf[z][ph]}`);
// Aufträge
for (const id of V5.auftraege) check(qids.has(id), `Auftrag ${id} in quests.json`);
check(questsFor('erde').some((q) => q.id === 'v5_ueberfahrt') && !questsFor('antike').some((q) => q.id === 'v5_ueberfahrt'), 'v5_ueberfahrt nur in Erde-Liste');
check(['v5_ankunft', 'v5_rueckkehr'].every((i) => questsFor('antike').some((q) => q.id === i)), 'v5_ankunft + v5_rueckkehr in Antike-Liste');

// Alle Knoten, Effekte, Referenzen
const effects = [];
for (const id of treeIds) {
  const t = getTree(id), nodes = t.nodes, has = (n) => Object.prototype.hasOwnProperty.call(nodes, n);
  let refs = 0, bad = [];
  for (const [nid, n] of Object.entries(nodes)) {
    const targets = [...asArr(n.route).map((r) => r.goto), n.fallback, n.next, ...asArr(n.options).map((o) => o.next)].filter(Boolean);
    for (const x of targets) { refs++; if (!has(x)) bad.push(`${nid}->${x}`); }
    for (const e of [...asArr(n.enter), ...asArr(n.once), ...asArr(n.options).flatMap((o) => asArr(o.effects))]) if (e && typeof e === 'object') effects.push({ tree: id, e });
  }
  check(!bad.length && refs > 0, `${id}: ${refs} Verweise lösen auf ${bad.join(' ')}`);
  check(has(t.start), `${id}: start vorhanden`);
  // Text-Länge
  const longN = Object.entries(nodes).filter(([, n]) => typeof n.text === 'string' && n.text.length > 200).map(([k]) => k);
  const longO = Object.values(nodes).flatMap((n) => asArr(n.options)).filter((o) => o.text.length > 45).map((o) => o.text);
  check(!longN.length && !longO.length, `${id}: Knotentext ≤ 200, Antwort ≤ 45 Zeichen ${longN.join(',')}${longO.join(',')}`);
  // Alle Pfade enden (Schleifen je Knoten höchstens zweimal)
  let ends = 0, stuck = false; const seen = new Map();
  const go = (nid, trail) => { const n = nodes[nid]; if (!n) { stuck = true; return; } if (n.route) { for (const r of n.route) go(r.goto, trail); return; } if ((trail.filter((x) => x === nid).length) > 1) return; for (const o of n.options) { if (o.close) ends++; else go(o.next, [...trail, nid]); } };
  go(t.start, []);
  check(ends > 0 && !stuck, `${id}: ${ends} Pfade enden mit close`);
}
// Effekt-Vertrag
const quest = effects.filter((x) => x.e.action === 'quest'), reise = effects.filter((x) => x.e.action === 'schiffReise');
check(quest.length > 0 && quest.every((x) => qids.has(x.e.id) && ['aktiv', 'done'].includes(x.e.status)), `quest-Effekte (${quest.length}): id in quests.json, status aktiv|done`);
check(reise.length === 3 && reise.every((x) => ZIELE.includes(x.e.ziel)), `schiffReise-Effekte (${reise.length}) mit ziel antike|erde`);
check(reise.filter((x) => x.e.ziel === 'antike').every((x) => x.tree === 'v5-kapitaen-erde') && reise.filter((x) => x.e.ziel === 'erde').every((x) => x.tree === 'v5-kapitaen-antike'), 'Abfahrt zur Antike nur im Erde-Hafen, Heimfahrt nur im Antike-Hafen');
check(!effects.some((x) => x.e.action === 'weltWandel'), 'V5 nutzt weltWandel nicht (Mission-Wahl bleibt getrennt)');
check(effects.every((x) => !x.e.action || ['quest', 'schiffReise'].includes(x.e.action)), 'nur Aktionen quest + schiffReise');

// Spielstand-Simulation (nur bestehende Felder: visited, trades, total, Dialog-Flags).
// V5-Stand kommt über quest:update (Hörer schreibt visited.<id> bzw. visited.<id>_aktiv). Der Test bildet das nach.
const sim = (s, list) => { for (const e of list) if (e.action === 'quest') { if (e.status === 'done') s.visited[e.id] = true; else s.visited[`${e.id}_aktiv`] = true; } };
const meld = (s, list) => sim(s, list.map((q) => ({ action: 'quest', ...q })));
const state = { visited: {}, trades: 0, total: { fell: 0 } };
const Q = (id) => QUESTS.find((q) => q.id === id);
check(!questDone(Q('v5_ueberfahrt'), state) && !questDone(Q('v5_ankunft'), state) && !questDone(Q('v5_rueckkehr'), state), 'Start: kein V5-Auftrag erledigt');
const once = (tree, node) => asArr(getTree(tree).nodes[node].once).filter((e) => e.action);
sim(state, once('v5-kapitaen-erde', 'begruessung'));
check(state.visited.v5_ueberfahrt_aktiv && !questDone(Q('v5_ueberfahrt'), state), 'Begrüßung am Hafen: v5_ueberfahrt aktiv, noch nicht erledigt');
// Ankunft in der alten Antike-Welt: reise:ankunft { welt:'antike' }
const anA = V5.ankunft({ welt: 'antike' });
check(anA && anA.baum && anA.baum.id === 'v5-ankunft-antike', "V5.ankunft({welt:'antike'}) -> Baum v5-ankunft-antike");
meld(state, anA.auftraege);
check(questDone(Q('v5_ueberfahrt'), state), 'reise:ankunft antike: v5_ueberfahrt erledigt');
check(state.visited.v5_ankunft_aktiv && !questDone(Q('v5_ankunft'), state), 'reise:ankunft antike: v5_ankunft aktiv, noch nicht erledigt');
check(state.visited.v5_rueckkehr_aktiv && !questDone(Q('v5_rueckkehr'), state), 'reise:ankunft antike: v5_rueckkehr aktiv');
// Ankunftsbaum fertig gesprochen -> dialog:close mit treeId v5-ankunft-antike
meld(state, [{ id: 'v5_ankunft', status: 'done' }]);
check(questDone(Q('v5_ankunft'), state), 'Ankunftsbaum beendet: v5_ankunft erledigt');
// Heimkehr: reise:ankunft { welt:'erde' }
const anE = V5.ankunft({ welt: 'erde' });
check(anE && anE.baum && anE.baum.id === 'v5-ankunft-erde', "V5.ankunft({welt:'erde'}) -> Baum v5-ankunft-erde");
meld(state, anE.auftraege);
check(questDone(Q('v5_rueckkehr'), state), 'reise:ankunft erde: v5_rueckkehr erledigt');
check(V5.ankunft({}) === null && V5.ankunft({ welt: 'mond' }) === null, 'reise:ankunft ohne gültige welt -> null');
// Start der Fahrt: schiffReise { ziel } -> reise:start { nach, von, quelle }
const rs = V5.reiseStart({ ziel: 'antike' });
check(rs && rs.nach === 'antike' && rs.von === 'erde' && rs.quelle === 'dialog', "schiffReise ziel antike -> reise:start {nach:'antike', von:'erde', quelle:'dialog'}");
const rs2 = V5.reiseStart({ ziel: 'erde' });
check(rs2 && rs2.nach === 'erde' && rs2.von === 'antike', "schiffReise ziel erde -> reise:start {nach:'erde', von:'antike'}");
check(V5.reiseStart({}) === null, 'schiffReise ohne ziel -> null');
check(V5.ereignisse.start === 'reise:start' && V5.ereignisse.ankunft === 'reise:ankunft', 'v5.json Ereignisnamen: reise:start + reise:ankunft');
const ALT = j('schiff', ':reise'), WW = j('welt', ':wandel'), WG = j('welt', ':gewandelt');
check(![ALT, WW, WG].some((n) => JSON.stringify(V5.ereignisse).includes(n)), 'v5.json: Vertrag enthält nur reise:start, reise:ankunft, quest:update');
check(questProgress(Q('v5_ankunft').bedingung, state) === '', 'Auftragsliste zeigt Text statt „Orte 0/1“ (kein Fortschrittsbalken bei v5_*)');
// Routing am Erde-Hafen
const route = (s, flags) => { const n = getTree('v5-kapitaen-erde').nodes.start; const st = { ...s, flags }; return n.route.find((r) => checkCond(r.when, st)).goto; };
check(route({ trades: 0, total: { fell: 0 } }, {}) === 'noch_nicht', 'Erde-Hafen: ohne Mission -> noch_nicht');
check(route({ trades: 0, total: { fell: 0 } }, { kennt: true }) === 'noch_nicht_wieder', 'Erde-Hafen: bekannt, ohne Mission -> noch_nicht_wieder');
check(route({ trades: 1, total: { fell: 1 } }, {}) === 'begruessung', 'Erde-Hafen: Mission fertig, neu -> begruessung');
check(route({ trades: 1, total: { fell: 1 } }, { kennt: true }) === 'wieder', 'Erde-Hafen: Mission fertig, bekannt -> wieder');
check(route({ trades: 1, total: { fell: 0 } }, {}) === 'noch_nicht', 'Erde-Hafen: nur Handel -> noch_nicht (beide Teile nötig)');
// Vor der Mission ist die Abfahrt nicht erreichbar
{
  const t = getTree('v5-kapitaen-erde'); const reach = new Set(); const q = ['noch_nicht', 'noch_nicht_wieder'];
  while (q.length) { const id = q.pop(); if (reach.has(id)) continue; reach.add(id); const n = t.nodes[id]; for (const o of asArr(n.options)) if (o.next) q.push(o.next); }
  check(![...reach].some((id) => asArr(t.nodes[id].options).some((o) => asArr(o.effects).some((e) => e.action === 'schiffReise'))), 'Vor der Mission führt kein Pfad zur Abfahrt');
}
// Namen / Sperrlisten
const raw = [...treeIds, 'v5', 'quests'].map((f) => readFileSync(`${DATA}${f}.json`, 'utf8')).join('\n');
const names = ['Jorin', 'Tessa', 'Bero', 'Mirel'];
check(names.every((n) => !BL.releasedNames.includes(n) && !BL.blockedRealNames.some((b) => new RegExp(`\\b${b}\\b`, 'i').test(n))), 'Figurennamen weder freigegebene noch gesperrte Namen');
check(!/Siva|Simon|Robin|Doris|Eric|Christine/i.test(raw), 'keine Namen Siva/Simon/Robin/Doris/Eric/Christine');
check(![...BL.blockedGames, ...BL.blockedBrands].some((n) => new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(raw)), 'keine Spiele-/Markennamen (Sperrliste)');
check(!FREMD.some((n) => new RegExp(n, 'i').test(raw)), 'keine weiteren Fremdtitel in den V5-Daten');
check(!/\u20ac|https?:|www\./i.test(raw) && !/R\.Brandt|Brandt/i.test(raw), 'kein €, kein Link, kein Firmenname');

// Vertrag im Einbau-Vorschlag (main.js-Patch): reise:start gesendet, reise:ankunft gehört, kein welt:wandel im V5-Teil
{
  const patch = readFileSync(new URL('../vorschlaege/v5-story-main.js.patch', import.meta.url), 'utf8');
  const added = patch.split('\n').filter((l) => l.startsWith('+')).join('\n');
  check(/emit\('reise:start'/.test(added), 'Patch: Hook schiffReise sendet reise:start');
  check(/on\('reise:ankunft'/.test(added) && /V5\.ankunft\(p\)/.test(added), 'Patch: Hörer auf reise:ankunft öffnet Ankunftsbaum');
  const alt = j('schiff', ':reise');
  check(!added.includes(alt), 'Patch: alter Ereignisname kommt nicht vor');
  check(!/emit\('welt:(wandel|gewandelt)'/.test(added), 'Patch: V5 sendet kein welt:wandel');
}

console.log(`\n${ok} OK / ${fails.length} FEHL`);
process.exit(fails.length ? 1 : 0);
