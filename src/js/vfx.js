// Effekte für Fähigkeiten: Partikel (ein Draw-Call), Schockwellen-Ringe, Lichtsäulen, Geschosse mit Schweif.
// Stilneutral: Farben und Stärke kommen aus der Fähigkeit, nicht aus einem festen Look.
import * as THREE from 'three';

const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
const rnd = (a, b) => a + Math.random() * (b - a);

const PVS = `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * (300.0 / max(0.1, -mv.z)); gl_Position = projectionMatrix * mv; }`;
const PFS = `varying vec3 vC; varying float vA;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard; float core = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vC * (0.6 + 0.9 * core * core), vA * core); }`;
const RVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RFS = `uniform vec3 uC; uniform float uT; uniform float uA; varying vec2 vUv;
void main(){ float e = 1.0 - abs(vUv.x - 0.5) * 2.0; float a = pow(e, 2.2) * uA * (1.0 - uT); gl_FragColor = vec4(uC * 1.4, a); }`;
const CFS = `uniform vec3 uC; uniform float uT; uniform float uA; varying vec2 vUv;
void main(){ float a = (1.0 - vUv.y) * (0.55 + 0.45 * sin(vUv.x * 37.7 + uT * 12.0)) * uA * smoothstep(0.0, 0.15, uT) * (1.0 - smoothstep(0.6, 1.0, uT)); gl_FragColor = vec4(uC * 1.5, a); }`;

