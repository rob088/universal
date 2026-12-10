// Third-Person-Kamera über der Schulter: weich folgend, nie im Gelände, Blick per Maus/Touch.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (k, dt) => 1 - Math.exp(-k * dt);

export class ThirdPersonCamera {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {{getHeightAt:(x:number,z:number)=>number, distance?:number, shoulder?:number, height?:number}} o
   */
  constructor(camera, o) {
    this.camera = camera; this.getHeightAt = o.getHeightAt;
    this.yaw = o.yaw ?? Math.PI;  // Blickrichtung um Y (0 = Kamera schaut nach -Z ... siehe forward())
    this.pitch = o.pitch ?? 0.28; // positiv = von oben
    this.distance = o.distance ?? 6.2; this.shoulder = o.shoulder ?? 0.7; this.height = o.height ?? 1.7;
    this.maxDist = 11; this.minPitch = -0.35; this.maxPitch = 1.1; this.clearance = 0.45; this.sensitivity = 0.0042;
    this.curDist = this.distance; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.first = true;
    this._t = new THREE.Vector3(); this._d = new THREE.Vector3(); this._p = new THREE.Vector3();
  }
  /** Blick ändern (Pixel-Delta). */
  addLook(dx, dy) { this.yaw -= dx * this.sensitivity; this.pitch = clamp(this.pitch + dy * this.sensitivity, this.minPitch, this.maxPitch); }
  /** Vorwärts-Richtung in der Ebene (für Bewegung relativ zur Kamera). */
  forward(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  right(out = new THREE.Vector3()) { return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
  /** Zielstrahl aus der Bildmitte (z. B. für den Bogen). */
  aimRay(out = { origin: new THREE.Vector3(), dir: new THREE.Vector3() }) {
    out.origin.copy(this.camera.position); this.camera.getWorldDirection(out.dir); return out;
  }
  /** @param {number} dt @param {THREE.Vector3} target Fußpunkt des Spielers */
  update(dt, target) {
    const t = this._t.copy(target); t.y += this.height;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    // Richtung von Kopf zu Kamera
    const back = this._d.set(Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const pivot = this._p.set(t.x + rx * this.shoulder, t.y, t.z + rz * this.shoulder);
    // Gelände zwischen Kopf und Kamera abtasten: Abstand kürzen, wenn ein Hügel im Weg ist
    let want = this.distance;
    for (let i = 1; i <= 8; i++) {
      const s = (this.distance * i) / 8, x = pivot.x + back.x * s, y = pivot.y + back.y * s, z = pivot.z + back.z * s;
      if (y < this.getHeightAt(x, z) + this.clearance) { want = Math.max(1.2, s - this.distance / 8); break; }
    }
    this.curDist += (want - this.curDist) * (want < this.curDist ? 1 : damp(4, dt)); // sofort heran, langsam zurück
    const desired = new THREE.Vector3().copy(pivot).addScaledVector(back, this.curDist);
    const floor = this.getHeightAt(desired.x, desired.z) + this.clearance;
    if (desired.y < floor) desired.y = floor;
    if (this.first) { this.pos.copy(desired); this.look.copy(t); this.first = false; }
    else { this.pos.lerp(desired, damp(14, dt)); this.look.lerp(t, damp(18, dt)); }
    const f2 = this.getHeightAt(this.pos.x, this.pos.z) + this.clearance; if (this.pos.y < f2) this.pos.y = f2;
    this.camera.position.copy(this.pos);
    const la = this._d.copy(this.look); la.x += rx * this.shoulder; la.z += rz * this.shoulder;
    this.camera.lookAt(la);
  }
}
