// Stufe 3: Zukunft 1. Neon-Raster, Türme, schwebende Ringe; Labor, Werkstatt, Franchise-Vorlage, Zeitmaschine (Bauteile).
import * as THREE from 'three';
import { northTangent } from '../util.js';
import { portal } from './common.js';

export default {
  theme: {
    pal: ['#1c2c52', '#26407a', '#2f5aa6'], dirt: '#3c5ea8', glow: '#c06bff', fog: '#4a2a80',
    sky: [[0, '#12062e'], [0.4, '#3a1478'], [0.7, '#b0409a'], [0.9, '#ff8a9a'], [1, '#ffd6a8']],
    hemi: ['#c8a8ff', '#2a3a6a'], hemiI: 0.85, sun: '#ffc8f0', sunI: 1.9, fillC: '#40e0ff', env: ['#4a2a8a', '#ff9ad0', '#1a2a50'], stars: 0.8,
  },
  groundColor(n, c) { // Neon-Gitterlinien
    const a = Math.atan2(n.x, n.z), b = Math.asin(n.y);
    const fa = Math.abs(((a * 12) / Math.PI) % 1 - 0.5), fb = Math.abs(((b * 12) / Math.PI) % 1 - 0.5);
    if (fa > 0.485 || fb > 0.485) c.set('#40e0ff').multiplyScalar(0.95);
  },
  build(W) {
    const { S, era } = W; const r = W.rnd; const dc = era.decor; const k = W.lite ? 0.5 : 1;
    for (let i = 0; i < Math.round(dc.towers * k); i++) {
      const h = 5 + r() * 9, w = 1.5 + r() * 1.2; const g = new THREE.Group(); const hue = 0.6 + r() * 0.25;
      const c = new THREE.Color().setHSL(hue, 0.45, 0.32);
      g.add(S.vcMesh([{ g: new THREE.BoxGeometry(w, h, w), c, p: [0, h / 2, 0], grad: 0.7 }, { g: new THREE.BoxGeometry(w * 0.7, 1.2, w * 0.7), c: '#2a3350', p: [0, h + 0.6, 0] }], true, 0.05));
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.18, w + 0.06), S.basic(r() < 0.5 ? '#40e0ff' : '#ff6adf')); band.position.y = h * (0.35 + r() * 0.5); g.add(band);
      const band2 = band.clone(); band2.position.y = h * 0.2; g.add(band2);
      g.userData.radius = w * 0.75; W.place(g, 0.16);
    }
    for (let i = 0; i < Math.round((dc.rocks || 0) * k); i++) W.place(S.buildRock(r, 0.75), 0.1);
    for (let i = 0; i < dc.rings; i++) {
      const R0 = 2 + r() * 1.5; const ring = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.12, 6, 32), S.basic(i % 2 ? '#40e0ff' : '#ff6adf')); const g = new THREE.Group(); ring.position.y = 7 + r() * 5; ring.rotation.x = 0.6; g.add(ring);
      W.tick.push((dt, t) => { ring.rotation.z += dt * (0.4 + i * 0.1); ring.position.y += Math.sin(t + i) * dt * 0.3; }); W.place(g, 0.15, 0, 0);
    }
    portal(W, 'back', 'Zurück zur Raumstation', 'raumstation', '#9fd8ff', false);

    // Zeitmaschine: Sockel, zwei Ringe, drei Bauteil-Plätze
    const tp = W.extra.timemachine, tf = northTangent(tp); const g = new THREE.Group();
    g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(4.2, 4.6, 0.7, 16), c: '#6a7390', p: [0, 0.35, 0] }, { g: new THREE.CylinderGeometry(2.2, 2.6, 0.5, 16), c: '#2a3350', p: [0, 0.95, 0] }], true, 0.06));
    const rg1 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.14, 8, 36), S.basic('#c06bff')); rg1.position.y = 3.6; const rg2 = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.1, 8, 36), S.basic('#40e0ff')); rg2.position.y = 3.6; g.add(rg1, rg2);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), S.basic('#ffffff')); core.position.y = 3.6; core.scale.y = 1.4; g.add(core);
    const aura = S.glowSprite('#c06bff', 9, 0.0); aura.position.y = 3.6; g.add(aura);
    const slots = [];
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), S.basic('#555a70')); s.position.set(Math.cos(a) * 3.2, 1.8, Math.sin(a) * 3.2); s.scale.y = 1.4; g.add(s); slots.push(s); }
    const lab = S.labelSprite('Zeitmaschine', '#e6c8ff', 3.4); lab.position.y = 7.2; g.add(lab);
    W.put(g, tp, tf, 0, 0, 0, 0, 3.6);
    const TM = { parts: 0, built: false, spin: 1 };
    TM.setParts = (n) => { TM.parts = n; slots.forEach((s, i) => { s.material.color.set(i < n ? ['#40e0ff', '#ff6adf', '#ffe29a'][i] : '#555a70'); }); };
    TM.assemble = () => { TM.built = true; TM.spin = 5; aura.material.opacity = 0.9; };
    W.tick.push((dt, t) => { rg1.rotation.x = t * TM.spin * 0.5; rg2.rotation.y = t * TM.spin * 0.7; core.rotation.y = t * 2; });
    W.timeMachine = TM; TM.setParts(0);
    W.addInteract({ id: 'timemachine', kind: 'timemachine', pos: tp, range: 6.5, label: 'Zeitmaschine' });
  },
  siteVisual(W, i, def, pos, fwd) {
    const { S } = W; const g = new THREE.Group(); const acc = W.accent;
    if (i === 0) { // KI-Helfer-Labor: Kuppel + Roboterkopf
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(2.4, 2.8, 0.7, 12), c: '#3c4a70', p: [0, 0.35, 0] }, { g: new THREE.BoxGeometry(2.2, 2.0, 2.0), c: '#c6cde0', p: [0, 2.0, 0] }, { g: new THREE.BoxGeometry(0.2, 0.9, 0.2), c: '#9aa8c2', p: [0, 3.5, 0] }], true, 0.05));
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), S.basic('#40e0ff')), e2 = e1.clone(); e1.position.set(-0.5, 2.2, 1.02); e2.position.set(0.5, 2.2, 1.02); g.add(e1, e2);
      const ant = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), S.basic(acc)); ant.position.y = 4.1; g.add(ant);
      W.tick.push((dt, t) => { const s = Math.sin(t * 1.3) > 0.94 ? 0.1 : 1; e1.scale.y = e2.scale.y = s; ant.scale.setScalar(1 + Math.sin(t * 4) * 0.2); });
      const lab = S.labelSprite('KI-Helfer-Labor', '#e6c8ff', 3.6); lab.position.y = 6; g.add(lab); W.put(g, pos, fwd, -3.8, 0, 0, 0, 2); return g;
    }
    if (i === 1) { // Werkstatt: Werkbank mit Holo-Würfel
      g.add(S.vcMesh([{ g: new THREE.BoxGeometry(4, 0.9, 1.6), c: '#3c4a70', p: [0, 0.45, 0] }, { g: new THREE.BoxGeometry(4.2, 0.2, 1.8), c: '#9aa8c2', p: [0, 1.0, 0] }], true, 0.05));
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), S.basic('#40e0ff', { wireframe: true })); cube.position.y = 2.2; g.add(cube);
      W.tick.push((dt, t) => { cube.rotation.x = t * 0.7; cube.rotation.y = t * 1.1; });
      const lab = S.labelSprite('Werkstatt für digitale Tools', '#e6c8ff', 4.4); lab.position.y = 4.4; g.add(lab); W.put(g, pos, fwd, -3.8, 0, 0, 0, 2.2); return g;
    }
    // Franchise-Vorlage: drei kleine Läden aus einer Vorlage
    g.add(S.vcMesh([0, 1, 2].flatMap((j) => [{ g: new THREE.BoxGeometry(1.5, 1.3, 1.2), c: ['#3a6fd0', '#d94fa8', '#40c0c0'][j], p: [-2 + j * 2, 0.65, 0] }, { g: new THREE.BoxGeometry(1.7, 0.2, 1.4), c: '#e9eef8', p: [-2 + j * 2, 1.4, 0] }]), true, 0.05));
    const lab = S.labelSprite('Franchise-Vorlage', '#e6c8ff', 3.6); lab.position.y = 3.6; g.add(lab); W.put(g, pos, fwd, -3.8, 0, 0, 0, 2.6); return g;
  },
};
