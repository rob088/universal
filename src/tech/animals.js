// Tiere V2.1: Rehe, Hasen, Krähen (CC0-Modelle mit Animationen, models/v21/). Laufen umher, fliehen, werden gejagt, kommen wieder.
import * as THREE from 'three';
import * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';
import { loadModel } from './assets.js';
import { istLand, naechstesLand } from '../world/antike-wandel.js';

export const KINDS = {
  reh:    { model: 'reh',    label: 'Reh',    scale: 1.15, walk: 1.2, flee: 7.5, anims: { idle: 'idle', eat: 'graze', walk: 'walk', flee: 'trot' }, loot: { fell: 2 }, r: 0.9, y: 0.75 },
  hase:   { model: 'hase',   label: 'Hase',   scale: 1.6,  walk: 1.6, flee: 8.5, anims: { idle: 'idle', eat: 'idle', walk: 'hop', flee: 'hop' }, loot: { fell: 1 }, r: 0.55, y: 0.3 },
  kraehe: { model: 'kraehe', label: 'Krähe',  scale: 1.0,  walk: 0.8, flee: 9,   anims: { idle: 'idle', eat: 'peck', walk: 'idle', flee: 'fly', fly: 'fly' }, loot: { federn: 2 }, r: 0.6, y: 0.25, bird: true },
};

