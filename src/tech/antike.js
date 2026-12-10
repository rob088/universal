// Spielinhalt Antike (V3.1): antike Stadt (Stadtmodul von Toolbot), Olivenhain, Marmorbruch, Küste, Marktstand am Forum,
// zwei Aufträge, zwei Schrein-Andockpunkte im Rundtempel und ein Raumschiff-Startpunkt am Landeplatz für den Rückflug.
// Eigener Spielstand (localStorage 'universal-v31-antike-save-1'); der Spielstand der Erde wird hier nie gelesen oder geschrieben.
// Nur Spielressourcen (Oliven, Marmor, Münzen), kein echtes Geld.
import * as THREE from 'three';
import { buildAntikeCity, collidersToCircles } from '../js/antike-city.js';
import { GAME_CSS } from './game.js';
import { RES_ICON } from './shop.js';
import { openTraderDialog, hasTraderDialog, onShrineActivate } from './antike-hooks.js';
import { travelToEarth } from './travel.js';
import { SEA_LEVEL } from './antike-terrain.js';
import { TOUCH } from './perf.js';

export const ANTIKE_SAVE = 'universal-v31-antike-save-1';
const ICON = {
  oliven: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="9" cy="14" rx="4" ry="5.5" fill="#6d7a3a" stroke="#2d3416" stroke-width="1.5"/><ellipse cx="15.5" cy="12" rx="3.5" ry="5" fill="#4a3a5a" stroke="#221a2a" stroke-width="1.5"/><path d="M12 3c-1 3-2 4-3 5M12 3c2 1 5 1 7-1" stroke="#6d8a3a" stroke-width="1.8" fill="none"/></svg>',
  marmor: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8-4 8 4v8l-8 4-8-4z" fill="#e6e2d8" stroke="#7a766c" stroke-width="1.5"/><path d="M4 9l8 4 8-4M12 13v8M7 12l3 1.5" stroke="#9a968c" stroke-width="1.2" fill="none"/></svg>',
  muenzen: RES_ICON.gold,
};
const NAMES = { oliven: 'Oliven', marmor: 'Marmor', muenzen: 'Münzen' };
const SELL = { oliven: 2, marmor: 5 }; // Münzen je Stück (nur im Spiel)
const GOODS = [
  { id: 'korb', name: 'Olivenkorb', what: 'Eine Olive mehr pro Baum.', need: { muenzen: 8 } },
  { id: 'meissel', name: 'Bronzemeißel', what: 'Doppelt so viel Marmor pro Block.', need: { muenzen: 12 } },
];
// Aufträge im Format der Erde-Aufträge (id, text(s), ok(s))
export const ANTIKE_NEED = { oliven: 5, marmor: 3, trade: 1 };
const QUESTS = [
  { id: 'sammeln', text: (s) => `Oliven sammeln ${Math.min(ANTIKE_NEED.oliven, s.total.oliven)}/${ANTIKE_NEED.oliven} · Marmor ${Math.min(ANTIKE_NEED.marmor, s.total.marmor)}/${ANTIKE_NEED.marmor}`,
    ok: (s) => s.total.oliven >= ANTIKE_NEED.oliven && s.total.marmor >= ANTIKE_NEED.marmor },
  { id: 'markt', text: (s) => `Am Marktstand auf dem Forum handeln ${Math.min(ANTIKE_NEED.trade, s.trades)}/${ANTIKE_NEED.trade}`, ok: (s) => s.trades >= ANTIKE_NEED.trade },
];
// Schrein-Plätze aus dem Stadtmodul (pois shrine_1/shrine_2); Ersatzwerte, falls ein Stadtmodul ohne diese Plätze geladen ist
const SHRINE_FALLBACK = [{ id: 'shrine_1', x: 35.0, z: -42.3, rotationY: -0.917, radius: 1.2 }, { id: 'shrine_2', x: 35.0, z: -37.7, rotationY: -2.225, radius: 1.2 }];
const CITY_ORIGIN = { x: 0, z: 0 };

/**
 * @param {ReturnType<import('./index.js').createGameKit>} kit  Kit mit createAntikeTerrain() als Gelände
 * @param {{npc?:(kind:string)=>{group:THREE.Object3D, update?:Function, play?:Function}, travelToEarth?:Function}} o
 */
