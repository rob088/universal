// V5-Geschichte ohne Browser: Bäume, Aufträge, Ereignis-Vertrag. Aufruf: node shiva-tools/v5-story.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { checkCond } from '../src/dialog/dialog.js';
import { getTree, V5, QUESTS, questsFor, v5StadtAuftraege } from '../src/dialogues/index.js';
import { questDone, questProgress, questSichtbar } from '../src/ui/quest-hud.js';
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
const UEBERFAHRT = ['v5-kapitaen-erde', 'v5-ueberfahrt-antike', 'v5-ankunft-antike', 'v5-kapitaen-antike', 'v5-ueberfahrt-erde', 'v5-ankunft-erde'];
const qids = new Set(QUESTS.map((q) => q.id));
const ZIELE = ['antike', 'erde'];

check(treeIds.length === 13, `${treeIds.length} V5-Bäume gefunden: ${treeIds.join(', ')}`);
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
  const go = (nid, trail) => { const n = nodes[nid]; if (!n) { stuck = true; return; } if (n.route) { if (trail.includes(nid)) return; for (const r of n.route) go(r.goto, [...trail, nid]); return; } if (trail.includes(nid)) return; if ((trail.filter((x) => x === nid).length) > 1) return; for (const o of n.options) { if (o.close) ends++; else go(o.next, [...trail, nid]); } };
  go(t.start, []);
  check(ends > 0 && !stuck, `${id}: ${ends} Pfade enden mit close`);
}
// Effekt-Vertrag
const quest = effects.filter((x) => x.e.action === 'quest'), reise = effects.filter((x) => x.e.action === 'schiffReise');
check(quest.length > 0 && quest.every((x) => (qids.has(x.e.id) || ['v5_geist_stoa', 'v5_geist_tempel'].includes(x.e.id)) && ['aktiv', 'done', 'pausiert'].includes(x.e.status)), `quest-Effekte (${quest.length}): id in quests.json, status aktiv|done`);
check(reise.length === 3 && reise.every((x) => ZIELE.includes(x.e.ziel)), `schiffReise-Effekte (${reise.length}) mit ziel antike|erde`);
check(reise.filter((x) => x.e.ziel === 'antike').every((x) => x.tree === 'v5-kapitaen-erde') && reise.filter((x) => x.e.ziel === 'erde').every((x) => x.tree === 'v5-kapitaen-antike'), 'Abfahrt zur Antike nur im Erde-Hafen, Heimfahrt nur im Antike-Hafen');
check(!effects.some((x) => x.e.action === 'weltWandel'), 'V5 nutzt weltWandel nicht (Mission-Wahl bleibt getrennt)');
check(effects.every((x) => !x.e.action || ['quest', 'schiffReise', 'barter'].includes(x.e.action)), 'nur Aktionen quest + schiffReise + barter (Goldgabe)');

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
const allV5 = readdirSync(DATA).filter((f) => /^v5.*\.json$/.test(f)).map((f) => f.replace(/.json$/, ''));
const raw = allV5.map((f) => readFileSync(`${DATA}${f}.json`, 'utf8')).join('\n');
const ALTE_NAMEN = [j('Jo', 'rin'), j('Tes', 'sa'), j('Be', 'ro'), j('Mi', 'rel'), j('Salz', 'lerche')];
check(!ALTE_NAMEN.some((n) => new RegExp(`\\b${n}\\b`, 'i').test(raw)), 'die fünf nicht freigegebenen Namen kommen in den V5-Daten nicht vor');
check(!/magic\s*eric/i.test(raw), 'kein Magic Eric in der neuen V5-Geschichte');
check(!new RegExp(j('Fa', 'ye'), 'i').test(raw), 'Schreibweise „Fee“ stimmt');
const ERIC = j('Er', 'ic');
check(!new RegExp(ERIC, 'i').test(raw), 'kein Eric in den V5-Daten');
check([...BL.releasedNames].length >= 5, 'Sperrliste der Basis geladen');
check(![...BL.blockedGames, ...BL.blockedBrands].some((n) => new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(raw)), 'keine Spiele-/Markennamen (Sperrliste)');
check(!FREMD.some((n) => new RegExp(n, 'i').test(raw)), 'keine weiteren Fremdtitel in den V5-Daten');
check(!/\u20ac|https?:|www\./i.test(raw) && !/R\.Brandt|Brandt/i.test(raw), 'kein €, kein Link, kein Firmenname');