export class VFX {
  constructor(scene, { lite = false } = {}) {
    this.scene = scene; this.lite = lite; this.N = lite ? 160 : 520;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.N * 3); this.col = new Float32Array(this.N * 3); this.size = new Float32Array(this.N); this.alpha = new Float32Array(this.N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts);
    this.p = Array.from({ length: this.N }, () => ({ life: 0, max: 1, v: new THREE.Vector3(), x: new THREE.Vector3(), s0: 0.3, c: new THREE.Color(), g: 0, up: new THREE.Vector3(0, 1, 0), drag: 1 }));
    this.next = 0; this.fx = []; this.live = 0;
  }
  // Ein Partikel: x Position, v Geschwindigkeit, up (für Schwerkraft auf dem Planeten)
  emit(x, v, color, { life = 0.9, size = 0.35, grav = 0, up = _Y, drag = 1.6 } = {}) {
    const p = this.p[this.next]; this.next = (this.next + 1) % this.N;
    p.x.copy(x); p.v.copy(v); p.c.set(color); p.life = p.max = life * rnd(0.75, 1.15); p.s0 = size * rnd(0.7, 1.3); p.g = grav; p.up.copy(up); p.drag = drag;
  }
  burst(x, up, color, n = 40, { speed = 6, life = 0.9, size = 0.4, rise = 2, grav = 2 } = {}) {
    n = Math.round(n * (this.lite ? 0.4 : 1));
    for (let i = 0; i < n; i++) {
      _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.3, 1) * speed).addScaledVector(up, rise * rnd(0.3, 1.2));
      this.emit(x, _v, color, { life, size, grav, up });
    }
  }
  _orient(m, x, up) { m.position.copy(x); _q.setFromUnitVectors(_Y, up); m.quaternion.copy(_q); }
  ring(x, up, color, { r0 = 0.4, r1 = 7, dur = 0.7, width = 0.9, alpha = 0.9 } = {}) {
    const mat = new THREE.ShaderMaterial({ vertexShader: RVS, fragmentShader: RFS, uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uA: { value: alpha } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    // Ring als flaches Band (UV.x quer zum Band): Planegeometrie zu Kreis gebogen
    const seg = this.lite ? 32 : 64; const geo = new THREE.BufferGeometry(); const P = [], U = [], I = [];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; for (let k = 0; k < 2; k++) { const rr = 1 + (k - 0.5) * width / Math.max(r1, 1); P.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); U.push(k, i / seg); } if (i < seg) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; this._orient(m, x, up); m.position.addScaledVector(up, 0.12); this.scene.add(m);
    this.fx.push({ t: 0, dur, update: (k) => { const r = r0 + (r1 - r0) * (1 - Math.pow(1 - k, 3)); m.scale.set(r, 1, r); mat.uniforms.uT.value = k; }, dispose: () => { this.scene.remove(m); geo.dispose(); mat.dispose(); } });
  }
  pillar(x, up, color, { r = 0.6, h = 5, dur = 1.4 } = {}) {
    const mat = new THREE.ShaderMaterial({ vertexShader: RVS, fragmentShader: CFS, uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uA: { value: 0.85 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const geo = new THREE.CylinderGeometry(r, r * 1.15, h, this.lite ? 12 : 24, 1, true); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; this._orient(m, x, up); this.scene.add(m);
    this.fx.push({ t: 0, dur, update: (k) => { mat.uniforms.uT.value = k; m.scale.set(1 + k * 0.3, 0.4 + Math.min(1, k * 3) * 0.6, 1 + k * 0.3); }, dispose: () => { this.scene.remove(m); geo.dispose(); mat.dispose(); } });
  }
  // Geschoss: fliegt von x in Richtung dir (tangential), Schweif aus Partikeln, onStep(pos) pro Bild
  projectile(x, dir, up, color, { dist = 22, speed = 34, onStep = null, onEnd = null, mesh = null } = {}) {
    const m = mesh || new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); head.position.z = 0.55; m.add(head);
    this.scene.add(m); const p = x.clone(), d = dir.clone().normalize(), u = up.clone(); let s = 0;
    this.fx.push({ t: 0, dur: dist / speed, update: (k, dt) => {
      const step = speed * dt; s += step; p.addScaledVector(d, step);
      m.position.copy(p); _w.copy(p).add(d); m.up.copy(u); m.lookAt(_w);
      for (let i = 0; i < (this.lite ? 1 : 3); i++) { _v.set(rnd(-0.6, 0.6), rnd(-0.6, 0.6), rnd(-0.6, 0.6)).addScaledVector(d, -2); this.emit(p, _v, color, { life: 0.45, size: 0.28, up: u }); }
      onStep && onStep(p);
    }, dispose: () => { this.scene.remove(m); m.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.burst(p, u, color, 26, { speed: 4, size: 0.35 }); onEnd && onEnd(p); } });
  }
  // Wirbel um einen Punkt (z. B. Magie), n Partikel auf Spiralbahn
  swirl(x, up, color, { n = 60, r = 2.2, h = 3, life = 1.1 } = {}) {
    n = Math.round(n * (this.lite ? 0.4 : 1));
    const t1 = _w.set(1, 0, 0); if (Math.abs(t1.dot(up)) > 0.9) t1.set(0, 0, 1); const a1 = t1.clone().cross(up).normalize(), a2 = up.clone().cross(a1).normalize();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 6, rr = r * (0.4 + (i / n) * 0.6);
      _v.copy(x).addScaledVector(a1, Math.cos(a) * rr).addScaledVector(a2, Math.sin(a) * rr).addScaledVector(up, (i / n) * h * 0.4);
      const vel = a1.clone().multiplyScalar(-Math.sin(a) * 3).addScaledVector(a2, Math.cos(a) * 3).addScaledVector(up, rnd(1, 3));
      this.emit(_v, vel, color, { life, size: 0.32, up, drag: 1.2 });
    }
  }
  get active() { return this.live + this.fx.length; }
  update(dt) {
    let live = 0;
    for (let i = 0; i < this.N; i++) {
      const p = this.p[i]; const j = i * 3;
      if (p.life <= 0) { if (this.alpha[i] !== 0) { this.alpha[i] = 0; this.size[i] = 0; } continue; }
      live++; p.life -= dt; const k = Math.max(0, p.life / p.max);
      p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt)); if (p.g) p.v.addScaledVector(p.up, -p.g * dt);
      p.x.addScaledVector(p.v, dt);
      this.pos[j] = p.x.x; this.pos[j + 1] = p.x.y; this.pos[j + 2] = p.x.z; this.col[j] = p.c.r; this.col[j + 1] = p.c.g; this.col[j + 2] = p.c.b;
      this.size[i] = p.s0 * (0.4 + 0.6 * k); this.alpha[i] = Math.min(1, k * 1.6);
    }
    this.live = live;
    const g = this.pts.geometry; for (const n of ['position', 'color', 'size', 'alpha']) g.attributes[n].needsUpdate = true;
    for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); f.update(k, dt); if (k >= 1) { f.dispose(); this.fx.splice(i, 1); } }
  }
  dispose() { this.fx.forEach((f) => f.dispose()); this.fx = []; this.scene.remove(this.pts); this.pts.geometry.dispose(); this.pts.material.dispose(); }
}

