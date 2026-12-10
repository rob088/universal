// Spielerbewegung relativ zur Kamera, auf dem Gelände, mit Weltgrenze und gesperrten Gebieten.
import * as THREE from 'three';

export class PlayerController {
  /**
   * @param {THREE.Object3D} object Spielerfigur (Fußpunkt = object.position)
   * @param {{getHeightAt:Function, half:number}} terrain
   * @param {import('./camera.js').ThirdPersonCamera} cam
   */
  constructor(object, terrain, cam, o = {}) {
    this.object = object; this.terrain = terrain; this.cam = cam;
    this.walk = o.walk ?? 4.6; this.run = o.run ?? 8.5; this.turnSpeed = 12; this.margin = o.margin ?? 14;
    this.vel = new THREE.Vector3(); this.speed = 0; this.heading = object.rotation.y;
    this.blocked = []; // {x,z,r,id} Kreise, die nicht betreten werden können
    this.onBlocked = null; this.colliders = []; // {x,z,r} feste Hindernisse (z. B. Händlerstand)
    this._f = new THREE.Vector3(); this._r = new THREE.Vector3();
    this.goal = null; // {x,z,stop,run,follow,onArrive,onStuck}
    this._stuck = 0;
  }
  /**
   * Automatisch zu einem Punkt laufen (Tippen/Klicken, Halten, Interaktion). Tasten/Joystick brechen ab.
   * @param {number} x @param {number} z
   * @param {{stop?:number, run?:boolean, follow?:boolean, onArrive?:Function, onStuck?:Function}} o
   *   follow=true: Halten-Modus, kein Ankommen-Ereignis, Ziel wird laufend nachgeführt.
   */
  goTo(x, z, o = {}) { this.goal = { x, z, stop: o.stop ?? 0.35, run: !!o.run, follow: !!o.follow, onArrive: o.onArrive, onStuck: o.onStuck }; this._stuck = 0; this._last = null; }
  stop() { this.goal = null; }
  update(dt, move, sprint) {
    const f = this.cam.forward(this._f), r = this.cam.right(this._r);
    const dir = new THREE.Vector3().addScaledVector(f, move.y).addScaledVector(r, move.x);
    const p0 = this.object.position;
    if (dir.lengthSq() > 0.0001) this.goal = null; // Handsteuerung hat Vorrang
    else if (this.goal) {
      const g = this.goal, dx = g.x - p0.x, dz = g.z - p0.z, d = Math.hypot(dx, dz);
      if (d <= g.stop) {
        if (!g.follow) { this.goal = null; g.onArrive && g.onArrive(); }
      } else {
        dir.set(dx / d, 0, dz / d).multiplyScalar(Math.min(1, d / 1.2 + 0.35)); sprint = sprint || g.run || d > 25;
        // einfacher Hindernis-Stopp: kaum Fortschritt (Hang, Sperre, Hindernis) -> anhalten
        if (this._last !== null && this._last !== undefined) { if (this._last - d < 0.4 * dt) this._stuck += dt; else this._stuck = Math.max(0, this._stuck - dt); }
        this._last = d;
        if (this._stuck > 0.7) { this.goal = null; this._stuck = 0; g.onStuck && g.onStuck(); dir.set(0, 0, 0); }
      }
    }
    const amt = Math.min(1, dir.length());
    const target = amt > 0.01 ? (sprint ? this.run : this.walk) * amt : 0;
    this.speed += (target - this.speed) * (1 - Math.exp(-10 * dt));
    const p = this.object.position;
    if (amt > 0.01) {
      dir.normalize();
      // Hangbremse: steil bergauf langsamer
      const ahead = this.terrain.getHeightAt(p.x + dir.x, p.z + dir.z) - this.terrain.getHeightAt(p.x, p.z);
      const slow = ahead > 0.55 ? Math.max(0.12, 1 - (ahead - 0.55) * 1.4) : 1;
      const want = Math.atan2(dir.x, dir.z);
      let d = want - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * (1 - Math.exp(-this.turnSpeed * dt));
      this.vel.copy(dir).multiplyScalar(this.speed * slow);
    } else this.vel.multiplyScalar(Math.exp(-12 * dt));
    p.x += this.vel.x * dt; p.z += this.vel.z * dt;
    const lim = this.terrain.half - this.margin; p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
    for (const b of this.blocked) this.pushOut(p, b, true);
    for (const c of this.colliders) this.pushOut(p, c, false);
    p.y = this.terrain.getHeightAt(p.x, p.z);
    this.object.rotation.y = this.heading;
    return this.vel.length();
  }
  pushOut(p, c, notify) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d < c.r) { const k = (c.r + 0.01) / (d || 1); p.x = c.x + dx * k; p.z = c.z + dz * k; if (notify && this.onBlocked) this.onBlocked(c); }
  }
  /** Gebiet sperren/freigeben (z. B. verborgene Gebiete). */
  block(id, x, z, r) { this.unblock(id); this.blocked.push({ id, x, z, r }); }
  unblock(id) { this.blocked = this.blocked.filter((b) => b.id !== id); }
  teleport(x, z) { const p = this.object.position; p.set(x, this.terrain.getHeightAt(x, z), z); this.vel.set(0, 0, 0); }
}
