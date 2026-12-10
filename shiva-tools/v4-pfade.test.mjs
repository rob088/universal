// V4-Pfade ohne Browser: jeder Weg durch die festen Antike-/V4-Bäume endet sauber; Wahl löst die richtigen Aktionen aus.
import { checkCond } from '../src/dialog/dialog.js';
import { getTree, V4, selectableCharacters, QUESTS } from '../src/dialogues/index.js';
let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };
const resolve = (t, id, s, flags) => { let n = t.nodes[id], g = 0; while (n && n.route && g++ < 10) { const r = n.route.find((x) => !x.when || (typeof x.when === 'string' ? flags.has(x.when) : checkCond(x.when, { ...s, flags: Object.fromEntries([...flags].map((f) => [f, true])) }))); id = r.goto; n = t.nodes[id]; } return id; };
function walk(treeId, s) {
  const t = getTree(treeId); const ends = []; let paths = 0;
  const go = (id, flags, depth, trail) => {
    id = resolve(t, id, s, flags); const n = t.nodes[id];
    if (!n) { fails.push(`${treeId}: Knoten ${id} fehlt`); return; }
    if (depth > 12 || trail.filter((x) => x === id).length > 1) return; // Schleifen nicht doppelt
    for (const o of n.options) {
      const f2 = new Set(flags); for (const e of o.effects || []) if (e.flag) f2.add(e.flag);
      if (o.close) { paths++; ends.push({ id, text: o.text, effects: o.effects || [] }); continue; }
      go(o.next, f2, depth + 1, [...trail, id]);
    }
  };
  go(t.start || 'start', new Set(), 0, []);
  return { ends, paths, t };
}
for (const id of ['haendler-forum-antike', 'bewohner-gelehrte-antike', 'bewohner-waechter-antike', 'v4-mission-erde']) {
  const t = getTree(id);
  const bad = Object.entries(t.nodes).filter(([, n]) => !n.route && (n.options.length < 2 || n.options.length > 3 || n.options.some((o) => o.when || (!o.next && !o.close))));
  check(!bad.length, `${id}: alle Knoten 2–3 feste Antworten ${bad.map(([k]) => k).join(',')}`);
  const w = walk(id, { trades: 0, total: { fell: 0, oliven: 0, marmor: 0 }, done: {} });
  check(w.paths > 0, `${id}: ${w.paths} Pfade enden sauber`);
}
const fresh = walk('v4-mission-erde', { trades: 0, total: { fell: 0 } });
check(!fresh.ends.some((e) => e.effects.some((x) => x.action === 'weltWandel')), 'V4: vor der Mission keine Wahl erreichbar');
const done = walk('v4-mission-erde', { trades: 1, total: { fell: 1 } });
const antike = done.ends.filter((e) => e.effects.some((x) => x.action === 'weltWandel'));
const erde = done.ends.filter((e) => e.effects.some((x) => x.revealMapMarker === 'eric_hut') && e.effects.some((x) => x.action === 'quest' && x.id === 'v4_orden'));
check(antike.length > 0, 'V4: Pfad „Antike“ löst weltWandel aus (Hook → welt:wandel)');
check(erde.length > 0, 'V4: Pfad „Erde bleiben“ setzt Orden-Marker + quest v4_orden aktiv');
check(V4.start.gold === 300 && V4.start.holz === 500, 'V4: Start 300 Gold, 500 Holz (Platzhalter)');
check(V4.mission.every((q) => QUESTS.some((x) => x.id === q)), 'V4: Missions-Aufträge in quests.json');
check(selectableCharacters().map((c) => c.id).join(',') === 'doris,robinhood,simon,christine,magiceric,maya', 'Figurwahl: Doris, Robin Hood, Simon, Christine Fee, Magic Eric, Maya');
check(!/holy|shiva/i.test(JSON.stringify(selectableCharacters())), 'Figurwahl ohne „Holy C.“/„Shiva“');
console.log(`ERGEBNIS ${ok} OK / ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