export class AnimalSystem {
  /** @param kit GameKit @param {{counts?:{reh:number,hase:number,kraehe:number}, onLoot?:Function}} o */
  constructor(kit, o = {}) {
    this.kit = kit; this.list = []; this.o = o; this.ready = false;
    const lite = kit.Q && kit.Q.lite;
    this.counts = o.counts || (lite ? { reh: 6, hase: 8, kraehe: 6 } : { reh: 10, hase: 12, kraehe: 10 });
    this.load().catch((e) => console.warn('Tiere nicht geladen', e));
  }
  spot(kind) {
    const T = this.kit.terrain, Z = T.zones, r = Math.random;
    // Rehe: Jagdgebiet + Waldrand; Hasen: Wiesen rund ums Dorf und im Jagdgebiet; Krähen: überall, gern am Dorf
    // Antike-Gelände ohne Dorf/Jagdgebiet/Wald: vorhandene Zonen nehmen (Stadt, Olivenhain, Küste)
    const dorf = Z.village || Z.city || Z.landing || { x: 0, z: 0, r: 40 }, jagd = Z.hunting || Z.olives || dorf, wald = Z.forest || Z.coast || dorf;
    const centers = kind === 'reh' ? [jagd, jagd, wald] : kind === 'hase' ? [jagd, dorf, { x: dorf.x + 40, z: dorf.z - 30, r: 40 }] : [dorf, jagd, wald];
    for (let i = 0; i < 20; i++) {
      const c = centers[(r() * centers.length) | 0], a = r() * 6.283, d = (0.35 + r() * 0.75) * (c.r || 40) * (kind === 'hase' && c === Z.village ? 1.8 : 1);
      const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
      if (T.inZone(x, z, 'village', 0.6) || T.inZone(x, z, 'station', 1.2)) continue;
      if (Math.abs(x) > T.half - 20 || Math.abs(z) > T.half - 20 || T.getHeightAt(x, z) > 25) continue;
      if (!istLand(this.kit, x, z)) continue; // nicht im See (Erde) bzw. im Meer (nach dem Wandel)
      return { x, z };
    }
    // Notfall: nächster Landpunkt beim Jagdgebiet
    const J = Z.hunting || Z.olives || Z.city || { x: 0, z: 0 };
    return naechstesLand(this.kit, J.x, J.z) || { x: J.x, z: J.z };
  }
  /** Ziel im Umkreis um home, das an Land liegt (sonst home, falls an Land, sonst nächster Landpunkt). */
  landZiel(a, ang, d) {
    for (let k = 0; k < 6; k++) {
      const x = a.home.x + Math.cos(ang + k * 1.0472) * d, z = a.home.z + Math.sin(ang + k * 1.0472) * d;
      if (istLand(this.kit, x, z)) return { x, z };
    }
    if (istLand(this.kit, a.home.x, a.home.z)) return { ...a.home };
    return naechstesLand(this.kit, a.g.position.x, a.g.position.z);
  }
  /** Steht das Tier im Wasser (z. B. nach dem Wandel ist aus Wiese Meer geworden): zurück an Land laufen, bevorzugt zum Heimatplatz. */
  zurueckAnLand(a) {
    const P = a.g.position;
    if (istLand(this.kit, P.x, P.z)) { a.wasser = false; if (!istLand(this.kit, a.home.x, a.home.z)) a.home = { x: P.x, z: P.z }; return false; }
    if (!a.wasser || !a.rueck || !istLand(this.kit, a.rueck.x, a.rueck.z)) {
      a.rueck = istLand(this.kit, a.home.x, a.home.z) ? { ...a.home } : naechstesLand(this.kit, P.x, P.z);
    }
    a.wasser = true;
    if (a.rueck && Math.hypot(a.rueck.x - P.x, a.rueck.z - P.z) < 0.8) { P.x = a.rueck.x; P.z = a.rueck.z; a.target = null; a.wasser = false; return false; } // letzter Schritt an Land
    if (a.rueck) { a.target = { ...a.rueck }; a.state = 'gehen'; a.t = Math.max(a.t, 2); }
    return true;
  }
  nearVillage() {
    const T = this.kit.terrain, V = T.zones && T.zones.village, r = Math.random;
    if (!V) return this.spot('hase'); // Antike-Gelände ohne Dorf-Zone
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.283, d = 40 + r() * 26, x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d;
      if (Math.abs(x) > T.half - 25 || Math.abs(z) > T.half - 25 || T.getHeightAt(x, z) > 14 || Math.hypot(x - 45, z - 40) < 32 || T.inZone(x, z, 'station', 1.2)) continue;
      return { x, z };
    }
    return this.spot('hase');
  }
  async load() {
    const gl = {}; for (const k of Object.keys(KINDS)) gl[k] = await loadModel(KINDS[k].model);
    for (const [kind, n] of Object.entries(this.counts)) for (let i = 0; i < n; i++) this.spawn(kind, gl[kind], i);
    this.ready = true;
  }
  spawn(kind, gltf, i) {
    const K = KINDS[kind]; const root = SkeletonUtils.clone(gltf.scene); root.scale.setScalar(K.scale);
    root.traverse((m) => { if (m.isMesh) { m.castShadow = !(this.kit.Q && this.kit.Q.lite); m.frustumCulled = false; } });
    const g = new THREE.Group(); g.add(root); this.kit.scene.add(g);
    const mixer = new THREE.AnimationMixer(root); const acts = {};
    for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c);
    const p = (i < 3 && (kind === 'reh' || kind === 'hase')) ? this.nearVillage() : this.spot(kind); // V4: ein paar Tiere nah am Dorf, damit die Jagd gleich beginnt
    const a = { id: kind + i, kind, K, g, root, mixer, acts, cur: null, alive: true, looted: false, state: 'idle', t: Math.random() * 4, home: { ...p }, target: null, fly: 0, flyT: 0, phase: Math.random() * 6 };
    g.position.set(p.x, this.kit.terrain.getHeightAt(p.x, p.z), p.z); g.rotation.y = Math.random() * 6.283;
    this.play(a, 'idle'); mixer.update(Math.random() * 3);
    this.list.push(a);
    this.kit.bow.addTarget({ id: a.id, object: g, radius: K.r * 1.6, offsetY: K.y * K.scale, onHit: () => this.kill(a) });
    this.kit.interact.register({ id: a.id, type: 'tier', object: g, radius: 2.8, pickHeight: K.y, label: () => `Beute nehmen (${K.label})`, enabled: () => !a.alive && !a.looted, onInteract: () => this.loot(a) });
    return a;
  }
  play(a, logical, fade = 0.25) {
    const name = a.K.anims[logical] || logical; const act = a.acts[name]; if (!act || a.cur === name) return;
    const prev = a.cur && a.acts[a.cur]; act.reset().play(); if (prev) prev.crossFadeTo(act, fade, false); a.cur = name;
  }
  kill(a) {
    if (!a.alive) return; a.alive = false; a.state = 'tot'; a.fly = 0; a.deadT = 0;
    this.kit.toast(`Treffer! ${a.K.label} – tippe darauf für die Beute.`);
    this.kit.events.emit('animalHit', a);
    // in der Nähe: andere fliehen
    for (const b of this.list) if (b !== a && b.alive && b.g.position.distanceTo(a.g.position) < 18) this.scare(b, a.g.position);
  }
  loot(a) {
    if (a.alive || a.looted) return; a.looted = true; a.g.visible = false;
    const items = { ...a.K.loot }; this.o.onLoot && this.o.onLoot(items, a);
    setTimeout(() => this.respawn(a), 45000);
  }
  respawn(a) {
    const p = this.spot(a.kind); a.home = { ...p }; a.g.position.set(p.x, this.kit.terrain.getHeightAt(p.x, p.z), p.z);
    a.alive = true; a.looted = false; a.state = 'idle'; a.g.visible = true; a.root.rotation.set(0, 0, 0); a.root.position.set(0, 0, 0); a.cur = null; this.play(a, 'idle', 0);
  }
  scare(a, from) {
    const dx = a.g.position.x - from.x, dz = a.g.position.z - from.z, d = Math.hypot(dx, dz) || 1;
    a.state = 'flucht'; a.t = 3 + Math.random() * 2;
    // Fluchtziel: geradeaus weg, sonst seitlich gedreht, damit es nicht im Wasser liegt
    a.target = null;
    for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.2, -2.2]) {
      const base = Math.atan2(dz, dx) + off, tx = a.g.position.x + Math.cos(base) * 28, tz = a.g.position.z + Math.sin(base) * 28;
      if (istLand(this.kit, tx, tz)) { a.target = { x: tx, z: tz }; break; }
    }
    if (!a.target) a.target = this.landZiel(a, Math.atan2(dz, dx), 14);
    if (a.K.bird) { a.fly = Math.max(a.fly, 0.01); }
  }
  /** nächstes lebendes Tier nahe einem Bildschirmpunkt (für den Bogen-Modus). */
  pickScreen(x, y, camera, maxPx = 70, maxDist = 75) {
    let best = null, bs = maxPx; const v = new THREE.Vector3(), pp = this.kit.player.position;
    for (const a of this.list) {
      if (!a.alive || !a.g.visible) continue; if (a.g.position.distanceTo(pp) > maxDist) continue;
      v.copy(a.g.position); v.y += a.K.y * a.K.scale; v.project(camera); if (v.z > 1) continue;
      const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight, d = Math.hypot(sx - x, sy - y);
      if (d < bs) { bs = d; best = a; }
    }
    return best;
  }
  nearestAlive(pos, maxDist = 60, dirFilter = null) {
    let best = null, bd = maxDist;
    for (const a of this.list) { if (!a.alive || !a.g.visible) continue; const d = a.g.position.distanceTo(pos); if (d >= bd) continue;
      if (dirFilter) { const dx = a.g.position.x - pos.x, dz = a.g.position.z - pos.z; if ((dx * dirFilter.x + dz * dirFilter.z) / (Math.hypot(dx, dz) || 1) < 0.5) continue; }
      bd = d; best = a; }
    return best;
  }
  update(dt) {
    if (!this.ready) return;
    const T = this.kit.terrain, pp = this.kit.player.position;
    for (const a of this.list) {
      if (!a.g.visible) continue;
      const P = a.g.position, dist = P.distanceTo(pp);
      const animate = this.lodSet ? this.lodSet.has(this.list.indexOf(a)) && dist < 90 : dist < 90; // V6: LOD aus dem Welt-Worker
      if (!a.alive) {
        // fällt zur Seite und bleibt liegen; Vögel fallen herunter
        a.deadT += dt; a.root.rotation.z = Math.min(Math.PI / 2, a.deadT * 5);
        const gy = T.getHeightAt(P.x, P.z); if (P.y > gy) P.y = Math.max(gy, P.y - dt * 9);
        if (a.cur && a.deadT < 0.5) a.mixer.update(dt * 0.3);
        continue;
      }
      if (this.frozen) { if (animate) a.mixer.update(dt); continue; }
      const imWasser = this.zurueckAnLand(a);
      a.t -= dt;
      if (!imWasser && dist < (a.K.bird ? 7 : 11) && a.state !== 'flucht') this.scare(a, pp);
      if (a.t <= 0 && !imWasser) {
        if (a.state === 'flucht') { a.state = 'idle'; a.target = null; }
        const r = Math.random();
        if (r < 0.45) { a.state = 'gehen'; const ang = Math.random() * 6.283, d = 4 + Math.random() * 10; a.target = this.landZiel(a, ang, d * 2); a.t = 4 + Math.random() * 5; }
        else if (r < 0.75) { a.state = 'fressen'; a.t = 3 + Math.random() * 4; }
        else { a.state = 'idle'; a.t = 2 + Math.random() * 3; }
        if (a.K.bird && Math.random() < 0.45) { a.state = 'gehen'; a.fly = Math.max(a.fly, 0.01); a.t = 6 + Math.random() * 6; const ang = Math.random() * 6.283; a.target = this.landZiel(a, ang, 30); }
      }
      let speed = 0;
      if (a.target && (a.state === 'gehen' || a.state === 'flucht')) {
        const dx = a.target.x - P.x, dz = a.target.z - P.z, d = Math.hypot(dx, dz);
        if (d < 0.6) { a.target = null; if (a.state === 'gehen') { a.state = 'idle'; a.t = 1 + Math.random() * 2; } }
        else {
          speed = a.state === 'flucht' ? a.K.flee : a.K.walk; if (a.fly > 0) speed = a.state === 'flucht' ? 11 : 6;
          const nx = P.x + (dx / d) * speed * dt, nz = P.z + (dz / d) * speed * dt; const lim = T.half - 16;
          if (Math.abs(nx) < lim && Math.abs(nz) < lim && (imWasser || istLand(this.kit, nx, nz))) { P.x = nx; P.z = nz; } else a.target = null;
          let want = Math.atan2(dx, dz), dr = want - a.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); a.g.rotation.y += dr * Math.min(1, dt * 6);
        }
      }
      const gy = T.getHeightAt(P.x, P.z);
      if (a.K.bird) {
        const wantFly = a.fly > 0 && (a.target || a.state === 'flucht');
        a.flyT += dt; const alt = wantFly ? 7 + Math.sin(a.flyT * 0.7 + a.phase) * 2.5 : 0;
        const y = gy + (P.y - gy) + (alt - (P.y - gy)) * Math.min(1, dt * 1.6); P.y = Math.max(gy, y);
        if (!wantFly && P.y - gy < 0.15) a.fly = 0;
        this.play(a, P.y - gy > 0.4 ? 'fly' : a.state === 'fressen' ? 'eat' : 'idle');
      } else {
        P.y = gy;
        this.play(a, speed > 3 ? 'flee' : speed > 0 ? 'walk' : a.state === 'fressen' ? 'eat' : 'idle');
        if (a.cur && a.acts[a.cur]) a.acts[a.cur].timeScale = speed > 0 ? Math.max(0.7, speed / (speed > 3 ? 3.2 : 1.2) * (a.kind === 'hase' ? 0.6 : 1)) : 1;
      }
      if (animate) a.mixer.update(dt);
    }
  }
}
