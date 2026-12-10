// Antike-Plus · Tiere bleiben an Land – reine Logikprüfung ohne Browser (Node).
// Simuliert die Wildtier-Herden der Erde (src/tech/animals.js) und das Jagdtier (spawnTier, src/world/jagd-haendler.js)
// auf dem echten Gelände: Erde-Karte → Wandel (Meer) → zurück zur Erde. Aufruf: node tests/antikeplus/tiere-land.test.mjs
import * as THREE from 'three';
import { pathToFileURL } from 'url';
import http from 'http'; import fs from 'fs';
import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
// kleiner lokaler Server nur für das Hirsch-Modell (GLTFLoader braucht http)
const srv = http.createServer((q, r) => { fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const HIRSCH = `http://127.0.0.1:${srv.address().port}/assets/hirsch.glb`;
globalThis.ProgressEvent ||= class ProgressEvent extends Event { constructor(t, o = {}) { super(t); Object.assign(this, o); } };
const { createTerrain } = await import(url('src/tech/terrain.js'));
const { AnimalSystem, KINDS } = await import(url('src/tech/animals.js'));
const W = await import(url('src/world/antike-wandel.js'));
const { spawnTier } = await import(url('src/world/jagd-haendler.js'));

let bad = 0; const say = (ok, m) => { console.log((ok ? 'OK    ' : 'FEHL  ') + m); if (!ok) bad++; };
let seed = 12345; Math.random = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function bus() { const m = new Map(); return { on(e, f) { (m.get(e) || m.set(e, []).get(e)).push(f); }, off(e, f) { const l = m.get(e); if (l) l.splice(l.indexOf(f), 1); }, emit(e, d) { for (const f of (m.get(e) || []).slice()) f(d); } }; }
const T = createTerrain({ lite: false });
const updaters = [];
const kit = { THREE, Q: { lite: false }, scene: new THREE.Scene(), terrain: T, events: bus(), player: { position: new THREE.Vector3(-200, 0, -200) },
  bow: { addTarget() {} }, interact: { register() {} }, toast() {}, onUpdate(f) { updaters.push(f); } };
const tick = (dt) => { for (const f of updaters.slice()) f(dt, 1); };

// Wildtiere ohne Modell laden (nur Bewegung wird geprüft)
const sys = Object.create(AnimalSystem.prototype); sys.kit = kit; sys.list = []; sys.o = {}; sys.ready = true; sys.counts = { reh: 10, hase: 12, kraehe: 6 };
for (const [kind, n] of Object.entries(sys.counts)) for (let i = 0; i < n; i++) {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const p = sys.spot(kind);
  const a = { id: kind + i, kind, K: KINDS[kind], g, root, mixer: { update() {} }, acts: {}, cur: null, alive: true, looted: false, state: 'idle', t: Math.random() * 4, home: { ...p }, target: null, fly: 0, flyT: 0, phase: 0 };
  g.position.set(p.x, T.getHeightAt(p.x, p.z), p.z); sys.list.push(a);
}

// Wasserpunkte nach dem Wandel (Gelände unter MEER_Y + Rand) und See-Punkte auf der Erde
const wandelWasser = [], seeWasser = [];
kit.wasser = { ueberall: true, y: W.MEER_Y };
for (let x = -220; x <= 220; x += 4) for (let z = -220; z <= 220; z += 4) if (!W.istLand(kit, x, z)) wandelWasser.push([x, z]);
kit.wasser = { ueberall: false, see: { ...W.ERDE_SEE, y: Math.min(T.getHeightAt(45, 40) + 0.6, 1.2) } };
for (let x = 19; x <= 71; x += 2) for (let z = 14; z <= 66; z += 2) if (!W.istLand(kit, x, z)) seeWasser.push([x, z]);
say(wandelWasser.length > 100 && seeWasser.length > 20, `Wasserpunkte gefunden: nach Wandel ${wandelWasser.length}, See auf der Erde ${seeWasser.length}`);

// Jagdtier: an einem Wasserpunkt nach dem Wandel erscheinen lassen → muss an Land erscheinen
const jagdTiere = [];
async function jagdAn(x, z) { const t = await spawnTier(kit, { x, z }, { file: HIRSCH }); jagdTiere.push(t); return t; }

// Gnade: direkt nach einem Wechsel (Erde ↔ Meer) dürfen Tiere, deren Platz jetzt Wasser ist, kurz zurücklaufen (Rückweg mit 3,2 m/s).
function pruefe(label, sekunden, gnade = 0, dt = 1 / 30) {
  let imWasser = 0, schlimmste = null, spawnLand = 0, gnadeWasser = 0;
  const schritte = Math.round(sekunden / dt), gSchritte = Math.round(gnade / dt);
  for (let s = 0; s < schritte; s++) {
    // Spieler ab und zu in die Nähe der Tiere setzen (löst Flucht aus)
    if (s % 300 === 0) { const a = sys.list[(s / 300) % sys.list.length]; kit.player.position.set(a.g.position.x + 3, 0, a.g.position.z); }
    sys.update(dt); tick(dt);
    const zaehle = (id, x, z) => { if (s < gSchritte) { gnadeWasser++; return; } imWasser++; schlimmste = schlimmste || [id, +x.toFixed(1), +z.toFixed(1)]; };
    for (const a of sys.list) if (!W.istLand(kit, a.g.position.x, a.g.position.z)) zaehle(a.id, a.g.position.x, a.g.position.z);
    for (const t of jagdTiere) if (t.imWasser()) zaehle(t.id, t.group.position.x, t.group.position.z);
  }
  for (const a of sys.list) if (!W.istLand(kit, a.home.x, a.home.z)) spawnLand++;
  say(imWasser === 0, `${label}: ${sekunden} s simuliert (Gnade ${gnade} s), Tier-Bilder im Wasser danach: ${imWasser}${schlimmste ? ' z. B. ' + JSON.stringify(schlimmste) : ''}, in der Gnadenzeit: ${gnadeWasser}; Heimatplätze im Wasser: ${spawnLand}`);
}

// 1) Erde-Karte
say(sys.list.every((a) => W.istLand(kit, a.g.position.x, a.g.position.z)), 'Erde: alle Wildtiere erscheinen an Land');
const j1 = await jagdAn(seeWasser[0][0], seeWasser[0][1]);
say(!j1.imWasser(), `Erde: Jagdtier im See gewünscht (${seeWasser[0]}) → erscheint an Land (${j1.group.position.x.toFixed(1)}, ${j1.group.position.z.toFixed(1)})`);
pruefe('Erde-Karte', 60);

// 2) Wandel: einige Wildtiere absichtlich ins spätere Meer setzen (stehen vorher auf trockener Wiese)
kit.events.emit('welt:wandel'); // (ohne Wandel-Modul im Test: Wasserzustand von Hand setzen)
kit.wasser = { ueberall: true, y: W.MEER_Y };
let gesetzt = 0;
for (const [x, z] of wandelWasser) { if (gesetzt >= 8) break; const a = sys.list[gesetzt]; if (a.K.bird) continue; a.g.position.set(x, T.getHeightAt(x, z), z); a.home = { x, z }; gesetzt++; }
const j2 = await jagdAn(wandelWasser[Math.floor(wandelWasser.length / 2)][0], wandelWasser[Math.floor(wandelWasser.length / 2)][1]);
say(!j2.imWasser(), `Nach Wandel: Jagdtier im Meer gewünscht → erscheint an Land (${j2.group.position.x.toFixed(1)}, ${j2.group.position.z.toFixed(1)})`);
// Rückweg aus dem Wasser: nach kurzer Zeit müssen die hineingesetzten Tiere draußen sein
let zurueck = 0; for (let s = 0; s < 30 * 20; s++) { sys.update(1 / 30); tick(1 / 30); }
for (let i = 0; i < gesetzt; i++) if (W.istLand(kit, sys.list[i].g.position.x, sys.list[i].g.position.z)) zurueck++;
say(zurueck === gesetzt, `Nach Wandel: ${zurueck}/${gesetzt} ins Meer gesetzte Wildtiere sind nach 20 s zurück an Land`);
const j3 = jagdTiere[0]; j3.group.position.set(wandelWasser[10][0], 0, wandelWasser[10][1]);
for (let s = 0; s < 30 * 20; s++) tick(1 / 30);
say(!j3.imWasser(), `Nach Wandel: Jagdtier ins Meer gesetzt → nach 20 s an Land (${j3.group.position.x.toFixed(1)}, ${j3.group.position.z.toFixed(1)})`);
pruefe('Nach Wandel (Meer)', 90, 20);

// 3) zurück zur Erde
kit.wasser = { ueberall: false, see: { ...W.ERDE_SEE, y: Math.min(T.getHeightAt(45, 40) + 0.6, 1.2) } };
pruefe('Zurück auf der Erde-Karte', 60, 5);

console.log(bad ? `\n${bad} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden'); srv.close(); process.exit(bad ? 1 : 0);
