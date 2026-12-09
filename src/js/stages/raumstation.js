// Stufe 2: Raumstation. Panels, Antennen, Kuppeln, Erde im Hintergrund; Energiekern, Funkturm, Andockring.
import * as THREE from 'three';
import { northTangent, vnoise } from '../util.js';
import { portal } from './common.js';

export default {
  theme: {
    pal: ['#566380', '#6e7d9a', '#8a99b6'], dirt: '#c3cde0', glow: '#5aa9ff', fog: '#0b1233',
    sky: [[0, '#02030c'], [0.5, '#070b24'], [0.8, '#101c4a'], [1, '#22397a']],
    hemi: ['#8aa8ff', '#303a5a'], hemiI: 0.8, sun: '#d6e4ff', sunI: 2.0, fillC: '#5aa9ff', env: ['#0a1230', '#4a6ab0', '#1c2440'], stars: 1,
  },
  groundColor(n, c) { // Plattenraster mit hellen Fugen
    const a = Math.atan2(n.x, n.z), b = Math.asin(n.y);
    const fa = Math.abs(((a * 9) / Math.PI) % 1 - 0.5), fb = Math.abs(((b * 9) / Math.PI) % 1 - 0.5);
    if (fa > 0.46 || fb > 0.46) c.multiplyScalar(0.62);
    else if (((Math.floor((a * 9) / Math.PI) + Math.floor((b * 9) / Math.PI)) & 1) === 0) c.multiplyScalar(1.08);
  },
  build(W) {
    const { S, era } = W; const r = W.rnd; const dc = era.decor; const k = W.lite ? 0.5 : 1; const n = (x) => Math.round(x * k);
    for (let i = 0; i < n(dc.panels); i++) {
      const g = new THREE.Group();
      g.add(S.vcMesh([{ g: new THREE.BoxGeometry(2.6 + r() * 2, 0.35, 2 + r() * 1.6), c: '#9aa8c2', p: [0, 0.18, 0], r: [0, r() * 3, 0], grad: 0.3 }, { g: new THREE.BoxGeometry(1.2, 0.1, 0.8), c: r() < 0.5 ? '#5aa9ff' : '#ffd476', p: [0, 0.4, 0], r: [0, r() * 3, 0] }], true, 0.04)); g.userData.radius = 1.2; W.place(g, 0.1);
    }
    for (let i = 0; i < n(dc.antennas); i++) {
      const g = new THREE.Group(); const h = 3 + r() * 3;
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(0.1, 0.2, h, 6), c: '#c6cde0', p: [0, h / 2, 0] }, { g: new THREE.TorusGeometry(0.8, 0.07, 6, 16), c: '#9aa8c2', p: [0, h * 0.7, 0], r: [r(), 0, 0] }], false, 0.04));
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), S.basic('#ff6a6a')); l.position.y = h + 0.1; g.add(l);
      W.tick.push((dt, t) => { l.visible = Math.sin(t * 3 + i) > -0.3; }); g.userData.radius = 0.3; W.place(g, 0.12);
    }
    for (let i = 0; i < dc.domes; i++) {
      const g = new THREE.Group();
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(2.4, 2.6, 0.6, 14), c: '#8d96ad', p: [0, 0.3, 0] }], true, 0.05));
      const d = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 10, 0, 6.3, 0, 1.57), new THREE.MeshStandardMaterial({ color: '#7fe6ff', transparent: true, opacity: 0.35, roughness: 0.1, emissive: '#2a8fb0', emissiveIntensity: 0.4 })); d.position.y = 0.6; g.add(d);
      g.userData.radius = 2.4; W.place(g, 0.2);
    }
    // Erde im Hintergrund
    const geo = new THREE.IcosahedronGeometry(38, 4), p = geo.attributes.position, col = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const v = vnoise(p.getX(i) * 0.09 + 3, p.getY(i) * 0.09, p.getZ(i) * 0.09); c.set(v > 0.54 ? '#4f9e4a' : '#2a67c8'); if (Math.abs(p.getY(i)) > 33) c.set('#eef6ff'); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const earth = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); earth.position.set(-90, -55, -150); W.group.add(earth);
    const ea = S.atmosphere(38, '#7fc4ff', 1.1); ea.position.copy(earth.position); W.group.add(ea);
    W.tick.push((dt) => { earth.rotation.y += dt * 0.02; });
    portal(W, 'gate', 'Transporter', 'zukunft1', '#5af5c0', true);
    portal(W, 'back', 'Zurück zur Erde', 'gegenwart', '#9fd8ff', false);
  },
  siteVisual(W, i, def, pos, fwd) {
    const { S } = W; const g = new THREE.Group(); const acc = W.accent;
    if (i === 0) { // Energiekern
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(1.8, 2.1, 0.7, 14), c: '#7d86a0', p: [0, 0.35, 0] }, { g: new THREE.CylinderGeometry(0.5, 0.5, 4, 10), c: '#c6cde0', p: [0, 2.5, 0] }], true, 0.05));
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), S.basic(acc)); core.position.y = 5.2; g.add(core);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 6, 28), S.basic('#ffffff')); r1.position.y = 5.2; g.add(r1);
      if (!W.lite) { const gs = S.glowSprite(acc, 6, 0.6); gs.position.y = 5.2; g.add(gs); }
      W.tick.push((dt, t) => { core.rotation.y = t; r1.rotation.x = t * 0.9; r1.rotation.y = t * 0.5; });
      const lab = S.labelSprite('Energiekern', '#bfe8ff', 3); lab.position.y = 7.6; g.add(lab); W.put(g, pos, fwd, -3.6, 0, 0, 0, 1.9);
    } else if (i === 1) { // Funkturm
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(0.25, 0.6, 7.5, 6), c: '#c6cde0', p: [0, 3.75, 0] }, { g: new THREE.CylinderGeometry(1.4, 1.6, 0.5, 10), c: '#7d86a0', p: [0, 0.25, 0] }, { g: new THREE.SphereGeometry(1.6, 12, 6, 0, 6.3, 0, 1.2), c: '#e9eef8', p: [0, 7.6, 0], r: [Math.PI * 0.8, 0, 0] }], true, 0.05));
      const lab = S.labelSprite('Funkturm', '#bfe8ff', 3); lab.position.y = 9.6; g.add(lab); W.put(g, pos, fwd, -3.4, 0, 0, 0, 1.7);
    } else { // Andockring: zwei Stufen zum Springen
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(5.0, 5.2, 0.9, 6), c: '#8d96ad', p: [0, 0.45, 0], grad: 0.3 }, { g: new THREE.CylinderGeometry(3.0, 3.2, 0.9, 6), c: '#c6cde0', p: [0, 1.35, 0], grad: 0.3 }], true, 0.05));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.1, 6, 6), S.basic(acc)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.85; g.add(ring);
      const lab = S.labelSprite('Andockring', '#bfe8ff', 3); lab.position.y = 5.2; g.add(lab); W.put(g, pos, fwd, 0, 0, 0, 0, 0); W.addTiers(pos, [{ r: 5.0, h: 0.9 }, { r: 3.0, h: 1.8 }]);
    }
    return g;
  },
};