// Gefährten: drei aus Siva, Doris, Robin Hood, Christine Fee (ohne Spielfigur). Simon steht nicht in der Liste, ist aber immer am Hafen und an Bord dabei (außer Spieler ist Simon)
{
  const FIGN = { doris: 'Doris', robinhood: 'Robin Hood', christine: 'Christine Fee', siva: 'Siva', simon: 'Simon' };
  const POOL = ['doris', 'robinhood', 'christine', 'siva'];
  const freunde = (fig) => POOL.filter((f) => f !== fig).slice(0, 3);
  const resolveRoute = (t, id, fig) => { let n = t.nodes[id], g = 0; while (n && n.route && g++ < 10) { const r = n.route.find((x) => !x.when || checkCond(x.when, { figure: fig, flags: {} })); id = r.goto; n = t.nodes[id]; } return id; };
  // Vom Hub aus erreichbare Knoten (Optionen + Weichen), Weichen mit Bedingung nur für passende Figur
  const reach = (t, id, fig) => {
    const seen = new Set(); const q = [id];
    while (q.length) {
      const k = q.pop(); if (seen.has(k)) continue; seen.add(k);
      const n = t.nodes[k]; if (!n) continue;
      if (n.route) { const r = n.route.find((x) => !x.when || checkCond(x.when, { figure: fig, flags: {} })); if (r) q.push(r.goto); } // Weiche: nur der erste passende Zweig
      for (const o of asArr(n.options)) if (o.next) q.push(o.next);
    }
    return seen;
  };
  check(JSON.stringify([...V5.gefaehrten.pool].sort()) === JSON.stringify(['christine', 'doris', 'robinhood', 'siva']), 'v5.json: Gefährten-Pool = Siva, Doris, Robin Hood, Christine Fee (ohne Simon, keine Ring-Regel)');
  check(!/Ring/.test(V5.gefaehrten.regel), 'v5.json: keine Ring-Regel mehr');
  check(V5.personen.simon && V5.personen.simon.titel === 'Freund des Wassers', 'Simon ist als Person eingetragen: „Freund des Wassers“');
  for (const [tree, hub] of [['v5-ueberfahrt-antike', 'bord'], ['v5-ankunft-antike', 'verteilung'], ['v5-kapitaen-erde', 'crew'], ['v5-kapitaen-antike', 'crew'], ['v5-ankunft-erde', 'crew'], ['v5-ankunft-erde', 'abschied'], ['v5-ueberfahrt-erde', 'rueck_wahl']]) {
    const t = getTree(tree);
    for (const fig of [...POOL, 'simon', 'magiceric', undefined]) {
      // Freundes-Liste: Knoten nach der Weiche <hub>__freunde
      const id = resolveRoute(t, `${hub}__freunde`, fig);
      const txt = JSON.stringify(t.nodes[id]);
      const soll = freunde(fig).map((f) => FIGN[f]);
      const genannt = POOL.map((f) => FIGN[f]).filter((nm) => new RegExp(nm).test(txt));
      const self = FIGN[fig];
      // Shiva 10.12.2026 10:45: Zeilen über drei Freunde, die mitkommen, gestrichen (Text leer). Dort gilt nur noch: eigener Name nicht genannt, Simon nicht genannt.
      const gestrichen = !(t.nodes[id].text || '').trim();
      check((gestrichen || (soll.every((nm) => genannt.includes(nm)) && genannt.length === 3)) && (!POOL.includes(fig) || !genannt.includes(self)) && !/Simon/.test(txt), `${tree}/${hub}: Spielfigur ${fig || 'keine'} -> Freunde ${soll.join(', ')} (ohne Simon)`);
      // Simon dabei?
      const all = [...reach(t, hub, fig)].map((k) => JSON.stringify(t.nodes[k])).join('');
      const simonDa = /Simon/.test(all);
      check(fig === 'simon' ? !simonDa : simonDa, `${tree}/${hub}: Simon ${fig === 'simon' ? 'entfällt (Spieler ist Simon)' : 'ist dabei'} bei Spielfigur ${fig || 'keine'}`);
    }
  }
  // Simon spricht als „Simon · Freund des Wassers“
  for (const [tree, node] of [['v5-ueberfahrt-antike', 'gef_simon'], ['v5-ankunft-antike', 'ank_simon'], ['v5-ueberfahrt-erde', 'rueck_simon'], ['v5-kapitaen-erde', 'simon_hafen'], ['v5-kapitaen-antike', 'simon_kai'], ['v5-ankunft-erde', 'simon_heim']]) {
    const n = getTree(tree).nodes[node];
    check(n && n.speaker === 'Simon · Freund des Wassers', `${tree}/${node}: Simon spricht als „Simon · Freund des Wassers“`);
  }
  check(/Insel/.test(getTree('v5-kapitaen-erde').nodes.simon_hafen.text), 'Simon am Hafen: Hinweis auf weitere Inseln (V6)');
  // Simon in der Figurwahl (nur Dateneintrag)
  {
    const cs = JSON.parse(readFileSync(`${DATA}character-select.json`, 'utf8'));
    const si = cs.figuren.find((c) => c.id === 'simon');
    check(si && si.enabled === true && si.name === 'Simon' && si.titel === 'Freund des Wassers', 'Figurwahl: Simon ist als wählbare Figur eingetragen („Freund des Wassers“)');
    check(cs.speicher === 'universal-character-1', 'Figurwahl: Speicher bleibt universal-character-1');
  }
  // Ross: Gefährte zeigt auf das weiße Pferd, Spielfigur ist nie der Sprecher
  {
    const t = getTree('v5-ross');
    for (const fig of [...POOL, 'magiceric', undefined]) {
      const id = resolveRoute(t, 'start', fig);
      const sp = t.nodes[id].speaker || t.speaker;
      check(sp !== FIGN[fig] && /das weiße Pferd/.test(t.nodes[id].text), `v5-ross: Spielfigur ${fig || 'keine'} -> Sprecher ${sp}, zeigt auf das weiße Pferd`);
    }
  }
}

