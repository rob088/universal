// V5 · Weißes Ross auf der Erde (Ara): steht nahe dem Startpunkt der Figur, Aufsitzen/Absteigen mit der Interaktionstaste (E).
// Beritten ist die Figur schneller. Das Ross hat keinen Namen und geht nicht ins Wasser.
// Modell: selbst gebaut aus Three.js-Grundformen, zu EINEM Netz mit Eckenfarben verschmolzen (1 Zeichenaufruf), weißes Fell.
// Ereignisse (kit.events): 'ross:aufgesessen' { x, z } · 'ross:abgesessen' { x, z }.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';

export const ROSS_EVENTS = { auf: 'ross:aufgesessen', ab: 'ross:abgesessen' };
export const ROSS_LABEL = { auf: '– Aufsitzen', ab: '– Absteigen' }; // Hinweis zeigt davor die Taste „E“
export const RIDE_SPEED = { walk: 7.4, run: 14.5 }; // wie das Begleiter-Pferd (V4)
const FELL = '#f4f2ee', MAEHNE = '#dcd8d0', HUFE = '#b9b2a8', LEDER = '#6b4a2e', DECKE = '#8a2f2f';

/** Weißes Ross aus Grundformen, verschmolzen zu einem Netz. */
export function buildRoss() {
  const g = new THREE.Group(); g.name = 'v5-ross';
  const part = (geo, color, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color })); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale); g.add(m); return m;
  };
  part(new THREE.CapsuleGeometry(0.4, 1.15, 3, 10), FELL, [0, 1.22, 0], [Math.PI / 2, 0, 0], [1, 1, 1.12]);
  part(new THREE.SphereGeometry(0.43, 10, 8), FELL, [0, 1.28, 0.62], [0, 0, 0], [0.95, 1.08, 0.9]);
  part(new THREE.SphereGeometry(0.44, 10, 8), FELL, [0, 1.3, -0.62], [0, 0, 0], [1, 1.05, 0.95]);
  part(new THREE.CylinderGeometry(0.17, 0.3, 0.85, 8), FELL, [0, 1.8, 0.94], [0.62, 0, 0]);
  part(new THREE.BoxGeometry(0.07, 0.78, 0.16), MAEHNE, [0, 1.89, 0.8], [0.62, 0, 0]);
  part(new THREE.BoxGeometry(0.24, 0.26, 0.34), FELL, [0, 2.17, 1.2]);
  part(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 8), FELL, [0, 2.05, 1.48], [Math.PI / 2 + 0.55, 0, 0]);
  for (const s of [-1, 1]) part(new THREE.ConeGeometry(0.045, 0.16, 5), FELL, [s * 0.08, 2.36, 1.14], [0, 0, -s * 0.15]);
  part(new THREE.ConeGeometry(0.11, 0.85, 6), MAEHNE, [0, 1.06, -1.1], [Math.PI + 0.22, 0, 0]);
  part(new THREE.BoxGeometry(0.86, 0.04, 0.72), DECKE, [0, 1.62, -0.02]);
  part(new THREE.CapsuleGeometry(0.2, 0.3, 3, 8), LEDER, [0, 1.69, -0.02], [Math.PI / 2, 0, 0], [1.15, 1, 0.42]);
  for (const [x, z] of [[-0.22, 0.62], [0.22, 0.62], [-0.22, -0.62], [0.22, -0.62]]) {
    part(new THREE.CylinderGeometry(0.1, 0.06, 1.0, 6), FELL, [x, 0.56, z]);
    part(new THREE.CylinderGeometry(0.07, 0.085, 0.08, 6), HUFE, [x, 0.04, z]);
  }
  g.updateMatrixWorld(true);
  const geos = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.deleteAttribute('uv'); geo.applyMatrix4(o.matrixWorld);
    const n = geo.attributes.position.count, col = new Float32Array(n * 3), c = o.material.color;
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(geo);
  });
  const merged = mergeGeometries(geos, false);
  for (const ch of [...g.children]) { g.remove(ch); ch.geometry.dispose(); ch.material.dispose(); }
  for (const geo of geos) geo.dispose();
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, flatShading: true }));
  mesh.name = 'v5-ross-netz'; mesh.castShadow = true;
  g.add(mesh);
  return { group: g, mesh, saddleY: 1.72 };
}

/** Platz für das Ross nahe dem Start: vor der Figur (Blickrichtung), sonst seitlich; nur trockenes Land, frei von Hindernissen. */
export function pickRossSpot(start, yaw, isLand, colliders = []) {
  const f = { x: Math.sin(yaw), z: Math.cos(yaw) }; // Blickrichtung der Figur
  const cands = [[0, 6], [3.5, 5.5], [-3.5, 5.5], [6, 2], [-6, 2], [0, 9], [6, -3], [-6, -3]];
  for (const [side, ahead] of cands) {
    const x = start.x + f.x * ahead + f.z * side, z = start.z + f.z * ahead - f.x * side;
    if (!isLand(x, z)) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < (c.r || 0) + 1.2)) continue;
    return { x, z };
  }
  return null;
}

