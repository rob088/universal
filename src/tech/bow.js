// Bogen: Pfeile mit leichter Schwerkraft, Treffer gegen registrierte Ziele (Kugeln) und Gelände. Pfeile werden wiederverwendet.
import * as THREE from 'three';

export class Bow {
  constructor(scene, getHeightAt, o = {}) {
    this.scene = scene; this.h = getHeightAt; this.targets = new Map(); this.arrows = []; this.speed = o.speed ?? 48; this.g = o.gravity ?? 6; this.cooldown = 0;
    this.geo = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 4).rotateX(Math.PI / 2); this.mat = new THREE.MeshLambertMaterial({ color: '#d9c7a0' });
    this.onHit = null; this.onMiss = null;
  }
  /** Ziel registrieren: {id, object, radius, onHit(target, point)} */
  addTarget(t) { this.targets.set(t.id, { radius: 0.8, offsetY: 0.8, ...t }); return () => this.targets.delete(t.id); }
  removeTarget(id) { this.targets.delete(id); }
  /** Schuss von from in Richtung dir (normalisiert). */
  fire(from, dir) {
    if (this.cooldown > 0) return false; this.cooldown = 0.45;
    let a = this.arrows.find((x) => !x.live);
    if (!a) { a = { mesh: new THREE.Mesh(this.geo, this.mat), vel: new THREE.Vector3(), live: false, age: 0 }; this.scene.add(a.mesh); this.arrows.push(a); }
    a.live = true; a.age = 0; a.mesh.visible = true; a.mesh.position.copy(from); a.vel.copy(dir).multiplyScalar(this.speed); a.vel.y += 0.5 * this.g * 0.6;
    return true;
  }
  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const tp = new THREE.Vector3(), prev = new THREE.Vector3();
    for (const a of this.arrows) {
      if (!a.live) continue; a.age += dt; prev.copy(a.mesh.position);
      a.vel.y -= this.g * dt; a.mesh.position.addScaledVector(a.vel, dt);
      a.mesh.lookAt(tp.copy(a.mesh.position).add(a.vel));
      // Ziele (Segment-Kugel-Test)
      for (const t of this.targets.values()) {
        t.object.getWorldPosition(tp); tp.y += t.offsetY;
        if (segDist(prev, a.mesh.position, tp) < t.radius) { a.live = false; a.mesh.visible = false; t.onHit && t.onHit(t, tp.clone()); this.onHit && this.onHit(t); break; }
      }
      if (!a.live) continue;
      if (a.mesh.position.y < this.h(a.mesh.position.x, a.mesh.position.z) || a.age > 3) { a.live = false; setTimeout(() => { if (!a.live) a.mesh.visible = false; }, 1500); this.onMiss && this.onMiss(); }
    }
  }
}
const _ab = new THREE.Vector3(), _ap = new THREE.Vector3();
function segDist(a, b, p) { _ab.subVectors(b, a); _ap.subVectors(p, a); const t = Math.max(0, Math.min(1, _ap.dot(_ab) / (_ab.lengthSq() || 1))); return _ap.sub(_ab.multiplyScalar(t)).length(); }