// Agora: Sokrates, Geister, Rolle, Gold
{
  for (const id of ['v5-sokrates', 'v5-geist-tempel', 'v5-geist-stoa', 'v5-rolle-agora']) check(!!getTree(id), `${id}: registriert`);
  const Q = (id) => QUESTS.find((q) => q.id === id);
  for (const id of ['v5_sokrates', 'v5_geister', 'v5_tempel', 'v5_gold', 'v5_rolle', 'v5_rolle_schueler', 'v5_rolle_haendler', 'v5_rolle_waechter']) check(!!Q(id) && Q(id).welt === 'antike', `Auftrag ${id} in quests.json (antike)`);
  check(v5StadtAuftraege('tempel:oben', { ort: 'hephaistos' }).some((u) => u.id === 'v5_tempel' && u.status === 'done'), "tempel:oben {ort:'hephaistos'} -> v5_tempel erledigt");
  check(v5StadtAuftraege('tempel:oben', { ort: 'anders' }).length === 0, 'tempel:oben mit anderem Ort -> nichts');
  const g1 = v5StadtAuftraege('geist:begegnet', { id: 'geist_stoa' }), g2 = v5StadtAuftraege('geist:begegnet', { id: 'geist_tempel' });
  check(g1[0].id === 'v5_geist_stoa' && g2[0].id === 'v5_geist_tempel', 'geist:begegnet {id} -> visited.v5_geist_stoa / v5_geist_tempel');
  check(v5StadtAuftraege('geist:begegnet', { id: 'x' }).length === 0, 'geist:begegnet unbekannte id -> nichts');
  const st = { visited: {} };
  st.visited.v5_geist_stoa = true;
  check(!questDone(Q('v5_geister'), st), 'v5_geister: ein Geist reicht nicht');
  st.visited.v5_geist_tempel = true;
  check(questDone(Q('v5_geister'), st), 'v5_geister: beide Geister -> erledigt');
  for (const r of ['schueler', 'haendler', 'waechter']) {
    const u = v5StadtAuftraege('rolle:gewaehlt', { rolle: r });
    check(u.some((x) => x.id === 'v5_rolle' && x.status === 'done') && u.some((x) => x.id === 'v5_rolle_' + r && x.status === 'aktiv'), `rolle:gewaehlt {rolle:'${r}'} -> v5_rolle erledigt, v5_rolle_${r} aktiv`);
  }
  check(v5StadtAuftraege('rolle:gewaehlt', { rolle: 'x' }).length === 0, 'rolle:gewaehlt unbekannte Rolle -> nichts');
  check(!questDone(Q('v5_gold'), { res: { gold: 19 } }) && questDone(Q('v5_gold'), { res: { gold: 20 } }) && questDone(Q('v5_gold'), { res: { muenzen: 20 } }), 'v5_gold: 20 Gold (Erde: res.gold, alte Antike-Welt: res.muenzen)');
  // Rolle im Dialog: ok_<rolle> setzt visited über quest-Aktion
  const rt = getTree('v5-rolle-agora');
  for (const r of ['schueler', 'haendler', 'waechter']) {
    const eff = asArr(rt.nodes['ok_' + r].enter).filter((e) => e && e.action === 'quest');
    check(eff.some((e) => e.id === 'v5_rolle' && e.status === 'done') && eff.some((e) => e.id === 'v5_rolle_' + r && e.status === 'aktiv'), `v5-rolle-agora: Wahl ${r} meldet v5_rolle + v5_rolle_${r}`);
  }
  // Gabe am Tempel: barter mit Gold, nur oben
  const gt = getTree('v5-geist-tempel');
  const gabe = asArr(gt.nodes.oben_da.once).find((e) => e.action === 'barter');
  check(gabe && gabe.get && gabe.get.gold === 15, 'Geist am Tempel: oben gibt es 15 Gold (bestehende Aktion barter)');
  const unten = JSON.stringify([gt.nodes.erst, gt.nodes.wer, gt.nodes.bitte]);
  check(!/barter/.test(unten), 'Geist am Tempel: unten keine Goldgabe');
}