/**
 * @param {object} kit Spiel-Kit
 * @param {{ hero?: object, isLand: (x:number,z:number)=>boolean, busy?: ()=>boolean, otherRiding?: ()=>boolean }} o
 */
export function createRoss(kit, o) {
  const { terrain, controller: ctl, player, scene } = kit;
  const isLand = o.isLand || (() => true);
  const ross = buildRoss(); ross.mesh.castShadow = !kit.Q.lite;
  const start = { x: player.position.x, z: player.position.z };
  const spot = pickRossSpot(start, player.rotation.y, isLand, [...(ctl.colliders || []), ...(ctl.blocked || [])]);
  if (!spot) return null;
  ross.group.position.set(spot.x, terrain.getHeightAt(spot.x, spot.z), spot.z);
  ross.group.rotation.y = player.rotation.y + Math.PI * 0.85;
  scene.add(ross.group);
  ctl.colliders.push({ x: spot.x, z: spot.z, r: 0.9 });
  const selfCollider = ctl.colliders[ctl.colliders.length - 1];

  let riding = false;
  const base = { walk: ctl.walk, run: ctl.run };
  // Beritten: Bewegung, die im Wasser enden würde, wird zurückgenommen (Ross bleibt an Land)
  let lastLand = null;
  function guardWater() {
    const p = player.position;
    if (!riding) { lastLand = null; return; }
    if (isLand(p.x, p.z)) { lastLand = { x: p.x, z: p.z }; return; }
    if (lastLand) { ctl.stop(); ctl.teleport(lastLand.x, lastLand.z); }
  }

  const canMount = () => !riding && !(o.otherRiding && o.otherRiding()) && !(o.busy && o.busy());
  function mount() {
    if (!canMount()) return false;
    riding = true;
    ctl.stop();
    const i = ctl.colliders.indexOf(selfCollider); if (i >= 0) ctl.colliders.splice(i, 1);
    ctl.teleport(ross.group.position.x, ross.group.position.z); ctl.heading = ross.group.rotation.y; player.rotation.y = ctl.heading;
    player.add(ross.group); ross.group.position.set(0, 0, 0); ross.group.rotation.set(0, 0, 0);
    ctl.walk = RIDE_SPEED.walk; ctl.run = RIDE_SPEED.run;
    lastLand = { x: player.position.x, z: player.position.z };
    if (typeof document !== 'undefined') document.body.classList.add('v5-ross-reitet'); kit.v5RossRiding = true;
    kit.events.emit(ROSS_EVENTS.auf, { x: player.position.x, z: player.position.z });
    return true;
  }
  function dismount() {
    if (!riding) return false;
    riding = false;
    const hx = player.position.x, hz = player.position.z, hy = player.rotation.y;
    scene.add(ross.group); ross.group.position.set(hx, terrain.getHeightAt(hx, hz), hz); ross.group.rotation.set(0, hy, 0);
    selfCollider.x = hx; selfCollider.z = hz; ctl.colliders.push(selfCollider);
    // Figur steigt links ab, wenn dort Land ist, sonst rechts
    const sx = Math.cos(hy), sz = -Math.sin(hy);
    let px = hx + sx * 1.4, pz = hz + sz * 1.4; if (!isLand(px, pz)) { px = hx - sx * 1.4; pz = hz - sz * 1.4; }
    ctl.stop(); ctl.teleport(px, pz);
    ctl.walk = base.walk; ctl.run = base.run; lastLand = null;
    if (o.hero && o.hero.group) o.hero.group.position.set(0, 0, 0);
    if (typeof document !== 'undefined') document.body.classList.remove('v5-ross-reitet'); kit.v5RossRiding = false;
    kit.events.emit(ROSS_EVENTS.ab, { x: hx, z: hz });
    return true;
  }
  const item = kit.interact.register({ id: 'v5-ross', type: 'ross', object: ross.group, radius: 3.2, pickHeight: 1.4,
    label: () => (riding ? ROSS_LABEL.ab : ROSS_LABEL.auf),
    enabled: () => riding || canMount(),
    onInteract: () => { if (riding) dismount(); else mount(); } });

  // Sitz: Figur sitzt auf dem Rücken des Rosses
  kit.onUpdate(() => { guardWater(); if (riding && o.hero && o.hero.group) o.hero.group.position.set(0, ross.saddleY - 0.82, -0.1); });
  return { ross, item, mount, dismount, spot, get riding() { return riding; } };
}
