// Universal V12 · Bausteine: alles im Code gezeichnet (keine Bilder, keine Fotos, keine KI-Grafiken).
import * as THREE from './three.js';

const matCache = new Map();
export function mat(farbe, opt = {}) {
  const key = farbe + JSON.stringify(opt);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.75, metalness: 0.05, ...opt }));
  return matCache.get(key);
}
export function kiste(b, h, t, farbe, opt) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), farbe instanceof THREE.Material ? farbe : mat(farbe, opt));
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function an(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; }
export function zylinder(r1, r2, h, farbe, seg = 16, opt) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), farbe instanceof THREE.Material ? farbe : mat(farbe, opt));
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function kugel(r, farbe, seg = 16, opt) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.75 | 0)), farbe instanceof THREE.Material ? farbe : mat(farbe, opt));
  m.castShadow = true; return m;
}

// Schriftzug als Sprite (Canvas-Textur)
export function schild(text, { farbe = '#ffffff', grund = 'rgba(10,14,34,.78)', groesse = 1, rand = '#c9a75a' } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  g.font = 'bold 44px Philosopher, serif'; const w = Math.ceil(g.measureText(text).width) + 48;
  c.width = w; c.height = 72; g.font = 'bold 44px Philosopher, serif';
  g.fillStyle = grund; g.strokeStyle = rand; g.lineWidth = 4;
  g.beginPath(); g.roundRect(2, 2, w - 4, 68, 16); g.fill(); g.stroke();
  g.fillStyle = farbe; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2, 38);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true }));
  s.scale.set((w / 72) * 0.6 * groesse, 0.6 * groesse, 1); return s;
}

// Prozedurale Texturen (Canvas)
export function canvasTextur(w, h, malen, wdh = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(wdh[0], wdh[1]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const dielen = (wdh) => canvasTextur(256, 256, (g, w, h) => {
  for (let i = 0; i < 8; i++) { const l = 52 + ((i * 37) % 17); g.fillStyle = `hsl(30,45%,${l}%)`; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(60,30,10,.35)'; g.fillRect(0, i * 32, w, 2); g.fillRect(((i * 97) % w), i * 32, 2, 32); }
}, wdh);
export const fliesen = (wdh, a = '#d9dde3', b = '#c3c8d0') => canvasTextur(128, 128, (g) => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, wdh);
export const fenster = (farbe, wdh) => canvasTextur(64, 64, (g) => {
  g.fillStyle = farbe; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#3b4d66'; g.fillRect(12, 14, 16, 20); g.fillRect(36, 14, 16, 20);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(12, 14, 16, 4); g.fillRect(36, 14, 16, 4);
}, wdh);
export const asphalt = (wdh) => canvasTextur(128, 128, (g) => { g.fillStyle = '#3a3d44'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }, wdh);

// Sternenfeld
export function sterne(anzahl = 2500, radius = 400) {
  const pos = new Float32Array(anzahl * 3), col = new Float32Array(anzahl * 3);
  for (let i = 0; i < anzahl; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = radius * (0.7 + Math.random() * 0.3), s = Math.sqrt(1 - u * u);
    pos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
    const k = 0.7 + Math.random() * 0.3; col.set([k, k * (0.85 + Math.random() * 0.15), 1], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 1.4, vertexColors: true, sizeAttenuation: false }));
}

// Planet mit LOD (drei Stufen)
export function planetLOD(radius, farbe, abstaende = [0, 60, 160]) {
  const lod = new THREE.LOD();
  [48, 18, 8].forEach((seg, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, seg, seg * 0.75 | 0), mat(farbe, { roughness: 0.9, emissive: farbe, emissiveIntensity: 0.12 }));
    lod.addLevel(m, abstaende[i] * Math.max(1, radius / 3));
  });
  return lod;
}