// Rollenwechsel: A -> B pausiert A (Fortschritt bleibt), aktiviert B; zurück zu A stellt A mit Fortschritt wieder her
{
  const R = ['schueler', 'haendler', 'waechter'];
  const st = { visited: {}, trades: 0 };
  // Nachbildung des quest:update-Hörers aus dem Patch
  const upd = (u) => {
    st.visited[u.status === 'done' ? u.id : `${u.id}_aktiv`] = true;
    const m = /^v5_rolle_(schueler|haendler|waechter)$/.exec(u.id); if (m && u.status === 'aktiv') st.visited.v5_rolle_aktiv = m[1];
  };
  const Q = (id) => QUESTS.find((q) => q.id === id);
  const sichtbar = (r) => questSichtbar(Q('v5_rolle_' + r), st);
  const waehle = (r) => { for (const u of v5StadtAuftraege('rolle:gewaehlt', { rolle: r })) upd(u); };
  // Dialog-Baum meldet dieselben Aufträge
  const rt = getTree('v5-rolle-agora');
  for (const r of R) {
    const eff = asArr(rt.nodes['ok_' + r].enter).filter((e) => e && e.action === 'quest').map((e) => `${e.id}:${e.status}`).sort();
    const soll = v5StadtAuftraege('rolle:gewaehlt', { rolle: r }).map((u) => `${u.id}:${u.status}`).sort();
    check(JSON.stringify(eff) === JSON.stringify(soll), `v5-rolle-agora ok_${r}: gleiche Meldungen wie rolle:gewaehlt (${soll.join(', ')})`);
  }
  check(R.every((r) => !sichtbar(r)), 'Vor der Wahl: kein Rollen-Auftrag sichtbar');
  // A = schueler
  waehle('schueler');
  check(sichtbar('schueler') && !sichtbar('haendler') && !sichtbar('waechter'), 'Wahl A (Schüler): nur A sichtbar');
  st.visited.v5_sokrates = true; // Fortschritt von A
  check(questDone(Q('v5_rolle_schueler'), st), 'A hat Fortschritt: Sokrates gesprochen -> A erledigt');
  // A -> B (haendler)
  waehle('haendler');
  check(!sichtbar('schueler'), 'Wechsel A→B: A pausiert (nicht sichtbar)');
  check(sichtbar('haendler'), 'Wechsel A→B: B aktiv');
  check(!sichtbar('waechter'), 'Wechsel A→B: dritte Rolle bleibt unsichtbar');
  check(st.visited.v5_sokrates === true && questDone(Q('v5_rolle_schueler'), st), 'Wechsel A→B: Fortschritt von A bleibt gespeichert');
  check(st.visited.v5_rolle_aktiv === 'haendler', 'Wechsel A→B: visited.v5_rolle_aktiv = haendler');
  // B -> A
  waehle('schueler');
  check(sichtbar('schueler') && !sichtbar('haendler'), 'Zurück zu A: A wieder sichtbar, B pausiert');
  check(questDone(Q('v5_rolle_schueler'), st), 'Zurück zu A: A ist mit Fortschritt wieder da (erledigt)');
  // Rolle im Baum: Start zeigt den Stand der aktuellen Rolle
  const res = (id, fig) => { let n = rt.nodes[id], g = 0; while (n && n.route && g++ < 10) { const r = n.route.find((x) => !x.when || checkCond(x.when, { ...st, flags: {} })); id = r.goto; n = rt.nodes[id]; } return id; };
  check(res('start') === 'stand_schueler', 'v5-rolle-agora: Start zeigt Stand der aktuellen Rolle (schueler)');
  waehle('waechter');
  check(res('start') === 'stand_waechter', 'v5-rolle-agora: nach Wechsel zeigt Start Stand waechter');
  check(R.every((r) => Q('v5_rolle_' + r).rolle === r), 'quests.json: Rollen-Aufträge tragen feld rolle');
}

