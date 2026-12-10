// Orden im Wald: weißer Wolf (nicht angreifbar), schwarze Hütte mit Bäumen und Magic Eric als NPC.
// Reines ES-Modul, kein Build-Schritt. Alles prozedural (keine Modelle, keine Texturen, keine Fremd-Assets).
// Einheiten: Meter. +x = Ost, -z = Nord, Blickrichtung y-Drehung 0 = +z (wie PlayerController: heading = atan2(dx, dz)).
//
//   import { buildOrdenHut, createWolfSpawner, maybeSpawnWolf, wolfLeadTo, isAttackable } from './orden-wald.js';
//   const hut = buildOrdenHut(scene, { x: -122, z: -96, heightFn: terrain.getHeightAt, lite, onEricInteract });
//   const wolves = createWolfSpawner(scene, { heightFn: terrain.getHeightAt, lite, colliders: hut.circles, onWolfInteract });
//   // pro Frame: wolves.update(dt, player.position, { hunting }); hut.update(dt, player.position);
//
// Das Modul ändert nichts am Spiel: Es registriert sich nirgends selbst (kein Bow-Ziel, kein Tier in der Tierliste).
import * as THREE_DEFAULT from 'three';

let T = THREE_DEFAULT; // wird pro Aufruf auf opts.THREE gesetzt (falls übergeben)

// ---------------------------------------------------------------- Konstanten
export const ELEMENT_COLORS = { feuer: '#ff6a3c', wasser: '#3aa6ff', erde: '#9bd24f', luft: '#dff6ff' };
export const HUT_DEFAULT = { x: -122, z: -96 }; // Vorschlag im Wald-Gebiet (Forest-Zone: x -95, z -60, r 70)

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/**
 * Gelände an die Lichtung anpassen: voll flach bis 0.8 r, ausgeblendet bis 1.35 r (gleiche Form wie flattenHeight in der Antike-Stadt).
 * Optional in die Höhenfunktion des Spiels einbauen, sonst steht die Hütte auf dem unveränderten Hang (Fundament gleicht bis ca. 0.8 m aus).
 */
export function flattenHeight(h, x, z, zone) {
  const d = Math.hypot(x - zone.x, z - zone.z);
  return h + (zone.y - h) * smooth(zone.r * 1.35, zone.r * 0.8, d);
}

/** Kollisionsformen (Kreis/Box) in Kreise {x,z,r,id} umrechnen (Format von PlayerController.colliders). */
export function collidersToCircles(colliders, opts = {}) {
  const maxR = opts.maxR ?? 1.2, out = [];
  for (const c of colliders) {
    if (c.type === 'circle') { out.push({ x: c.x, z: c.z, r: c.r, id: c.id }); continue; }
    const r = Math.max(0.35, Math.min(c.hx, c.hz, maxR)), step = r * 1.5;
    const cs = Math.cos(c.rot), sn = Math.sin(c.rot);
    const nx = Math.max(1, Math.ceil((2 * Math.max(0, c.hx - r)) / step) + 1), nz = Math.max(1, Math.ceil((2 * Math.max(0, c.hz - r)) / step) + 1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lx = nx === 1 ? 0 : -(c.hx - r) + (2 * (c.hx - r) * i) / (nx - 1);
      const lz = nz === 1 ? 0 : -(c.hz - r) + (2 * (c.hz - r) * j) / (nz - 1);
      out.push({ x: c.x + lx * cs + lz * sn, z: c.z - lx * sn + lz * cs, r, id: c.id });
    }
  }
  return out;
}

/**
 * Abfrage für „nicht angreifbar“. Das Spiel kann damit (zusätzlich zu seiner eigenen Liste) jedes Objekt prüfen,
 * das es von einem Treffer-Test bekommt: läuft die Eltern-Kette hoch und sucht userData.attackable === false.
 */
export function isAttackable(obj) {
  for (let o = obj; o; o = o.parent) if (o.userData && o.userData.attackable === false) return false;
  return true;
}

// ---------------------------------------------------------------- Helfer
function mtx(x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
}

/** Sammelt Dreiecke (mit Farbe je Aufruf) zu einer einzigen Geometrie mit Vertex-Farben. */
class GB {
  constructor(rnd) { this.p = []; this.n = []; this.c = []; this.rnd = rnd || (() => 0.5); }
  add(geo, color, M, jit = 0.04) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (M) g.applyMatrix4(M);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    const c = color.isColor ? color : new T.Color(color);
    const k = 1 + (this.rnd() - 0.5) * 2 * jit;
    const r = Math.min(1, c.r * k), gg = Math.min(1, c.g * k), b = Math.min(1, c.b * k);
    for (let i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(r, gg, b); }
    g.dispose();
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/** Gemeinsame Ressourcen-Verwaltung für dispose(). */
function makeTracker() {
  const geos = [], mats = [];
  return {
    g(x) { geos.push(x); return x; }, m(x) { mats.push(x); return x; },
    dispose() { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); geos.length = 0; mats.length = 0; },
  };
}

const noRaycast = () => {};
/** Markiert ein Objekt als nicht angreifbar und ohne Treffer-Körper (kein Raycast-Treffer, Flags in userData). */
function markHarmless(root, kind) {
  root.userData.attackable = false; root.userData.noHit = true; root.userData.kind = kind;
  root.traverse((o) => { o.userData.attackable = false; if (o.isMesh || o.isInstancedMesh || o.isLine || o.isPoints) o.raycast = noRaycast; });
}

/** Dreiecke eines Objektbaums zählen (Instanzen mitgerechnet). */
export function countStats(root, extra = {}) {
  let triangles = 0, drawCalls = 0, instances = 0, meshes = 0, shadowCasters = 0;
  root.traverse((o) => {
    if (!(o.isMesh || o.isInstancedMesh) || !o.visible) return;
    if (o.castShadow) shadowCasters++;
    const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    const n = o.isInstancedMesh ? o.count : 1;
    triangles += t * n; drawCalls += 1; meshes += 1; if (o.isInstancedMesh) instances += n;
  });
  return { triangles: Math.round(triangles), drawCalls, meshes, instances, shadowCasters, ...extra };
}

const mkMat = (tr, opts) => tr.m(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...opts }));