// Raumschiff (im Code gezeichnet)
export function raumschiff(farbe = 0xdfe6f2) {
  const g = new THREE.Group();
  const rumpf = zylinder(0.6, 1.1, 5, farbe, 20, { metalness: 0.5, roughness: 0.35 }); rumpf.rotation.x = Math.PI / 2; g.add(rumpf);
  const nase = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 20), mat(farbe, { metalness: 0.5, roughness: 0.35 })); nase.rotation.x = Math.PI / 2; nase.position.z = 3.4; g.add(nase);
  const kanzel = kugel(0.55, 0x66d0ff, 20, { metalness: 0.2, roughness: 0.1, emissive: 0x1a5a88, emissiveIntensity: 0.6 }); kanzel.scale.set(1, 0.7, 1.6); kanzel.position.set(0, 0.55, 1.4); g.add(kanzel);
  for (const s of [-1, 1]) {
    const fluegel = kiste(3.2, 0.12, 1.8, 0x9aa7bd, { metalness: 0.4 }); fluegel.position.set(s * 2, -0.1, -0.8); fluegel.rotation.z = s * -0.08; g.add(fluegel);
    const spitze = kiste(0.2, 0.8, 1.2, 0xd9473b); spitze.position.set(s * 3.5, 0.2, -1.1); g.add(spitze);
  }
  const duese = zylinder(0.9, 0.7, 0.6, 0x444a55, 20); duese.rotation.x = Math.PI / 2; duese.position.z = -2.7; g.add(duese);
  const flamme = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.75 }));
  flamme.rotation.x = -Math.PI / 2; flamme.position.z = -4; flamme.name = 'flamme'; g.add(flamme);
  return g;
}

// Portal (Ring + leuchtende Fläche)
export function portal(farbe, text) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 12, 48), mat(farbe, { emissive: farbe, emissiveIntensity: 1.2, metalness: 0.3 }));
  ring.position.y = 1.9; g.add(ring);
  const flaeche = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  flaeche.position.y = 1.9; flaeche.name = 'flaeche'; g.add(flaeche);
  const sockel = zylinder(1.8, 2, 0.25, 0x30364a, 32); sockel.position.y = 0.12; g.add(sockel);
  const s = schild(text, { groesse: 1.3 }); s.position.y = 4.2; g.add(s);
  return g;
}

// Auto (im Code gezeichnet), Form aus logik.AUTOS
export function autoModell(w) {
  const g = new THREE.Group(); const L = w.laenge, B = w.breite;
  const lack = mat(w.farbe, { metalness: 0.55, roughness: 0.3 }), glas = mat(0x223344, { metalness: 0.2, roughness: 0.1, emissive: 0x0a1622 });
  const hoch = w.form === 'bus' ? 1.5 : w.form === 'gelaende' ? 0.9 : w.form === 'sport' ? 0.5 : 0.7;
  const unten = w.form === 'gelaende' ? 0.55 : 0.35;
  const k = kiste(B, 0.6, L, lack); k.position.y = unten + 0.3; g.add(k);
  const kabL = w.form === 'bus' ? L * 0.9 : w.form === 'sport' ? L * 0.4 : L * 0.55;
  const kab = kiste(B * 0.9, hoch, kabL, glas); kab.position.set(0, unten + 0.6 + hoch / 2, w.form === 'bus' ? 0 : -L * 0.05); g.add(kab);
  const dach = kiste(B * 0.92, 0.08, kabL * 0.92, lack); dach.position.set(0, unten + 0.6 + hoch, kab.position.z); g.add(dach);
  const radGeo = new THREE.CylinderGeometry(0.38 + (w.form === 'gelaende' ? 0.12 : 0), 0.38 + (w.form === 'gelaende' ? 0.12 : 0), 0.3, 18);
  const radMat = mat(0x16181c, { roughness: 0.9 });
  g.userData.raeder = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const r = new THREE.Mesh(radGeo, radMat); r.rotation.z = Math.PI / 2; r.position.set(sx * (B / 2), unten, sz * L * 0.32); r.castShadow = true; g.add(r); g.userData.raeder.push(r);
  }
  for (const sx of [-1, 1]) {
    const l = kiste(0.3, 0.15, 0.05, 0xfff3c0, { emissive: 0xfff3c0, emissiveIntensity: 0.8 }); l.position.set(sx * B * 0.32, unten + 0.4, L / 2 + 0.01); g.add(l);
    const r = kiste(0.3, 0.15, 0.05, 0xff2a2a, { emissive: 0xff2a2a, emissiveIntensity: 0.6 }); r.position.set(sx * B * 0.32, unten + 0.4, -L / 2 - 0.01); g.add(r);
  }
  return g;
}

export function bodenGitter(groesse, farbe = 0x3a4766) {
  const gh = new THREE.GridHelper(groesse, groesse / 2, farbe, farbe); gh.material.transparent = true; gh.material.opacity = 0.35; gh.position.y = 0.01; return gh;
}