// Fähigkeiten: Effekt-Rezepte nach Art. Rückgabe: Radius, in dem Sammelobjekte angezogen werden.
export const ABILITIES = {
  pfeil: { name: 'Leuchtpfeil', color: '#9dff6a', cd: 3.5, anim: 'Use_Item' },
  arkan: { name: 'Schattenwelle', color: '#b46bff', cd: 4, anim: 'Spellcast_Raise' },
  heilung: { name: 'Lichtkreis', color: '#ffd76a', cd: 4.5, anim: 'Spellcast_Raise' },
  stoss: { name: 'Bodenstoß', color: '#ff9a3c', cd: 4, anim: 'Cheer' },
  geist: { name: 'Geisterwirbel', color: '#6affd2', cd: 4, anim: 'Spellcast_Raise' },
  schatten: { name: 'Schattenschritt', color: '#7f8cff', cd: 4, anim: 'Use_Item' },
};
// x: Fußpunkt der Figur, up: Planeten-Oben, fwd: Blickrichtung. collect(pos, r): sammelt Objekte im Radius r um pos.
export function castAbility(vfx, kind, x, up, fwd, collect) {
  const a = ABILITIES[kind] || ABILITIES.arkan; const c = a.color; const chest = x.clone().addScaledVector(up, 1.4);
  switch (kind) {
    case 'pfeil':
      vfx.burst(chest.clone().addScaledVector(fwd, 0.6), up, c, 14, { speed: 3, size: 0.3, grav: 0 });
      vfx.projectile(chest.clone().addScaledVector(fwd, 0.6), fwd, up, c, { dist: 24, onStep: (p) => collect(p, 2.6), onEnd: (p) => vfx.ring(p.clone().addScaledVector(up, -1.2), up, c, { r1: 3, dur: 0.5 }) });
      break;
    case 'arkan':
      vfx.ring(x, up, c, { r1: 8, dur: 0.75 }); vfx.ring(x, up, '#ffffff', { r1: 5, dur: 0.5, width: 0.4, alpha: 0.6 });
      vfx.swirl(x, up, c, { n: 70, r: 2.4 }); vfx.burst(chest, up, '#e2c8ff', 30, { speed: 7, size: 0.32 });
      collect(x, 8); break;
    case 'heilung':
      vfx.ring(x, up, c, { r1: 6.5, dur: 1.1, width: 1.4 }); vfx.pillar(x, up, c, { r: 0.9, h: 6, dur: 1.5 });
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const s = _v.copy(fwd).applyAxisAngle(up, a).multiplyScalar(4.2); vfx.pillar(x.clone().add(s), up, '#fff3c4', { r: 0.28, h: 3.5, dur: 1.2 }); }
      vfx.burst(chest, up, '#fff6d8', 40, { speed: 3, size: 0.38, rise: 4, grav: -0.5 });
      collect(x, 6.5); break;
    case 'stoss':
      vfx.ring(x, up, c, { r1: 7, dur: 0.55, width: 1.6 }); vfx.burst(x, up, c, 50, { speed: 8, size: 0.4, rise: 5, grav: 9 }); collect(x, 7); break;
    case 'geist':
      vfx.swirl(x, up, c, { n: 90, r: 3, h: 5, life: 1.5 }); vfx.pillar(x, up, c, { r: 1.6, h: 4, dur: 1.2 }); collect(x, 7); break;
    default:
      vfx.burst(chest, up, c, 40, { speed: 5, size: 0.45, rise: 1, grav: 0 }); vfx.ring(x, up, c, { r1: 5, dur: 0.6 });
      vfx.projectile(chest, fwd, up, c, { dist: 12, speed: 40, onStep: (p) => collect(p, 3) }); break;
  }
  return a;
}