// ================================================================= Weißer Wolf
function buildWolfParts(tr, lite, scale) {
  const rnd = mulberry(1177);
  const W = '#f3f6fb', S = '#dde4ee', DK = '#2a3040', EYE = '#a8deff';
  const ico = (d) => new T.IcosahedronGeometry(1, d);
  const bodyD = lite ? 0 : 1;
  const body = new GB(rnd);
  // Rumpf, Brust, Hinterteil
  body.add(ico(bodyD), W, mtx(0, 0.68, 0.02, 0.25, 0.28, 0.55));
  body.add(ico(bodyD), W, mtx(0, 0.70, 0.34, 0.26, 0.3, 0.3));
  body.add(ico(bodyD), S, mtx(0, 0.65, -0.32, 0.24, 0.26, 0.3));
  // Hals, Kopf, Schnauze, Nase, Ohren, Augen
  body.add(new T.CylinderGeometry(0.11, 0.15, 0.36, lite ? 5 : 6), W, mtx(0, 0.82, 0.58, 1, 1, 1, 0.9, 0, 0));
  body.add(ico(0), W, mtx(0, 0.93, 0.82, 0.17, 0.17, 0.2));
  body.add(new T.ConeGeometry(0.085, 0.3, 5), S, mtx(0, 0.88, 1.0, 1, 1, 1, Math.PI / 2 + 0.15, 0, 0));
  body.add(ico(0), DK, mtx(0, 0.87, 1.16, 0.035, 0.035, 0.035));
  for (const s of [-1, 1]) {
    body.add(new T.ConeGeometry(0.07, 0.2, 4), W, mtx(s * 0.09, 1.09, 0.76, 1, 1, 1, -0.1, 0, -s * 0.18));
    body.add(ico(0), EYE, mtx(s * 0.105, 0.96, 0.96, 0.03, 0.03, 0.03));
  }
  // Rückenkamm für einen markanteren Umriss
  if (!lite) body.add(new T.ConeGeometry(0.1, 0.22, 4), S, mtx(0, 0.96, 0.15, 1, 1, 1, Math.PI / 2, 0, 0));
  // Schwanz (eigener Drehpunkt) und Beine (je ein Drehpunkt an der Hüfte)
  const tailG = new GB(rnd);
  tailG.add(new T.ConeGeometry(0.09, 0.62, 5), W, mtx(0, 0.0, 0, 1, 1, 1, 0, 0, 0).premultiply(new T.Matrix4().makeTranslation(0, 0.31, 0)).premultiply(new T.Matrix4().makeRotationX(-Math.PI / 2 - 0.45)), 0.02);
  const legs = [];
  const hips = [[-0.14, 0.36], [0.14, 0.36], [-0.14, -0.34], [0.14, -0.34]]; // vorne links/rechts, hinten links/rechts
  const legGeos = hips.map(() => {
    const lg = new GB(rnd);
    lg.add(new T.CylinderGeometry(0.075, 0.045, 0.54, 5), W, mtx(0, -0.27, 0));
    lg.add(ico(0), S, mtx(0, -0.54, 0.03, 0.07, 0.04, 0.1));
    return lg;
  });
  const mat = mkMat(tr, { emissive: new T.Color('#9cc8ff'), emissiveIntensity: 0.5 });
  const out = { mat, legs, tail: null, body: null, aura: null };
  if (lite) {
    // lite: alles in einer Geometrie, Beine in leichter Schrittstellung
    hips.forEach(([hx, hz], i) => {
      const g = legGeos[i].build(); g.rotateX(i % 3 === 0 ? 0.25 : -0.25); g.translate(hx, 0.56, hz);
      body.p.push(...g.attributes.position.array); body.n.push(...g.attributes.normal.array); body.c.push(...g.attributes.color.array); g.dispose();
    });
    const tg = tailG.build(); tg.translate(0, 0.74, -0.5);
    body.p.push(...tg.attributes.position.array); body.n.push(...tg.attributes.normal.array); body.c.push(...tg.attributes.color.array); tg.dispose();
    out.body = new T.Mesh(tr.g(body.build()), mat);
  } else {
    out.body = new T.Mesh(tr.g(body.build()), mat);
    out.tail = new T.Mesh(tr.g(tailG.build()), mat); out.tail.position.set(0, 0.74, -0.5);
    hips.forEach(([hx, hz], i) => { const m = new T.Mesh(tr.g(legGeos[i].build()), mat); m.position.set(hx, 0.56, hz); legs.push(m); });
    const am = tr.m(new T.MeshBasicMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.12, depthWrite: false, blending: T.AdditiveBlending }));
    out.aura = new T.Mesh(tr.g(new T.CircleGeometry(1.0, 14).rotateX(-Math.PI / 2)), am); out.aura.position.y = 0.06; out.aura.scale.set(0.75, 1, 1.05);
  }
  return out;
}

/**
 * Weißer Wolf. Nicht angreifbar: attackable === false, userData.attackable === false, kein Raycast-Treffer,
 * nicht in der Tierliste und nicht als Bogen-Ziel registriert. Das Objekt wird vom Spawner erzeugt.
 */