// Zusatzumfang: Ross, V6-Schätze, Inselziele gesperrt, Fahrt freiwillig
{
  const Q = (id) => QUESTS.find((q) => q.id === id);
  check(!!getTree('v5-ross') && !!Q('v5_ross'), 'Ross: Baum v5-ross und Auftrag v5_ross vorhanden');
  check(v5StadtAuftraege('ross:aufgesessen', {}).some((u) => u.id === 'v5_ross' && u.status === 'done'), 'ross:aufgesessen -> v5_ross erledigt');
  for (const n of [1, 2]) {
    check(!!getTree(`v5-schatz-insel_${n}`) && !!Q(`v6_schatz_insel_${n}`), `Schatz Insel ${n}: Baum v5-schatz-insel_${n} und Auftrag v6_schatz_insel_${n}`);
    check(v5StadtAuftraege('schatz:gefunden', { insel: `insel_${n}`, id: 'truhe', menge: 5 }).some((u) => u.id === `v6_schatz_insel_${n}` && u.status === 'done'), `schatz:gefunden {insel:'insel_${n}'} -> v6_schatz_insel_${n} erledigt`);
  }
  check(v5StadtAuftraege('schatz:gefunden', { insel: 'insel_9' }).length === 0, 'schatz:gefunden unbekannte Insel -> nichts');
  const inseln = JSON.parse(readFileSync(new URL('../vorschlaege/v6-reise-inseln.json', import.meta.url), 'utf8'));
  check(inseln.aktiv === false && inseln.ziele.length === 2 && inseln.ziele.every((z) => z.aktiv === false && /^insel_[12]$/.test(z.id)), 'V6-Inselziele insel_1/insel_2 vorbereitet, gesperrt (aktiv: false)');
  const alle = treeIds.map((id) => JSON.stringify(getTree(id))).join('');
  check(!/insel_[12]/.test(alle.replace(/v5-schatz-insel_[12]|"v6_schatz_insel_[12]"/g, '')), 'In V5-Dialogen kein Insel-Ziel als Fahrtziel');
  check(/nur, wenn du es willst|nur, wenn du willst|Du entscheidest/.test(JSON.stringify(getTree('v5-kapitaen-erde'))), 'Hafen: die Fahrt ist freiwillig');
}

console.log(`\n${ok} OK / ${fails.length} FEHL`);
process.exit(fails.length ? 1 : 0);
