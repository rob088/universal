// Stufe 1: Erde heute. Markt mit Händler, Ideen-Hub, Aussichtsplattform und der Zugang zur Raumstation.
import * as THREE from 'three';
import { latLon, northTangent, placeOnSphere } from '../util.js';

export default {
  theme: {
    pal: ['#4f9e4a', '#6cbd5e', '#a6d56a'], dirt: '#dccfae', glow: '#9fd8ff', fog: '#a8cfee',
    sky: [[0, '#2a56a8'], [0.35, '#4d8fd8'], [0.65, '#8fc5ee'], [0.88, '#d8ecf5'], [1, '#fff0cf']],
    hemi: ['#bfe0ff', '#4a8a4c'], sun: '#ffe6b8', sunI: 2.5, env: ['#6aa7e8', '#fff1d0', '#6a8f5a'], stars: 0.35,
  },
  build(W) {
    const { S, R, era } = W; const r = W.rnd; const dc = era.decor || {};
    const k = W.lite ? 0.45 : 1; const n = (x) => Math.round((x || 0) * k);
    for (let i = 0; i < n(dc.trees); i++) W.place(S.buildTree(r), 0.1);
    for (let i = 0; i < n(dc.rocks); i++) W.place(S.buildRock(r, 0.1), 0.08);
    for (let i = 0; i < n(dc.houses); i++) W.place(S.buildHouse(r), 0.22);
    for (let i = 0; i < n(dc.lamps); i++) W.place(S.buildLamp(), 0.14);

    // Händlerstand (neben Station 0) + Händler
    const m0 = W.sites[0] || null; // Sites werden erst nach build() angelegt → Position aus Config
    const mp = latLon(era.stations[0].lat, era.stations[0].lon), mf = northTangent(mp);
    const stall = new THREE.Group();
    stall.add(S.vcMesh([
      { g: new THREE.BoxGeometry(3.6, 1.1, 1.3), c: '#9a6a44', p: [0, 0.55, 0] },
      { g: new THREE.BoxGeometry(0.16, 2.6, 0.16), c: '#6a4a34', p: [-1.7, 1.3, 0.55] }, { g: new THREE.BoxGeometry(0.16, 2.6, 0.16), c: '#6a4a34', p: [1.7, 1.3, 0.55] },
      { g: new THREE.BoxGeometry(0.16, 2.6, 0.16), c: '#6a4a34', p: [-1.7, 1.3, -0.55] }, { g: new THREE.BoxGeometry(0.16, 2.6, 0.16), c: '#6a4a34', p: [1.7, 1.3, -0.55] },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ g: new THREE.BoxGeometry(0.62, 0.12, 1.9), c: i % 2 ? '#f4efe2' : '#d9483f', p: [-1.55 + i * 0.62, 2.72, 0], r: [0.18, 0, 0] })),
      { g: new THREE.BoxGeometry(0.7, 0.5, 0.6), c: '#d9a441', p: [-1.2, 1.35, 0.1] }, { g: new THREE.BoxGeometry(0.6, 0.4, 0.5), c: '#5aa9ff', p: [0.5, 1.3, 0.1] },
    ], true, 0.05));
    const lab = S.labelSprite('Händler', '#ffe29a', 3.0); lab.position.y = 5.2; stall.add(lab);
    W.put(stall, mp, mf, 4.2, 3.2, 0, Math.PI, 2.2);
    if (era.merchant) {
      const a = W.at(latLon(era.merchant.lat, era.merchant.lon), northTangent(latLon(era.merchant.lat, era.merchant.lon)), 0, 0);
      W.npcs.push({ id: 'haendler', style: 'haendler', label: 'Händler', lat: era.merchant.lat, lon: era.merchant.lon });
      W.addInteract({ id: 'merchant', kind: 'merchant', pos: a.pos, range: 6.5, label: 'Händler' });
    }

    // Raumstation-Zugang: Startturm mit Tor
    if (W.extra.gate) {
      const gp = W.extra.gate, gf = northTangent(gp);
      const tower = new THREE.Group();
      tower.add(S.vcMesh([
        { g: new THREE.CylinderGeometry(4.2, 4.8, 0.7, 14), c: '#8d96ad', p: [0, 0.35, 0] },
        { g: new THREE.CylinderGeometry(1.0, 1.4, 9, 10), c: '#c6cde0', p: [0, 5.2, 0], grad: 0.5 },
        { g: new THREE.CylinderGeometry(0.2, 0.5, 4, 8), c: '#e9eef8', p: [0, 11.8, 0] },
        { g: new THREE.TorusGeometry(2.4, 0.22, 8, 24), c: '#5aa9ff', p: [0, 3.2, 0], r: [Math.PI / 2, 0, 0] },
        { g: new THREE.BoxGeometry(0.5, 8, 0.5), c: '#6a7390', p: [-3.0, 4.4, 0] }, { g: new THREE.BoxGeometry(0.5, 8, 0.5), c: '#6a7390', p: [3.0, 4.4, 0] },
        { g: new THREE.BoxGeometry(6.5, 0.5, 0.5), c: '#6a7390', p: [0, 8.4, 0] },
      ], true, 0.06));
      const discM = new THREE.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28), discM); disc.position.y = 3.2; disc.rotation.y = Math.PI / 2; tower.add(disc);
      const lab2 = S.labelSprite('Raumstation', '#9fe8ff', 3.6); lab2.position.y = 13.2; tower.add(lab2);
      tower.rotation.y = 0; W.put(tower, gp, gf, 0, 0, 0, 0, 4.2);
      disc.rotation.y = 0; // Tor zeigt zum Spieler (Ausrichtung folgt dem Planeten-Frame)
      W.gate = { disc, discM, active: false };
      W.setGate = (on) => { W.gate.active = on; discM.color.set(on ? '#5af5c0' : '#ff5a5a'); discM.opacity = on ? 0.85 : 0.45; };
      W.setGate(false);
      W.tick.push((dt, t) => { disc.scale.setScalar(1 + Math.sin(t * 3) * 0.04); });
      W.addInteract({ id: 'gate', kind: 'gate', pos: gp, range: 7.5, label: 'Raumstation-Zugang', target: 'raumstation' });
    }

    // Raumstation am Himmel (Ring + Nabe + Solarflächen), umkreist die Erde
    const st = new THREE.Group();
    st.add(S.vcMesh([
      { g: new THREE.TorusGeometry(5, 0.7, 8, 28), c: '#c6cde0', r: [Math.PI / 2, 0, 0] },
      { g: new THREE.CylinderGeometry(1.2, 1.2, 3.2, 12), c: '#e9eef8' },
      { g: new THREE.BoxGeometry(11, 0.3, 0.5), c: '#8d96ad', r: [0, 0, 0] }, { g: new THREE.BoxGeometry(0.5, 0.3, 11), c: '#8d96ad' },
      { g: new THREE.BoxGeometry(5.2, 0.12, 2.2), c: '#3a6fd0', p: [-9, 0, 0] }, { g: new THREE.BoxGeometry(5.2, 0.12, 2.2), c: '#3a6fd0', p: [9, 0, 0] },
    ], false, 0.08));
    const stl = S.glowSprite('#9fe8ff', 4, 0.8); stl.position.y = 2; if (!W.lite) st.add(stl);
    W.group.add(st); W.skyStation = st;
    W.tick.push((dt, t) => { const a = t * 0.07 + 0.6; st.position.set(Math.sin(a) * 60, 26 + Math.sin(a * 2) * 4, Math.cos(a) * 60 - 10); st.rotation.y = t * 0.15; st.rotation.z = 0.25; });
  },
  siteVisual(W, i, def, pos, fwd) {
    const { S, THREE: T } = W;
    if (i === 1) { // Ideen-Hub: Säule mit Glühbirne
      const g = new THREE.Group();
      g.add(S.vcMesh([{ g: new THREE.CylinderGeometry(1.4, 1.7, 0.6, 12), c: '#7d86a0', p: [0, 0.3, 0] }, { g: new THREE.CylinderGeometry(0.55, 0.8, 2.2, 10), c: '#c6cde0', p: [0, 1.7, 0] }, { g: new THREE.BoxGeometry(2.2, 1.3, 0.2), c: '#222b44', p: [0, 2.2, 0.85], r: [-0.25, 0, 0] }], true, 0.05));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), S.basic('#ffe9a8')); b.position.y = 3.6; g.add(b); if (!W.lite) { const gs = S.glowSprite('#ffe9a8', 4, 0.9); gs.position.y = 3.6; g.add(gs); }
      const lab = S.labelSprite('Ideen-Hub', '#ffe9a8', 3.0); lab.position.y = 5.2; g.add(lab);
      W.put(g, pos, fwd, -3.6, 0, 0, 0, 1.6); return g;
    }
    if (i === 2) { // Aussichtsplattform (zwei Stufen) – Ziel des Sprungs
      const g = new THREE.Group();
      g.add(S.vcMesh([
        { g: new THREE.CylinderGeometry(5.2, 5.4, 0.9, 20), c: '#b9c2d6', p: [0, 0.45, 0], grad: 0.3 },
        { g: new THREE.CylinderGeometry(3.2, 3.4, 0.9, 18), c: '#e4e9f4', p: [0, 1.35, 0], grad: 0.3 },
        { g: new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), c: '#6a7390', p: [0, 3.5, 0] },
        { g: new THREE.BoxGeometry(1.6, 0.9, 0.06), c: '#4cc38a', p: [0.8, 4.6, 0] },
      ], true, 0.05));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 6, 28), S.basic(W.accent)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.85; g.add(ring);
      if (!W.lite) { const gs = S.glowSprite(W.accent, 7, 0.45); gs.position.y = 2.2; g.add(gs); }
      const lab = S.labelSprite('Aussicht', '#bff5d8', 3.0); lab.position.y = 6.6; g.add(lab);
      W.put(g, pos, fwd, 0, 0, 0, 0, 0); W.addTiers(pos, [{ r: 5.2, h: 0.9 }, { r: 3.2, h: 1.8 }]); return g;
    }
    return null;
  },
};