export class WhiteWolf {
  constructor(scene, o) {
    this.o = o; this.scene = scene; this.lite = !!o.lite;
    this.attackable = false; this.interactable = true; this.alive = true;
    this.tr = makeTracker();
    const P = buildWolfParts(this.tr, this.lite, 1);
    this.parts = P;
    this.group = new T.Group(); this.group.name = 'orden_weisser_wolf';
    this.rig = new T.Group(); this.group.add(this.rig);
    this.rig.add(P.body); if (P.tail) this.rig.add(P.tail); for (const l of P.legs) this.rig.add(l);
    if (P.aura) this.group.add(P.aura);
    const sc = o.scale ?? 1; this.baseScale = sc; this.group.scale.setScalar(sc);
    this.group.traverse((m) => { if (m.isMesh) { m.castShadow = !!o.shadows; m.frustumCulled = true; } });
    markHarmless(this.group, 'weisser_wolf');
    this.group.userData.interact = 'wolf';
    this.heightFn = o.heightFn || (() => 0);
    this.colliders = o.colliders || [];
    this.state = 'idle'; this.t = 2 + (o.random ? o.random() : Math.random()) * 3; this.age = 0; this.phase = 0; this.speedNow = 0; this.yaw = 0;
    this.near = false; this.distToPlayer = Infinity; this.home = { x: 0, z: 0 }; this.goal = null; this.lead = null; this.shrink = 1; this.left = false;
    this.hip = 0.56;
    scene.add(this.group);
  }
  get position() { return this.group.position; }
  setPosition(x, z) { this.group.position.set(x, this.heightFn(x, z), z); this.home = { x, z }; }
  /** Zum Ziel vorauslaufen: wartet, wenn der Spieler zurückfällt. target {x,z}; opts {speed, waitDist, resumeDist, stopDist, onArrive}. */
  leadTo(target, opts = {}) {
    this.lead = { x: target.x, z: target.z, speed: opts.speed ?? this.o.leadSpeed ?? 3.4, waitDist: opts.waitDist ?? 14, resumeDist: opts.resumeDist ?? 8, stopDist: opts.stopDist ?? 1.2, onArrive: opts.onArrive };
    this.state = 'lead'; this.goal = null; return this;
  }
  /** Wolf geht ruhig weg und löst sich auf. */
  dismiss() { if (this.state !== 'leave') { this.state = 'leave'; this.leaveT = 0; } return this; }
  _step(dt, tx, tz, speed) {
    const p = this.group.position, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 1e-4) return 0;
    const s = Math.min(speed * dt, d);
    p.x += (dx / d) * s; p.z += (dz / d) * s;
    for (const c of this.colliders) { // Kreise sanft umgehen
      const ex = p.x - c.x, ez = p.z - c.z, e = Math.hypot(ex, ez), rr = c.r + 0.45;
      if (e < rr) { const k = rr / (e || 1); p.x = c.x + ex * k; p.z = c.z + ez * k; }
    }
    const want = Math.atan2(dx, dz); this.yaw += angDiff(this.yaw, want) * Math.min(1, dt * 7);
    return speed;
  }
  _face(dt, px, pz, rate = 4) {
    const p = this.group.position, want = Math.atan2(px - p.x, pz - p.z); this.yaw += angDiff(this.yaw, want) * Math.min(1, dt * rate);
  }
  /** Pro Frame aufrufen. player = {x,z} (z. B. player.position). */
  update(dt, player) {
    if (!this.alive) return;
    dt = Math.min(dt, 0.1); this.age += dt;
    const o = this.o, p = this.group.position, dxp = player.x - p.x, dzp = player.z - p.z, dist = Math.hypot(dxp, dzp);
    this.distToPlayer = dist;
    const R = o.interactRadius ?? 3.2;
    if (dist < R && !this.near) { this.near = true; o.onWolfNear && o.onWolfNear(this); }
    else if (dist > R + 0.8 && this.near) { this.near = false; o.onWolfFar && o.onWolfFar(this); }
    let move = 0;
    const rnd = o.random || Math.random;
    switch (this.state) {
      case 'idle': {
        if (dist < 16) this._face(dt, player.x, player.z, 3);
        this.t -= dt;
        if (this.t <= 0) {
          if (!this.near && !this.lead) { const a = rnd() * 6.283, r = 2 + rnd() * 4; this.goal = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; this.state = 'wander'; }
          this.t = 3 + rnd() * 5;
        }
        const old = this.age > (o.lifetime ?? 150) && !this.near && !this.holdUntilDismissed;
        if (!this.holdUntilDismissed && (old || dist > (o.despawnDist ?? 90))) this.dismiss();
        break;
      }
      case 'wander': {
        move = this._step(dt, this.goal.x, this.goal.z, 1.3) ? 1.3 : 0;
        if (Math.hypot(this.goal.x - p.x, this.goal.z - p.z) < 0.25 || this.near) this.state = 'idle';
        break;
      }
      case 'lead': {
        const L = this.lead;
        if (dist > L.waitDist) { this.state = 'leadwait'; break; }
        move = this._step(dt, L.x, L.z, L.speed);
        if (Math.hypot(L.x - p.x, L.z - p.z) <= L.stopDist) {
          this.state = 'arrived'; this.holdUntilDismissed = true; this.arrived = true; this.home = { x: p.x, z: p.z };
          L.onArrive && L.onArrive(this); o.onWolfArrived && o.onWolfArrived(this);
        }
        break;
      }
      case 'leadwait': {
        this._face(dt, player.x, player.z, 5);
        if (dist < this.lead.resumeDist) this.state = 'lead';
        break;
      }
      case 'arrived': { if (dist < 20) this._face(dt, player.x, player.z, 3); break; }
      case 'leave': {
        this.leaveT += dt; const away = Math.atan2(-dxp, -dzp);
        move = this._step(dt, p.x + Math.sin(away) * 10, p.z + Math.cos(away) * 10, 2.6);
        this.shrink = Math.max(0, 1 - this.leaveT / 1.6);
        this.group.scale.setScalar(Math.max(0.001, this.baseScale * smooth(0, 1, this.shrink)));
        if (this.leaveT >= 1.6) { this.left = true; this.dispose(); o.onWolfGone && o.onWolfGone(this); return; }
        break;
      }
    }
    this.speedNow += (move - this.speedNow) * (1 - Math.exp(-7 * dt));
    this._animate(dt);
  }
  _animate(dt) {
    const P = this.parts, p = this.group.position, sp = this.speedNow, mf = Math.min(1, sp / 1.6);
    this.phase += dt * (3 + sp * 2.4);
    const t = this.age;
    // Gelände: Höhe und Neigung entlang der Blickrichtung
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const y0 = this.heightFn(p.x, p.z);
    let pitch = 0;
    if (!this.lite) { const hf = this.heightFn(p.x + fx * 0.5, p.z + fz * 0.5), hb = this.heightFn(p.x - fx * 0.5, p.z - fz * 0.5); pitch = Math.atan2(hf - hb, 1.0); }
    const bob = Math.abs(Math.sin(this.phase)) * 0.045 * mf;
    p.y = y0 + bob;
    this.group.rotation.set(0, this.yaw, 0);
    this.rig.rotation.x = -pitch * 0.8 + Math.sin(this.phase * 0.5) * 0.02 * mf;
    const breathe = 1 + Math.sin(t * 2.1) * 0.014;
    this.rig.scale.set(1, breathe, 1);
    if (P.legs.length) {
      const amp = 0.62 * mf, ph = this.phase;
      P.legs[0].rotation.x = Math.sin(ph) * amp; P.legs[3].rotation.x = Math.sin(ph) * amp;
      P.legs[1].rotation.x = Math.sin(ph + Math.PI) * amp; P.legs[2].rotation.x = Math.sin(ph + Math.PI) * amp;
    } else this.rig.rotation.z = Math.sin(this.phase) * 0.03 * mf;
    if (P.tail) { P.tail.rotation.y = Math.sin(t * 1.6 + this.phase * 0.3) * (0.25 + 0.2 * mf); P.tail.rotation.x = -0.1 * mf; }
    if (P.aura) { P.aura.material.opacity = 0.1 + Math.sin(t * 1.8) * 0.03; }
  }
  /** Räumt Geometrie, Material und Szene auf. */
  dispose() {
    if (this.disposed) return; this.disposed = true; this.alive = false;
    if (this.group.parent) this.group.parent.remove(this.group);
    this.tr.dispose();
  }
}

/** Wolf zum Ziel vorauslaufen lassen (Funktionsform von wolf.leadTo). */
export function wolfLeadTo(wolf, target, opts) { return wolf ? wolf.leadTo(target, opts) : null; }

/**
 * Spawner: lässt während der Jagd zufällig einen weißen Wolf in der Nähe des Spielers erscheinen.
 * Optionen: chance (je Wurf, 0.12), checkInterval (s, 5), cooldown (s nach Verschwinden, 45), minDist/maxDist (16/30),
 * despawnDist (90), lifetime (s, 150), interactRadius (3.2), leadSpeed (3.4), spawnLimit (3), heightFn, colliders (Kreise),
 * canSpawnAt(x,z), isHunting(), random (Zufallsquelle), lite, shadows, scale, THREE,
 * Rückrufe: onWolfInteract(wolf), onWolfNear(wolf), onWolfFar(wolf), onWolfSpawn(wolf), onWolfArrived(wolf), onWolfGone(wolf).
 */
