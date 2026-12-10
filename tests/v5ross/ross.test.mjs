// V5 · Weißes Ross auf der Erde – Prüfung ohne Browser (Node). Aufruf: node tests/v5ross/ross.test.mjs
import * as THREE from 'three';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const { buildRoss, createRoss, pickRossSpot, ROSS_EVENTS, ROSS_LABEL, RIDE_SPEED } = await import(url('src/v4/ross.js'));
const { createTerrain } = await import(url('src/tech/terrain.js'));
const { istLand } = await import(url('src/world/antike-wandel.js'));

let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };
function bus() { const m = new Map(); return { on(e, f) { (m.get(e) || m.set(e, []).get(e)).push(f); }, emit(e, d) { for (const f of (m.get(e) || []).slice()) f(d); } }; }

// 1) Modell: ein Netz, weißes Fell
{ const r = buildRoss(); let meshes = 0; r.group.traverse((o) => { if (o.isMesh) meshes++; });
  check(meshes === 1, 'Ross besteht aus einem verschmolzenen Netz (Netze: ' + meshes + ')');
  const col = r.mesh.geometry.attributes.color; let white = 0; for (let i = 0; i < col.count; i++) if (col.getX(i) > 0.85 && col.getY(i) > 0.85 && col.getZ(i) > 0.8) white++;
  check(white / col.count > 0.6, `Fell überwiegend weiß (${Math.round(100 * white / col.count)} % der Ecken)`); }

// 2) Ereignisse und Hinweistexte
check(ROSS_EVENTS.auf === 'ross:aufgesessen' && ROSS_EVENTS.ab === 'ross:abgesessen', 'Ereignisse ross:aufgesessen / ross:abgesessen');
check('E ' + ROSS_LABEL.auf === 'E – Aufsitzen' && 'E ' + ROSS_LABEL.ab === 'E – Absteigen', 'Hinweis: „E – Aufsitzen“ / „E – Absteigen“');

// 3) Platz nahe dem Start, auf Land (echtes Erde-Gelände)
const T = createTerrain({ lite: false });
const land = (x, z) => istLand({ terrain: T }, x, z);
const V = T.zones.village, start = { x: V.x, z: V.z + 8 }, yaw = Math.PI;
{ const s = pickRossSpot(start, yaw, land, []);
  const d = s && Math.hypot(s.x - start.x, s.z - start.z);
  check(!!s && d >= 4 && d <= 10 && land(s.x, s.z), `Platz nahe dem Start, auf Land: (${s && s.x.toFixed(1)}, ${s && s.z.toFixed(1)}), Abstand ${d && d.toFixed(1)} m`);
  const blocked = pickRossSpot(start, yaw, land, [{ x: start.x, z: start.z - 6, r: 2 }]);
  check(blocked && Math.hypot(blocked.x - start.x, blocked.z - (start.z - 6)) > 3, 'Hindernis am ersten Platz: Ross weicht auf einen anderen Platz aus');
  check(pickRossSpot(start, yaw, () => false, []) === null, 'Kein Land in der Nähe: kein Ross'); }

// 4) Aufsitzen/Absteigen, Tempo, Wasser, Ereignisse
function fakeKit() {
  const updaters = []; const items = new Map();
  const player = new THREE.Group(); player.position.set(start.x, T.getHeightAt(start.x, start.z), start.z); player.rotation.y = yaw;
  const ctl = { walk: 4.6, run: 8.5, colliders: [], blocked: [], heading: yaw, stop() {}, teleport(x, z) { player.position.set(x, T.getHeightAt(x, z), z); } };
  return { kit: { terrain: T, controller: ctl, player, scene: new THREE.Scene(), events: bus(), Q: { lite: false }, onUpdate: (f) => updaters.push(f),
    interact: { register(it) { items.set(it.id, it); return { id: it.id, item: it }; } } }, updaters, items, player, ctl };
}
{ const f = fakeKit(); const seen = [];
  f.kit.events.on('ross:aufgesessen', () => seen.push('auf')); f.kit.events.on('ross:abgesessen', () => seen.push('ab'));
  const r = createRoss(f.kit, { hero: { group: new THREE.Group() }, isLand: land });
  check(!!r && f.kit.scene.children.includes(r.ross.group), 'Ross steht auf der Erde-Karte');
  check(!land(45, 40), 'Testpunkt (45, 40) liegt im See');
  const it = f.items.get('v5-ross');
  check(it.label() === '– Aufsitzen', 'Vor dem Aufsitzen: Hinweis „E – Aufsitzen“');
  it.onInteract();
  check(r.riding && seen.join() === 'auf' && f.kit.v5RossRiding === true, 'E am Ross: aufgesessen, ross:aufgesessen gesendet');
  check(f.ctl.walk === RIDE_SPEED.walk && f.ctl.run === RIDE_SPEED.run && f.ctl.walk > 4.6, `Beritten schneller: Gehen ${f.ctl.walk}, Laufen ${f.ctl.run}`);
  check(it.label() === '– Absteigen', 'Beritten: Hinweis „E – Absteigen“');
  const safe = { x: f.player.position.x, z: f.player.position.z };
  f.player.position.set(45, 0, 40); for (const u of f.updaters) u(0.016);
  check(land(f.player.position.x, f.player.position.z) && Math.hypot(f.player.position.x - safe.x, f.player.position.z - safe.z) < 0.01, 'Ross geht nicht ins Wasser: zurück auf den letzten Landpunkt');
  it.onInteract();
  check(!r.riding && seen.join() === 'auf,ab' && f.kit.v5RossRiding === false, 'E beritten: abgesessen, ross:abgesessen gesendet');
  check(f.ctl.walk === 4.6 && f.ctl.run === 8.5, 'Nach dem Absteigen: normales Tempo');
  check(f.kit.scene.children.includes(r.ross.group) && land(r.ross.group.position.x, r.ross.group.position.z), 'Nach dem Absteigen steht das Ross an Land');
  it.onInteract(); it.onInteract();
  check(seen.join() === 'auf,ab,auf,ab', 'Zweimal auf- und absteigen: je ein Ereignis'); }

// 5) Begleiter-Pferd (R) und Ross nicht gleichzeitig
{ const f = fakeKit(); const r = createRoss(f.kit, { isLand: land, otherRiding: () => true });
  const it = f.items.get('v5-ross');
  check(!it.enabled() && !r.mount(), 'Auf dem Begleiter-Pferd: Ross nicht besteigbar'); }

console.log(`\n${ok} OK, ${fails.length} FEHL`);
process.exit(fails.length ? 1 : 0);