export function startAntike(kit, o = {}) {
  const { terrain, map, interact, hud, controller, player, scene, Q } = kit; const Z = terrain.zones;
  if (!document.getElementById('ug-css')) { const st = document.createElement('style'); st.id = 'ug-css'; st.textContent = GAME_CSS; document.head.appendChild(st); }
  let s = load();
  function fresh() { return { v: 1, res: { oliven: 0, marmor: 0, muenzen: 0 }, total: { oliven: 0, marmor: 0 }, trades: 0, upg: [], visited: {}, done: {} }; }
  function load() { try { const v = JSON.parse(localStorage.getItem(ANTIKE_SAVE) || 'null'); if (v && v.v === 1) return { ...fresh(), ...v }; } catch (_) { /* neu */ } return fresh(); }
  function save() { try { localStorage.setItem(ANTIKE_SAVE, JSON.stringify(s)); } catch (_) { /* privat */ } }
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const H = (x, z) => terrain.getHeightAt(x, z);
  const add = (m, x, z, y = 0, ry = 0) => { m.position.set(x, H(x, z) + y, z); m.rotation.y = ry; m.traverse((c) => { if (c.isMesh) { c.castShadow = !Q.lite; c.receiveShadow = true; } }); scene.add(m); return m; };

  // ---------- Stadt (Toolbots Modul) ----------
  let city = null, cityCols = [];
  function buildCity(lite) {
    terrain.setOverlay(null);
    if (city) { city.dispose(); controller.colliders = controller.colliders.filter((c) => !cityCols.includes(c)); }
    city = buildAntikeCity(scene, { origin: CITY_ORIGIN, heightFn: terrain.meshHeight, y: Z.city.y, lite, shadows: !lite });
    cityCols = collidersToCircles(city.colliders); controller.colliders.push(...cityCols);
    const B = city.bounds; terrain.setOverlay((x, z) => (Math.hypot(x - B.x, z - B.z) <= B.r ? city.groundAt(x, z) : null));
  }
  // Handy: immer die Lite-Stadt (ca. 6k statt 33k Dreiecke), Desktop nach Leichtmodus
  buildCity(Q.lite || TOUCH);
  kit.perf.onLite((on) => buildCity(on || TOUCH));
  const poi = (id) => city.pois.find((p) => p.id === id);

  // ---------- Landeplatz mit Raumschiff (Rückflug zur Erde) ----------
  const L = Z.landing, ship = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8, 0.3, Q.lite ? 12 : 24), lam('#d8cfb8')); pad.position.y = 0.15;
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.2, Q.lite ? 16 : 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9a75a' })); ring.position.y = 0.32;
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 6, 10), new THREE.MeshStandardMaterial({ color: '#e8ecf2', metalness: 0.5, roughness: 0.35 })); hull.position.y = 3.8;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 10), new THREE.MeshStandardMaterial({ color: '#e8ecf2', metalness: 0.5, roughness: 0.35 })); nose.position.y = 7.9;
  const win = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: '#7fc4ff', emissive: '#1a3a5a', roughness: 0.15 })); win.position.set(0, 5.4, 0.85);
  ship.add(pad, ring, hull, nose, win);
  for (let i = 0; i < 3; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.6), lam('#c9a75a')); const a = (i / 3) * Math.PI * 2; fin.position.set(Math.sin(a) * 1.4, 1.9, Math.cos(a) * 1.4); fin.rotation.y = a; ship.add(fin); }
  const SHIP = { x: L.x, z: L.z + 3 }; add(ship, SHIP.x, SHIP.z, 0);
  controller.colliders.push({ x: SHIP.x, z: SHIP.z, r: 2.0 });
  const goEarth = () => (o.travelToEarth || travelToEarth)({ lite: Q.lite });
  if (o.returnFlight) interact.register({ id: 'raumschiff', type: 'raumschiff', x: SHIP.x, z: SHIP.z, radius: 7, pickHeight: 4, label: 'Raumschiff: zur Erde fliegen', onInteract: () => { controller.stop(); goEarth(); } });

  // ---------- Marktstand am Forum ----------
  const M0 = { x: CITY_ORIGIN.x + 6.5, z: CITY_ORIGIN.z + 8.5 }, stall = new THREE.Group();
  const awn = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 2.2), lam('#b8462e')); awn.position.set(0, 2.45, -0.1); awn.rotation.x = -0.14;
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.0), lam('#8a6a44')); table.position.set(0, 0.45, 0.35);
  stall.add(awn, table);
  for (const [px, pz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 1.0], [1.6, 1.0]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), lam('#5a4128')); p.position.set(px, 1.25, pz); stall.add(p); }
  for (let i = 0; i < 4; i++) { const am = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.5, 8), lam(i % 2 ? '#b86a3a' : '#c98a4a')); am.position.set(-1.1 + i * 0.7, 1.15, 0.35); stall.add(am); }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6, 0, 6.283, 0, 1.4), lam('#55602c')); bowl.position.set(1.25, 0.95, 0.5); stall.add(bowl);
  add(stall, M0.x, M0.z, 0, 0);
  controller.colliders.push({ x: M0.x, z: M0.z, r: 1.7 });
  const npcs = [];
  const trader = o.npc ? o.npc('haendler') : { group: capsule('#8a5a30') };
  trader.group.position.set(M0.x, H(M0.x, M0.z - 1.1), M0.z - 1.1); trader.group.rotation.y = 0; scene.add(trader.group); npcs.push(trader);

  // ---------- Olivenhain (Instanzen: Stamm, Krone, Früchte) ----------
  const rnd = mulberry(77);
  const olives = [];
  const OL = Z.olives, wantOl = Q.lite ? 14 : 24;
  for (let t = 0; olives.length < wantOl && t < 3000; t++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * OL.r * 0.92, x = OL.x + Math.cos(a) * r, z = OL.z + Math.sin(a) * r;
    if (terrain.isWater(x, z) || olives.some((p) => Math.hypot(p.x - x, p.z - z) < 5.2)) continue;
    olives.push({ i: olives.length, x, z, y: terrain.meshHeight(x, z), s: 0.85 + rnd() * 0.4, rot: rnd() * 6.283, ripe: true, harvestable: true });
  }
  // ein paar Bäume an der Straße zum Landeplatz (nur Kulisse)
  for (let i = 0; i < (Q.lite ? 4 : 8); i++) { const side = i % 2 ? 1 : -1, z = 72 + Math.floor(i / 2) * 7, x = side * (7 + rnd() * 2); olives.push({ i: olives.length, x, z, y: terrain.meshHeight(x, z), s: 0.8 + rnd() * 0.3, rot: rnd() * 6.283, ripe: false, harvestable: false }); }
  const trunkG = new THREE.CylinderGeometry(0.2, 0.36, 1.6, Q.lite ? 5 : 7).translate(0, 0.8, 0).rotateZ(0.12);
  const crownG = new THREE.IcosahedronGeometry(0.95, 0).scale(1, 0.7, 1);
  const fruitG = new THREE.OctahedronGeometry(0.11, 0);
  const CROWN_OFF = [[0.55, 1.95, 0.1], [-0.5, 2.1, 0.35], [0.05, 2.35, -0.5]];
  const FRUIT_OFF = [[0.9, 1.75, 0.3], [-0.9, 1.9, 0.5], [0.3, 1.8, -0.95], [-0.2, 2.0, 1.0], [0.75, 2.1, -0.6]];
  const mkI = (g, c, n) => { const m = new THREE.InstancedMesh(g, lam(c), Math.max(1, n)); m.castShadow = !Q.lite; m.frustumCulled = false; scene.add(m); return m; };
  const trunkM = mkI(trunkG, '#7a5a3e', olives.length), crownM = mkI(crownG, '#ffffff', olives.length * 3), fruitM = mkI(fruitG, '#3a2a48', olives.length * FRUIT_OFF.length);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const local = (t, off, sc) => { q4.setFromAxisAngle(up, t.rot); v4.set(off[0], off[1], off[2]).multiplyScalar(t.s).applyQuaternion(q4).add(new THREE.Vector3(t.x, t.y - 0.1, t.z)); s4.setScalar(t.s * sc); return m4.compose(v4, q4, s4); };
  function placeFruit(t) { FRUIT_OFF.forEach((f, k) => fruitM.setMatrixAt(t.i * FRUIT_OFF.length + k, local(t, f, t.ripe ? 1 : 0))); fruitM.instanceMatrix.needsUpdate = true; }
  for (const t of olives) {
    trunkM.setMatrixAt(t.i, local(t, [0, 0, 0], 1));
    CROWN_OFF.forEach((c, k) => { crownM.setMatrixAt(t.i * 3 + k, local(t, c, 0.9 + rnd() * 0.3)); col.setHSL(0.2 + rnd() * 0.04, 0.22, 0.42 + rnd() * 0.08); crownM.setColorAt(t.i * 3 + k, col); });
    placeFruit(t);
    controller.colliders.push({ x: t.x, z: t.z, r: 0.5 });
  }
  for (const m of [trunkM, crownM, fruitM]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
  for (const t of olives.filter((x) => x.harvestable)) {
    interact.register({ id: 'olive' + t.i, type: 'oliven', x: t.x, z: t.z, radius: 2.6, pickHeight: 2, label: 'Oliven pflücken', enabled: () => t.ripe,
      onInteract: () => {
        const n = 1 + (s.upg.includes('korb') ? 1 : 0); s.res.oliven += n; s.total.oliven += n; save();
        player.userData.play && player.userData.play('PickUp');
        t.ripe = false; placeFruit(t); setTimeout(() => { t.ripe = true; placeFruit(t); }, 60000);
        hud.toast(`+${n} ${n > 1 ? 'Oliven' : 'Olive'}`); after();
      } });
  }

  // ---------- Marmorbruch ----------
  const QZ = Z.quarry, blocks = [];
  for (let i = 0; i < (Q.lite ? 6 : 9); i++) { const a = (i / (Q.lite ? 6 : 9)) * 6.283 + rnd() * 0.4, r = 6 + rnd() * (QZ.r * 0.55); const x = QZ.x + Math.cos(a) * r, z = QZ.z + Math.sin(a) * r; blocks.push({ i, x, z, y: terrain.meshHeight(x, z), rot: rnd() * 3, sx: 1.1 + rnd() * 0.6, sy: 0.8 + rnd() * 0.5, sz: 0.9 + rnd() * 0.5, alive: true }); }
  const blockM = mkI(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), '#ece8de', blocks.length);
  function placeBlock(b) { q4.setFromAxisAngle(up, b.rot); s4.set(b.sx, b.sy, b.sz).multiplyScalar(b.alive ? 1 : 0.001); v4.set(b.x, b.y - 0.05, b.z); blockM.setMatrixAt(b.i, m4.compose(v4, q4, s4)); blockM.instanceMatrix.needsUpdate = true; }
  for (const b of blocks) {
    placeBlock(b);
    interact.register({ id: 'marmor' + b.i, type: 'marmor', x: b.x, z: b.z, radius: 2.4, pickHeight: 0.8, label: 'Marmor brechen', enabled: () => b.alive,
      onInteract: () => {
        const n = s.upg.includes('meissel') ? 2 : 1; s.res.marmor += n; s.total.marmor += n; save();
        player.userData.play && player.userData.play('Chop');
        b.alive = false; placeBlock(b); setTimeout(() => { b.alive = true; placeBlock(b); }, 45000);
        hud.toast(`+${n} Marmor`); after();
      } });
  }
  blockM.computeBoundingSphere();
  // Felsen: Steinbruch-Wände und Küste (eine Instanz-Gruppe)
  const rocks = [];
  for (let i = 0; i < 10; i++) { const a = rnd() * 6.283, r = QZ.r * (0.85 + rnd() * 0.3); rocks.push([QZ.x + Math.cos(a) * r, QZ.z + Math.sin(a) * r, 1.2 + rnd() * 1.6]); }
  for (let z = -terrain.half + 20, k = 0; z < terrain.half - 20 && k < (Q.lite ? 14 : 28); z += Q.lite ? 22 : 11) {
    for (let x = 60; x < terrain.half; x += 1.5) { if (terrain.meshHeight(x, z) < SEA_LEVEL + 0.4) { rocks.push([x + (rnd() - 0.5) * 3, z + (rnd() - 0.5) * 4, 0.5 + rnd() * 1.1]); k++; break; } }
  }
  const rockM = mkI(new THREE.DodecahedronGeometry(1, 0).scale(1, 0.7, 1), '#c9c0a8', rocks.length);
  rocks.forEach(([x, z, sc], i) => { q4.setFromAxisAngle(up, rnd() * 6); s4.setScalar(sc); v4.set(x, terrain.meshHeight(x, z) + sc * 0.15, z); rockM.setMatrixAt(i, m4.compose(v4, q4, s4)); });
  rockM.instanceMatrix.needsUpdate = true; rockM.computeBoundingSphere();

  // ---------- Schrein-Andockpunkte (Plätze shrine_1 / shrine_2 im Rundtempel des Stadtmoduls) ----------
  const shrines = SHRINE_FALLBACK.map((f) => {
    const p = poi(f.id) || f; const x = p.x, z = p.z, ry = p.rotationY ?? p.rotY ?? p.rot ?? f.rotationY;
    const g = new THREE.Group(); g.name = 'schrein-' + f.id;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.9, 8), lam('#e6e1d4')); base.position.y = 0.45;
    const bowlS = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 0.18, 10), lam('#c9a75a')); bowlS.position.y = 0.99;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: '#ffe6a0' })); orb.position.y = 1.35;
    g.add(base, bowlS, orb); add(g, x, z, 0, ry);
    interact.register({ id: f.id, type: 'schrein', x, z, radius: Math.max(1.8, (p.radius || 1.2) + 0.6), pickHeight: 1.2, label: 'Schrein berühren',
      onInteract: () => { s.visited[f.id] = true; save(); onShrineActivate(f.id, { world: 'antike', state: () => s, toast: (m, ms) => hud.toast(m, ms) }); kit.events.emit('shrine', f.id); } });
    return { id: f.id, x, z, rotationY: ry, group: g, orb, fromCity: !!poi(f.id) };
  });

  // ---------- Karte ----------
  map.lockedHint = '';
  const T = poi('temple'), CT = poi('chakraTemple'), G = poi('gate'), F = poi('forum');
  map.addMarker({ id: 'markt', type: 'haendler', label: 'Marktstand (Forum)', x: M0.x, z: M0.z });
  if (T) map.addMarker({ id: 'tempel', type: 'tempel', label: 'Tempel', x: T.cx ?? T.x, z: T.cz ?? T.z });
  if (CT) map.addMarker({ id: 'rundtempel', type: 'tempel', label: 'Rundtempel (Schreine)', x: CT.cx ?? CT.x, z: CT.cz ?? CT.z });
  else map.addMarker({ id: 'schreine', type: 'tempel', label: 'Schreine', x: shrines[0].x, z: (shrines[0].z + shrines[1].z) / 2 });
  if (G) map.addMarker({ id: 'tor', type: 'auftrag', label: 'Stadttor', x: G.x, z: G.z });
  map.addMarker({ id: 'oliven', type: 'oliven', label: 'Olivenhain', x: OL.x, z: OL.z });
  map.addMarker({ id: 'marmor', type: 'marmor', label: 'Marmorbruch', x: QZ.x, z: QZ.z });
  map.addMarker({ id: 'raumschiff', type: 'raumschiff', label: 'Landeplatz', x: SHIP.x, z: SHIP.z });
  map.addMarker({ id: 'kueste', type: 'aussicht', label: 'Küste', x: Z.coast.x - 18, z: Z.coast.z });

  // ---------- Marktstand: Handel ----------
  const afford = (g) => Object.entries(g.need).every(([k, n]) => (s.res[k] || 0) >= n);
  const ov = document.createElement('div'); ov.className = 'ug-ov ug-markt'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Marktstand');
  document.body.appendChild(ov);
  function renderMarket() {
    const sellRow = (k) => `<div class="ug-item">${ICON[k]}<div>${NAMES[k]} verkaufen<small>${s.res[k]} im Korb · je ${SELL[k]} Münzen</small></div><button type="button" data-sell="${k}" ${s.res[k] ? '' : 'disabled'}>Verkaufen</button></div>`;
    const buyRow = (g) => { const own = s.upg.includes(g.id); return `<div class="ug-item">${ICON.muenzen}<div>${g.name}<small>${g.what} · ${g.need.muenzen} Münzen</small></div><button type="button" data-buy="${g.id}" ${own || !afford(g) ? 'disabled' : ''}>${own ? 'Gekauft' : 'Kaufen'}</button></div>`; };
    ov.innerHTML = `<div class="ug-box uvt-glass"><h2>Marktstand</h2><p>Oliven und Marmor gegen Münzen tauschen. Münzen: <b>${s.res.muenzen}</b></p>${sellRow('oliven')}${sellRow('marmor')}${GOODS.map(buyRow).join('')}<button type="button" class="ug-close">Schließen</button></div>`;
  }
  function sell(k) { const n = s.res[k] || 0; if (!n || !SELL[k]) return false; s.res[k] = 0; s.res.muenzen += n * SELL[k]; s.trades++; save(); hud.toast(`+${n * SELL[k]} Münzen`); after(); renderMarket(); return true; }
  function buy(id) { const g = GOODS.find((x) => x.id === id); if (!g || s.upg.includes(id) || !afford(g)) return false; for (const [k, n] of Object.entries(g.need)) s.res[k] -= n; s.upg.push(id); s.trades++; save(); hud.toast(`${g.name} gekauft`); after(); renderMarket(); return true; }
  ov.addEventListener('click', (e) => { const b = e.target.closest('button'); if (e.target === ov || (b && b.classList.contains('ug-close'))) { closeMarket(); return; } if (!b) return; if (b.dataset.sell) sell(b.dataset.sell); if (b.dataset.buy) buy(b.dataset.buy); });
  addEventListener('keydown', (e) => { if (!ov.hidden && e.key === 'Escape') closeMarket(); });
  function openMarket() { renderMarket(); ov.hidden = false; kit.input.enabled = false; controller.stop(); trader.play && trader.play('Talk', 2); }
  function closeMarket() { if (ov.hidden) return; ov.hidden = true; kit.input.enabled = true; }
  // Händler-Dialog (Gesprächsbaum eines anderen Moduls) über antike-hooks.js; ohne Dialog öffnet der Marktstand direkt
  const talk = () => openTraderDialog({ npcId: 'forum-haendler', world: 'antike', state: () => s, openMarket, close: closeMarket, toast: (m, ms) => hud.toast(m, ms), trade: { sell, buy } });
  interact.register({ id: 'markt', type: 'haendler', object: trader.group, radius: 3.4, label: () => (hasTraderDialog() ? 'Mit dem Händler sprechen' : 'Am Marktstand handeln'), onInteract: talk });

  // ---------- Anzeige ----------
  const res = document.createElement('div'); res.className = 'ug-res uvt-glass ug-antike' + (matchMedia('(max-width:600px), (max-height:500px) and (pointer:coarse)').matches ? ' min' : ''); document.body.appendChild(res);
  res.addEventListener('click', (e) => { if (e.target.closest('button')) { res.classList.toggle('min'); refresh(); } });
  function refresh() {
    res.innerHTML = `<div class="row"><span><b>Antike</b></span><span data-res="oliven" title="Oliven">${ICON.oliven}<b>${s.res.oliven}</b></span><span data-res="marmor" title="Marmor">${ICON.marmor}<b>${s.res.marmor}</b></span><span data-res="muenzen" title="Münzen">${ICON.muenzen}<b>${s.res.muenzen}</b></span></div>
      <ul>${QUESTS.map((q) => `<li class="${q.ok(s) ? 'done' : ''}" data-q="${q.id}">${q.text(s)}</li>`).join('')}</ul><button type="button">Aufträge ${res.classList.contains('min') ? 'zeigen' : 'ausblenden'}</button>`;
  }
  function after() {
    for (const q of QUESTS) if (q.ok(s) && !s.done[q.id]) { s.done[q.id] = true; save(); hud.toast(`Auftrag erfüllt: ${q.id === 'sammeln' ? 'Oliven und Marmor gesammelt' : 'Handel am Forum'}`, 3000); kit.events.emit('antikeQuest', q.id); }
    refresh();
  }
  refresh();

  // ---------- Pro Bild ----------
  const last = player.position.clone(); let seaT = 0, gt = 0;
  kit.onUpdate((dt) => {
    const p = player.position;
    // nicht ins Meer laufen
    if (terrain.isWater(p.x, p.z)) { p.x = last.x; p.z = last.z; p.y = H(p.x, p.z); controller.stop(); const t = performance.now(); if (t - seaT > 3000) { seaT = t; hud.toast('Hier beginnt das Meer.'); } }
    else last.copy(p);
    if (T && !s.visited.tempel && Math.hypot(p.x - (T.cx ?? T.x), p.z - (T.cz ?? T.z)) < 16) { s.visited.tempel = true; save(); hud.toast('Der Tempel – Säulen aus hellem Marmor.'); }
    gt += dt; for (const sh of shrines) { sh.orb.rotation.y += dt * 1.2; sh.orb.position.y = 1.35 + Math.sin(gt * 2 + sh.x) * 0.05; }
    for (const n of npcs) n.update && n.update(dt, 0);
  });

  const api = {
    world: 'antike', state: () => s, refresh, quests: QUESTS, goods: GOODS, get city() { return city; }, zones: Z, olives, blocks, shrines, ship: SHIP, market: { pos: M0, open: openMarket, close: closeMarket, talk, sell, buy, el: ov },
    trader, reset() { localStorage.removeItem(ANTIKE_SAVE); location.reload(); },
  };
  if (new URLSearchParams(location.search).has('test')) window.__uantike = api;
  return api;
}
function capsule(color) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.0, 4, 10), new THREE.MeshLambertMaterial({ color })); b.position.y = 0.85; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: '#e0c0a0' })); h.position.y = 1.75; g.add(h); return g;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