export function createWolfSpawner(scene, opts = {}) {
  T = opts.THREE || THREE_DEFAULT;
  const o = { chance: 0.12, checkInterval: 5, cooldown: 45, minDist: 16, maxDist: 30, despawnDist: 90, lifetime: 150, interactRadius: 3.2, leadSpeed: 3.4, spawnLimit: 3, heightFn: () => 0, random: Math.random, ...opts };
  const anchor = new T.Object3D(); // wandert mit dem Wolf mit; für InteractionSystem.register({object})
  const sp = {
    options: o, wolf: null, enabled: true, spawned: 0, rolls: 0, timer: 0, cool: 0, last: null,
    anchor,
    /** Ein Wurf: erscheint mit Wahrscheinlichkeit o.chance (oder force) ein Wolf? Gibt den Wolf oder null zurück. */
    roll(playerPos, ctx = {}) {
      if (!sp.enabled || sp.wolf || sp.spawned >= o.spawnLimit) return null;
      sp.rolls++;
      if (!(ctx.force || o.random() < o.chance)) return null;
      return sp.spawnNear(playerPos, ctx);
    },
    /** Sofort einen Wolf in 16–30 m Abstand (bevorzugt vor dem Spieler: ctx.playerDir {x,z}) erzeugen. */
    spawnNear(playerPos, ctx = {}) {
      if (sp.wolf) return sp.wolf;
      let x = 0, z = 0, ok = false;
      for (let i = 0; i < 12 && !ok; i++) {
        let a = o.random() * Math.PI * 2;
        if (ctx.playerDir) a = Math.atan2(ctx.playerDir.x, ctx.playerDir.z) + (o.random() - 0.5) * 2.2;
        const r = (ctx.dist ?? o.minDist + o.random() * (o.maxDist - o.minDist));
        x = playerPos.x + Math.sin(a) * r; z = playerPos.z + Math.cos(a) * r;
        ok = !o.canSpawnAt || o.canSpawnAt(x, z);
      }
      if (!ok) return null;
      const w = new WhiteWolf(scene, { ...o, onWolfGone: (ww) => { if (sp.wolf === ww) { sp.wolf = null; sp.cool = o.cooldown; } o.onWolfGone && o.onWolfGone(ww); } });
      w.setPosition(x, z); w.yaw = Math.atan2(playerPos.x - x, playerPos.z - z); w._animate(0);
      sp.wolf = w; sp.spawned++; sp.last = { x, z }; o.onWolfSpawn && o.onWolfSpawn(w);
      return w;
    },
    /** Pro Frame. ctx.hunting: läuft gerade die Jagd (Bogen im Jagdgebiet)? Standard: o.isHunting() oder true. */
    update(dt, playerPos, ctx = {}) {
      if (sp.wolf) { sp.wolf.update(dt, playerPos); if (sp.wolf) anchor.position.copy(sp.wolf.group.position); }
      if (sp.cool > 0) sp.cool -= dt;
      const hunting = ctx.hunting ?? (o.isHunting ? o.isHunting() : true);
      if (!hunting || !sp.enabled || sp.wolf || sp.cool > 0) { sp.timer = 0; return sp.wolf; }
      sp.timer += dt;
      if (sp.timer >= o.checkInterval) { sp.timer = 0; sp.roll(playerPos, ctx); if (sp.wolf) anchor.position.copy(sp.wolf.group.position); }
      return sp.wolf;
    },
    /** E-Taste / Tippen: löst onWolfInteract() aus, wenn ein Wolf in Reichweite ist. Gibt true zurück, wenn ausgelöst. */
    interact() {
      const w = sp.wolf; if (!w || !w.interactable || !w.alive || w.state === 'leave') return false;
      if (w.distToPlayer > o.interactRadius + 0.5) return false;
      o.onWolfInteract && o.onWolfInteract(w); return true;
    },
    /** Eintrag für InteractionSystem.register(...) des Spiels (Position folgt dem Wolf). */
    get interactItem() {
      return { id: 'orden_wolf', type: 'tier', object: anchor, radius: o.interactRadius, pickHeight: 0.8, label: o.label || 'Weißen Wolf ansprechen', enabled: () => !!sp.wolf && sp.wolf.interactable && sp.wolf.state !== 'leave', onInteract: () => { o.onWolfInteract && o.onWolfInteract(sp.wolf); } };
    },
    registerInteractions(interactionSystem) { return interactionSystem.register(sp.interactItem); },
    /** Wolf zum Ziel vorauslaufen lassen (z. B. hut.wolfStop). */
    wolfLeadTo(target, lopts) { return sp.wolf ? sp.wolf.leadTo(target, lopts) : null; },
    dismiss() { if (sp.wolf) sp.wolf.dismiss(); },
    setEnabled(v) { sp.enabled = !!v; },
    dispose() { if (sp.wolf) sp.wolf.dispose(); sp.wolf = null; sp.enabled = false; },
  };
  return sp;
}

const spawnerByScene = new WeakMap();
/**
 * Kurzform: würfelt einmal (opts.chance) und gibt den Wolf zurück oder null. Der Spawner pro Szene wird gemerkt
 * (getWolfSpawner(scene)); der Wolf muss per spawner.update(dt, playerPos) weiterlaufen. opts.force = true erzwingt den Wolf.
 */
export function maybeSpawnWolf(scene, playerPos, opts = {}) {
  let sp = spawnerByScene.get(scene);
  if (!sp) { sp = createWolfSpawner(scene, opts); spawnerByScene.set(scene, sp); }
  return sp.roll(playerPos, opts);
}
export function getWolfSpawner(scene) { return spawnerByScene.get(scene) || null; }

// ================================================================= Magic Eric
/**
 * Magic Eric: Platzhalter-Figur (Robe, Mantel, Kapuze ohne Gesicht), vier kleine Schimmer-Kugeln in den Farben
 * Feuer/Wasser/Erde/Luft. Nicht angreifbar. Drei Draw Calls (Figur, Kugeln samt Augen, Boden-Ring); lite: zwei (ohne Ring).
 * Optionen: lite, onEricInteract(eric), interactRadius (3), THREE.
 */
export function buildMagicEric(opts = {}) {
  T = opts.THREE || THREE_DEFAULT; lazyTemps();
  const lite = !!opts.lite, tr = makeTracker(), rnd = mulberry(4242), seg = lite ? 6 : 8;
  const g = new GB(rnd), cyl = (a, b, h, s = seg) => new T.CylinderGeometry(a, b, h, s), ico = (d = 0) => new T.IcosahedronGeometry(1, d);
  // Robe, Saum, Schultermantel, Gürtel, Umhang
  g.add(cyl(0.22, 0.46, 1.35), '#2c2450', mtx(0, 0.675, 0));
  g.add(cyl(0.465, 0.47, 0.1), '#6a58a8', mtx(0, 0.06, 0));
  g.add(cyl(0.3, 0.44, 0.3), '#3d3270', mtx(0, 1.3, 0));
  g.add(cyl(0.255, 0.265, 0.08), '#9a7a36', mtx(0, 0.86, 0));
  g.add(new T.BoxGeometry(0.62, 1.15, 0.06), '#1b1632', mtx(0, 0.95, -0.3, 1, 1, 1, 0.1, 0, 0));
  // Kapuze (ohne Gesicht: dunkle Öffnung, Augen sind kleine Lichtpunkte)
  g.add(ico(lite ? 0 : 1), '#2a2150', mtx(0, 1.62, -0.01, 0.23, 0.25, 0.24));
  g.add(new T.ConeGeometry(0.17, 0.34, 6), '#2a2150', mtx(0, 1.84, -0.1, 1, 1, 1, -0.45, 0, 0));
  g.add(ico(0), '#07060c', mtx(0, 1.58, 0.14, 0.14, 0.16, 0.1));
  // Arme (Ärmel) und Hände (abstrakte Kugeln)
  g.add(cyl(0.085, 0.12, 0.62, 6), '#2c2450', mtx(0.31, 1.08, 0.13, 1, 1, 1, -0.6, 0, -0.22));
  g.add(cyl(0.085, 0.12, 0.62, 6), '#2c2450', mtx(-0.31, 1.08, 0.1, 1, 1, 1, -0.4, 0, 0.3));
  g.add(ico(0), '#b9a08a', mtx(0.38, 0.85, 0.37, 0.07, 0.07, 0.07));
  g.add(ico(0), '#b9a08a', mtx(-0.4, 0.88, 0.3, 0.07, 0.07, 0.07));
  // Stab
  g.add(cyl(0.03, 0.035, 2.0, 5), '#4a3820', mtx(0.38, 1.0, 0.37));
  g.add(cyl(0.06, 0.04, 0.08, 6), '#9a7a36', mtx(0.38, 1.98, 0.37));
  const body = new T.Mesh(tr.g(g.build()), mkMat(tr, {}));
  body.castShadow = !!opts.shadows;
  // Kugeln: 0-3 Elemente, 4 Stab-Kugel, 5-6 Augen
  const orbGeo = tr.g(new T.IcosahedronGeometry(1, 0));
  const orbs = new T.InstancedMesh(orbGeo, tr.m(new T.MeshBasicMaterial({ color: '#ffffff' })), 7);
  orbs.instanceMatrix.setUsage(T.DynamicDrawUsage); orbs.frustumCulled = false;
  const cols = [ELEMENT_COLORS.feuer, ELEMENT_COLORS.wasser, ELEMENT_COLORS.erde, ELEMENT_COLORS.luft, '#d8c8ff', '#e8e6ff', '#e8e6ff'];
  cols.forEach((c, i) => orbs.setColorAt(i, new T.Color(c)));
  // Boden-Ring in vier Farben (Viertelbögen)
  const rg = new GB(rnd), ringCols = [ELEMENT_COLORS.feuer, ELEMENT_COLORS.erde, ELEMENT_COLORS.wasser, ELEMENT_COLORS.luft];
  const rs = lite ? 5 : 8;
  ringCols.forEach((c, i) => rg.add(new T.RingGeometry(0.78, 0.9, rs, 1, i * Math.PI / 2 + 0.12, Math.PI / 2 - 0.24).rotateX(-Math.PI / 2), c, null, 0));
  const ringMat = tr.m(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }));
  const ring = new T.Mesh(tr.g(rg.build()), ringMat); ring.position.y = 0.05; ring.renderOrder = 1;

  const group = new T.Group(); group.name = 'magic_eric';
  const rig = new T.Group(); rig.add(body); group.add(rig, orbs); if (!lite) group.add(ring); // lite: ohne Boden-Ring (ein Draw Call weniger)
  markHarmless(group, 'magic_eric');
  group.userData.interact = 'eric';
  const R = opts.interactRadius ?? 3, o = opts;
  const eric = {
    group, attackable: false, interactable: true, parentYaw: 0, baseYaw: opts.baseYaw ?? 0, time: 0, near: false, stats: null,
    interactItem: null,
    /** Pro Frame. player = {x,z} (Weltkoordinaten) optional; Eric dreht sich dann langsam zum Spieler. */
    update(dt, player) {
      eric.time += dt; const t = eric.time;
      rig.scale.set(1, 1 + Math.sin(t * 1.7) * 0.008, 1);
      // Blickrichtung
      let wantYaw = eric.baseYaw;
      if (player) {
        const p = group.getWorldPosition(_v), dx = player.x - p.x, dz = player.z - p.z;
        if (Math.hypot(dx, dz) < 14) { const wy = Math.atan2(dx, dz) - eric.parentYaw; wantYaw = eric.baseYaw + Math.max(-1.2, Math.min(1.2, angDiff(eric.baseYaw, wy))); }
      }
      group.rotation.y += angDiff(group.rotation.y, wantYaw) * Math.min(1, dt * 3);
      const m = _m, q = _q, s = _s, pos = _p, e = _e;
      for (let i = 0; i < 4; i++) {
        const a = t * 0.8 + i * Math.PI / 2, r = 0.62 + Math.sin(t * 1.3 + i) * 0.04, y = 1.2 + Math.sin(t * 1.9 + i * 1.7) * 0.12;
        pos.set(Math.cos(a) * r, y, Math.sin(a) * r); s.setScalar(0.07 + (lite ? 0 : 0.01 * Math.sin(t * 3 + i)));
        m.compose(pos, q.identity(), s); orbs.setMatrixAt(i, m);
      }
      pos.set(0.38, 2.1 + Math.sin(t * 2.2) * 0.02, 0.37); s.setScalar(0.1 + Math.sin(t * 2.6) * 0.012); m.compose(pos, q.identity(), s); orbs.setMatrixAt(4, m);
      s.setScalar(0.026); pos.set(0.06, 1.6, 0.235); m.compose(pos, q.identity(), s); orbs.setMatrixAt(5, m);
      pos.set(-0.06, 1.6, 0.235); m.compose(pos, q.identity(), s); orbs.setMatrixAt(6, m);
      orbs.instanceMatrix.needsUpdate = true;
      ring.rotation.y = t * 0.25; ringMat.opacity = 0.5 + Math.sin(t * 1.4) * 0.08;
      if (player) {
        const p = group.getWorldPosition(_v), d = Math.hypot(player.x - p.x, player.z - p.z);
        if (d < R && !eric.near) { eric.near = true; o.onEricNear && o.onEricNear(eric); } else if (d > R + 0.8 && eric.near) { eric.near = false; o.onEricFar && o.onEricFar(eric); }
        eric.distToPlayer = d;
      }
    },
    /** E-Taste / Tippen: löst onEricInteract() aus (wenn in Reichweite oder force). */
    interact(force = false) {
      if (!eric.interactable) return false;
      if (!force && !(eric.distToPlayer <= R + 0.5)) return false;
      o.onEricInteract && o.onEricInteract(eric); return true;
    },
    dispose() { if (group.parent) group.parent.remove(group); tr.dispose(); },
  };
  eric.interactItem = { id: 'orden_eric', type: 'npc', object: group, radius: R, pickHeight: 1.4, label: o.label || 'Magic Eric ansprechen', enabled: () => eric.interactable, onInteract: () => { o.onEricInteract && o.onEricInteract(eric); } };
  eric.registerInteractions = (sys) => sys.register(eric.interactItem);
  eric.update(0);
  eric.stats = countStats(group);
  return eric;
}
let _v = null, _m = null, _q = null, _s = null, _p = null, _e = null;
function lazyTemps() { if (!_v) { _v = new T.Vector3(); _m = new T.Matrix4(); _q = new T.Quaternion(); _s = new T.Vector3(); _p = new T.Vector3(); _e = new T.Euler(); } }

// ================================================================= Schwarze Hütte
const HUT = { W: 5.2, D: 4.4, H: 2.3, RH: 1.4 };

/**
 * Schwarze Hütte im Wald mit Bäumen, Fenster-Licht und Magic Eric.
 *
 * @param {THREE.Scene|THREE.Object3D} scene
 * @param {{x:number,z:number, heightFn?:(x,z)=>number, lite?:boolean, facing?:number, seed?:number, shadows?:boolean,
 *          eric?:boolean, windowLight?:boolean, onEricInteract?:Function, THREE?:object}} opts
 *   facing: Drehung um y (Bogenmaß); 0 = Tür zeigt nach +z (Süden).
 * @returns {{group, colliders, circles, pois, poisById, eric, wolfStop, interactItems, clearing, update, stats, dispose}}
 */
export function buildOrdenHut(scene, opts = {}) {
  T = opts.THREE || THREE_DEFAULT; lazyTemps();
  const lite = !!opts.lite, seed = opts.seed ?? 31, rnd = mulberry(seed), hf = opts.heightFn || (() => 0);
  const X = opts.x ?? HUT_DEFAULT.x, Z = opts.z ?? HUT_DEFAULT.z, facing = opts.facing ?? 0;
  const { W, D, H, RH } = HUT;
  const tr = makeTracker();
  const cs = Math.cos(facing), sn = Math.sin(facing);
  const toW = (lx, lz) => [X + lx * cs + lz * sn, Z - lx * sn + lz * cs]; // lokal -> Welt (Drehung um y)
  const y0 = hf(X, Z);
  const group = new T.Group(); group.name = 'orden_huette'; group.position.set(X, y0, Z); group.rotation.y = facing;

  // ---- Hütte (statisch, ein Mesh) + Leuchtteile (ein Mesh)
  const gb = new GB(rnd), gl = new GB(rnd);
  const box = new T.BoxGeometry(1, 1, 1), ico0 = new T.IcosahedronGeometry(1, 0);
  const woods = ['#2b2420', '#342b25', '#272124', '#2f2520'];
  const plankRow = (axis, n, len, c0, z0, depth, y1) => { // Bretter einer Wand
    for (let i = 0; i < n; i++) {
      const w = len / n, p = c0 + (i + 0.5) * w, off = (i % 2 ? 0.014 : -0.014);
      const col = woods[Math.floor(rnd() * woods.length)], h = y1 - 0.04 + rnd() * 0.04;
      if (axis === 'x') gb.add(box, col, mtx(p, h / 2, z0 + off, w - 0.012, h, depth), 0.05); else gb.add(box, col, mtx(z0 + off, h / 2, p, depth, h, w - 0.012), 0.05);
    }
  };
  // Fundament (bis unter das Gelände) und Kern (sperrt Durchblick)
  gb.add(box, '#35353a', mtx(0, -0.3, 0, W + 0.4, 1.3, D + 0.4), 0.03);
  gb.add(box, '#1b1718', mtx(0, H / 2, 0, W - 0.1, H, D - 0.1), 0);
  if (lite) {
    for (const [x, z, sx, sz] of [[0, D / 2, W, 0.2], [0, -D / 2, W, 0.2], [W / 2, 0, 0.2, D], [-W / 2, 0, 0.2, D]]) gb.add(box, woods[Math.floor(rnd() * 3)], mtx(x, H / 2, z, sx, H, sz));
    for (let i = 0; i < 6; i++) gb.add(box, '#100d0c', mtx(-W / 2 + (i + 0.5) * W / 6, H / 2, D / 2 + 0.105, 0.05, H, 0.02), 0);
  } else {
    plankRow('x', 10, W, -W / 2, D / 2, 0.2, H); plankRow('x', 10, W, -W / 2, -D / 2, 0.2, H);
    plankRow('z', 9, D, -D / 2, W / 2, 0.2, H); plankRow('z', 9, D, -D / 2, -W / 2, 0.2, H);
  }
  // Eckpfosten und Schwelle
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) gb.add(box, '#0f0c0b', mtx(sx * (W / 2 + 0.02), H / 2 + 0.05, sz * (D / 2 + 0.02), 0.26, H + 0.1, 0.26), 0.02);
  gb.add(box, '#0f0c0b', mtx(0, H + 0.04, D / 2 + 0.02, W + 0.3, 0.14, 0.3), 0.02);
  gb.add(box, '#0f0c0b', mtx(0, H + 0.04, -D / 2 - 0.02, W + 0.3, 0.14, 0.3), 0.02);
  // Giebel (Dreieck, extrudiert) vorne und hinten
  const shape = new T.Shape(); shape.moveTo(-W / 2 - 0.1, 0); shape.lineTo(W / 2 + 0.1, 0); shape.lineTo(0, RH + 0.06); shape.closePath();
  const gable = new T.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
  gb.add(gable, '#1a1614', mtx(0, H, D / 2 - 0.1), 0.02); gb.add(gable, '#1a1614', mtx(0, H, -D / 2 - 0.1), 0.02);
  if (!lite) for (let i = -3; i <= 3; i++) { // Bretterfugen im Giebel
    const hh = (RH + 0.06) * (1 - Math.abs(i) * 0.3 / (W / 2 + 0.1)); if (hh > 0.1) gb.add(box, '#0d0b0a', mtx(i * 0.3, H + hh / 2, D / 2 + 0.105, 0.03, hh, 0.012), 0);
  }
  // Dach: zwei Hälften aus je 6 Schindelreihen (Firstrichtung z); Schräge von der Traufe (x = ±halfSpan) zum First (x = 0)
  const ov = 0.45, halfSpan = W / 2 + ov, ang = Math.atan2(RH + 0.04, halfSpan), L = Math.hypot(RH + 0.04, halfSpan) + 0.08;
  const rows = lite ? 3 : 6;
  for (const s of [-1, 1]) {
    const ex = s * halfSpan, ey = H - 0.04, dxs = -s * Math.cos(ang), dys = Math.sin(ang), nx = s * Math.sin(ang), ny = Math.cos(ang);
    for (let k = 0; k < rows; k++) {
      const l = L / rows, d0 = (k + 0.5) * l, up = 0.06 + (k % 2) * 0.012;
      gb.add(box, k % 2 ? '#13171a' : '#1b2024', mtx(ex + dxs * d0 + nx * up, ey + dys * d0 + ny * up, 0, l + 0.02, 0.12, D + 0.9, 0, 0, -s * ang), 0.03);
    }
  }
  gb.add(box, '#0c0f10', mtx(0, H + RH + 0.1, 0, 0.22, 0.22, D + 0.95, 0, 0, Math.PI / 4), 0.02); // Firstbalken
  // Schornstein
  gb.add(box, '#3b3b42', mtx(-1.55, H + RH * 0.5 + 0.5, -0.9, 0.55, RH + 1.4, 0.55), 0.04);
  gb.add(box, '#2a2a30', mtx(-1.55, H + RH + 1.22, -0.9, 0.72, 0.1, 0.72), 0.03);
  // Tür (Rahmen, Blatt, Beschläge, Stufe) – warmes Braun, damit sie sich von den schwarzen Wänden abhebt
  const dz = D / 2 + 0.1;
  gb.add(box, '#0b0908', mtx(-0.58, 1.0, dz, 0.14, 2.05, 0.2)); gb.add(box, '#0b0908', mtx(0.58, 1.0, dz, 0.14, 2.05, 0.2)); gb.add(box, '#0b0908', mtx(0, 2.07, dz, 1.3, 0.16, 0.2));
  gb.add(box, '#5a3f28', mtx(0, 0.97, dz + 0.01, 1.02, 1.94, 0.08), 0.02);
  for (const x of [-0.3, 0, 0.3]) gb.add(box, '#43301f', mtx(x, 0.97, dz + 0.055, 0.02, 1.9, 0.02), 0);
  gb.add(box, '#16171a', mtx(0, 0.45, dz + 0.06, 1.04, 0.09, 0.03), 0); gb.add(box, '#16171a', mtx(0, 1.55, dz + 0.06, 1.04, 0.09, 0.03), 0);
  gb.add(ico0, '#9a9aa2', mtx(0.38, 1.0, dz + 0.1, 0.05, 0.05, 0.04), 0);
  gb.add(box, '#4a4a50', mtx(0, 0.07, D / 2 + 0.55, 1.5, 0.2, 0.7), 0.04);
  // Fenster (vorne rechts neben der Tür, Seite Ost): Rahmen + Läden; Scheibe im Leuchtmesh
  const frameWin = (F) => {
    const A = (g, c, m) => gb.add(g, c, F.clone().multiply(m), 0);
    A(box, '#0b0908', mtx(0, 0, 0.01, 0.9, 0.8, 0.07)); A(box, '#0b0908', mtx(0, 0, 0.05, 0.06, 0.66, 0.05)); A(box, '#0b0908', mtx(0, 0, 0.05, 0.76, 0.06, 0.05));
    A(box, '#2b2118', mtx(-0.58, 0, 0.04, 0.3, 0.7, 0.05)); A(box, '#2b2118', mtx(0.58, 0, 0.04, 0.3, 0.7, 0.05));
    gl.add(box, '#d99a52', F.clone().multiply(mtx(0, 0, 0.045, 0.66, 0.58, 0.02)), 0);
  };
  frameWin(mtx(1.6, 1.35, D / 2 + 0.1));
  frameWin(mtx(W / 2 + 0.1, 1.35, 0.4, 1, 1, 1, 0, Math.PI / 2, 0));
  // Zeichen über der Tür: vier kleine Lichtpunkte in den Farben der Elemente
  [ELEMENT_COLORS.feuer, ELEMENT_COLORS.wasser, ELEMENT_COLORS.erde, ELEMENT_COLORS.luft].forEach((c, i) => {
    gl.add(ico0, c, mtx(-0.27 + i * 0.18, H + 0.55, D / 2 + 0.13, 0.055, 0.055, 0.04), 0);
  });
  gb.add(box, '#0b0908', mtx(0, H + 0.55, D / 2 + 0.115, 0.95, 0.2, 0.03), 0);
  // Laterne am Pfosten links der Tür
  gb.add(box, '#2b2118', mtx(-1.15, 1.05, D / 2 + 0.95, 0.09, 2.1, 0.09), 0.02); gb.add(box, '#2b2118', mtx(-1.15, 1.95, D / 2 + 0.75, 0.07, 0.07, 0.4), 0);
  gl.add(box, '#ffc070', mtx(-1.15, 1.76, D / 2 + 0.58, 0.18, 0.24, 0.18), 0);
  // Brennholz an der Westwand
  const logsN = lite ? [3, 2] : [4, 3, 2];
  const logG = new T.CylinderGeometry(0.11, 0.11, 1.7, lite ? 5 : 6);
  logsN.forEach((n, row) => { for (let i = 0; i < n; i++) gb.add(logG, '#3f2d20', mtx(-W / 2 - 0.45 + (i - (n - 1) / 2) * 0.23, 0.12 + row * 0.2, -0.6, 1, 1, 1, Math.PI / 2, 0, 0), 0.08); });
  // Lichtung: dunkler Boden, Trittsteine, Felsen
  const disc = new T.CircleGeometry(1, lite ? 14 : 24).rotateX(-Math.PI / 2);
  gb.add(disc, '#3b3327', mtx(0, 0.045, D / 2 + 1.2, 5.6, 1, 6.2), 0.02);
  const stoneN = lite ? 5 : 8;
  for (let i = 0; i < stoneN; i++) gb.add(ico0, '#55555c', mtx((rnd() - 0.5) * 0.5, 0.05, D / 2 + 1.2 + i * 0.85, 0.42, 0.07, 0.3, 0, rnd() * 3, 0), 0.06);
  for (let i = 0; i < (lite ? 3 : 7); i++) { const a = rnd() * 6.283, r = 5.5 + rnd() * 3.5, k = 0.28 + rnd() * 0.3; gb.add(ico0, '#4a4a50', mtx(Math.cos(a) * r, 0.1, Math.sin(a) * r + 1.5, k * 1.4, k, k * 1.2, rnd(), rnd() * 6, 0), 0.08); }

  const hutMat = mkMat(tr, {}), glowMat = tr.m(new T.MeshBasicMaterial({ vertexColors: true }));
  const hutMesh = new T.Mesh(tr.g(gb.build()), hutMat); hutMesh.name = 'orden_huette_koerper';
  const glowMesh = new T.Mesh(tr.g(gl.build()), glowMat); glowMesh.name = 'orden_huette_licht';
  hutMesh.castShadow = hutMesh.receiveShadow = !!opts.shadows && !lite;
  group.add(hutMesh, glowMesh);

  // ---- Wolf-Halt und POIs (lokal -> Welt)
  const colliders = [];
  const poiList = [];
  const addPoi = (id, type, lx, lz, r, de, extra = {}) => { const [wx, wz] = toW(lx, lz); poiList.push({ id, type, x: wx, z: wz, y: hf(wx, wz), radius: r, r, label_de: de, ...extra }); return poiList[poiList.length - 1]; };
  addPoi('orden_hut', 'landmark', 0, 0.8, 9, 'Schwarze Hütte', { rotationY: facing });
  addPoi('orden_door', 'door', 0, D / 2 + 0.9, 1.4, 'Hüttentür');
  const ericLocal = { x: -2.5, z: D / 2 + 2.3 };
  addPoi('orden_npc', 'npc', ericLocal.x, ericLocal.z, 2.4, 'Magic Eric', { npc: 'magic_eric' });
  addPoi('orden_wolf_stop', 'wolf_stop', 1.7, D / 2 + 5.6, 1.6, 'Halteplatz des Wolfs');
  const [hx, hz] = toW(0, 0);
  colliders.push({ type: 'box', id: 'orden_hut_body', x: hx, z: hz, hx: W / 2 + 0.25, hz: D / 2 + 0.25, rot: facing });
  { const [lx, lz] = toW(-W / 2 - 0.45, -0.6); colliders.push({ type: 'box', id: 'orden_holz', x: lx, z: lz, hx: 0.4, hz: 0.9, rot: facing }); }

  // ---- Bäume (Instanzen): Fichten-ähnlich, dunkel; Lücke vor der Tür für den Weg
  const treeParts = new GB(mulberry(5));
  const ts = lite ? 5 : 6, cone = (r, h) => new T.ConeGeometry(r, h, ts, 1, true);
  treeParts.add(new T.CylinderGeometry(0.13, 0.2, 1.5, 5), '#3a2a1f', mtx(0, 0.75, 0), 0);
  const tiers = lite ? [[1.5, 2.6, 1.3], [0.95, 2.2, 3.1]] : [[1.55, 2.2, 1.2], [1.2, 2.0, 2.4], [0.85, 1.8, 3.5], [0.5, 1.5, 4.5]];
  tiers.forEach(([r, h, y], i) => treeParts.add(cone(r, h), i % 2 ? '#24473a' : '#1b392e', mtx(0, y + h / 2, 0), 0));
  const treeGeo = tr.g(treeParts.build());
  const spots = [], minGap = 3.6, nTree = opts.treeCount ?? (lite ? 10 : 22);
  let guard = 0;
  while (spots.length < nTree && guard++ < 400) {
    const a = rnd() * 6.283, r = 8.5 + rnd() * 14, lx = Math.cos(a) * r, lz = Math.sin(a) * r + 1.2;
    if (lz > D / 2 + 1.5 && Math.abs(lx) < 4.5 + (lz - D / 2) * 0.35) continue; // Weg vor der Tür frei
    if (Math.hypot(lx - 1.7, lz - (D / 2 + 5.6)) < 3.2 || Math.hypot(lx - ericLocal.x, lz - ericLocal.z) < 3.5) continue;
    if (spots.some((s) => Math.hypot(s.lx - lx, s.lz - lz) < minGap)) continue;
    spots.push({ lx, lz, s: 0.85 + rnd() * 0.7, ry: rnd() * 6.283 });
  }
  const trees = new T.InstancedMesh(treeGeo, mkMat(tr, {}), spots.length); trees.name = 'orden_baeume';
  const col = new T.Color(), m4 = new T.Matrix4();
  spots.forEach((s, i) => {
    const [wx, wz] = toW(s.lx, s.lz), ly = hf(wx, wz) - y0 - 0.12;
    m4.compose(new T.Vector3(s.lx, ly, s.lz), new T.Quaternion().setFromEuler(new T.Euler(0, s.ry, 0)), new T.Vector3(s.s, s.s * (0.9 + rnd() * 0.3), s.s));
    trees.setMatrixAt(i, m4); const k = 0.82 + rnd() * 0.36; trees.setColorAt(i, col.setRGB(k, k * (0.96 + rnd() * 0.08), k));
    colliders.push({ type: 'circle', id: 'orden_baum_' + i, x: wx, z: wz, r: 0.45 * s.s });
  });
  trees.instanceMatrix.needsUpdate = true; if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
  trees.computeBoundingSphere(); trees.castShadow = !!opts.shadows && !lite;
  group.add(trees);
  // Unterholz: flache dunkle Büsche
  const nBush = lite ? 6 : 16;
  const bushG = tr.g(new T.IcosahedronGeometry(1, 0)); bushG.scale(0.6, 0.4, 0.6);
  const bushMat = tr.m(new T.MeshLambertMaterial({ color: '#2a4a33', flatShading: true }));
  const bushes = new T.InstancedMesh(bushG, bushMat, nBush); bushes.name = 'orden_buesche';
  for (let i = 0, n = 0; n < nBush && i < 200; i++) {
    const a = rnd() * 6.283, r = 5.5 + rnd() * 12, lx = Math.cos(a) * r, lz = Math.sin(a) * r + 1.2;
    if (lz > D / 2 + 1.5 && Math.abs(lx) < 4.5) continue;
    const [wx, wz] = toW(lx, lz), sc = 0.7 + rnd() * 0.9;
    m4.compose(new T.Vector3(lx, hf(wx, wz) - y0 + 0.15, lz), new T.Quaternion().setFromEuler(new T.Euler(0, rnd() * 6, 0)), new T.Vector3(sc, sc, sc)); bushes.setMatrixAt(n++, m4);
  }
  bushes.instanceMatrix.needsUpdate = true; bushes.computeBoundingSphere();
  group.add(bushes);

  // ---- Magic Eric
  let eric = null;
  if (opts.eric !== false) {
    eric = buildMagicEric({ lite, shadows: opts.shadows, onEricInteract: opts.onEricInteract, onEricNear: opts.onEricNear, onEricFar: opts.onEricFar, interactRadius: opts.ericRadius ?? 3, baseYaw: 0.35, THREE: opts.THREE });
    eric.parentYaw = facing; eric.group.position.set(ericLocal.x, hf(...toW(ericLocal.x, ericLocal.z)) - y0, ericLocal.z); eric.group.rotation.y = eric.baseYaw;
    group.add(eric.group);
  }

  // ---- Fensterlicht (nur Vollversion; lite nutzt nur die Leuchtfarben)
  let light = null;
  if ((opts.windowLight ?? !lite) && !lite) {
    light = new T.PointLight('#ffb26b', 1.6, 11, 2); light.position.set(1.6, 1.4, D / 2 + 0.9); group.add(light);
  }
  scene.add(group);

  const clearing = { x: X, z: Z, y: y0, r: 11 };
  const poisById = Object.fromEntries(poiList.map((p) => [p.id, p]));
  const wolfStop = { x: poisById.orden_wolf_stop.x, z: poisById.orden_wolf_stop.z };
  let time = 0;
  const hut = {
    group, colliders, circles: collidersToCircles(colliders), pois: poiList, poisById, eric, wolfStop, clearing, facing,
    /** Beschreibung für den Kartenmarker (id passt zu { revealMapMarker: 'eric_hut' } im Wolf-Dialog). */
    marker: { id: 'eric_hut', type: 'hut', x: poisById.orden_hut.x, z: poisById.orden_hut.z, label_de: 'Schwarze Hütte', poi: 'orden_hut' },
    interactItems: eric ? [eric.interactItem] : [],
    /** Pro Frame: Eric, Fensterflackern. player = {x,z}. */
    update(dt, player) {
      time += dt; if (eric) eric.update(dt, player);
      if (light) light.intensity = 1.5 + Math.sin(time * 7.1) * 0.12 + Math.sin(time * 12.7 + 1) * 0.07;
    },
    flatten: (h, x, z) => flattenHeight(h, x, z, clearing),
    stats: null,
    dispose() { if (eric) eric.dispose(); if (light) group.remove(light); if (group.parent) group.parent.remove(group); tr.dispose(); box.dispose(); ico0.dispose(); },
  };
  hut.stats = { ...countStats(group), lite, colliders: colliders.length, pois: poiList.length, trees: spots.length };
  return hut;
}

/**
 * Fertige Spiel-Hooks für createDialog({ hooks }) des Dialog-Moduls (hooks.revealMapMarker usw.).
 *   revealMapMarker: { revealMapMarker: 'eric_hut' } → addMarker(hut.marker) (Karte des Spiels) und, wenn leadWolf, läuft der Wolf zur Hütte.
 *   enterOverviewMode / exitOverviewMode werden nur weitergereicht (Vogelperspektive ist NICHT Teil dieses Moduls).
 * @param {{hut:object, wolves?:object, addMarker?:(marker)=>void, leadWolf?:boolean, onWolfArrived?:Function, enterOverviewMode?:Function, exitOverviewMode?:Function}} o
 */
export function createOrdenHooks(o) {
  const { hut, wolves } = o, hooks = {};
  hooks.revealMapMarker = (e) => {
    const id = typeof e === 'string' ? e : e && e.revealMapMarker;
    if (id !== hut.marker.id) return false;
    if (o.addMarker) o.addMarker(hut.marker);
    if (o.leadWolf !== false && wolves && wolves.wolf) wolves.wolfLeadTo(hut.wolfStop, { onArrive: o.onWolfArrived });
    return true;
  };
  if (o.enterOverviewMode) hooks.enterOverviewMode = o.enterOverviewMode;
  if (o.exitOverviewMode) hooks.exitOverviewMode = o.exitOverviewMode;
  return hooks;
}

// Hilfsfunktion für Tests: Wolf-Teile ohne Szene zählen
export function wolfStats(opts = {}) {
  T = opts.THREE || THREE_DEFAULT; lazyTemps();
  const tmp = new T.Group(); const w = new WhiteWolf(tmp, { lite: !!opts.lite, heightFn: () => 0 });
  const s = countStats(w.group); w.dispose(); return s;
}
