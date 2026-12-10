// V5 · Galeere, Anleger und Kapitän: prozedurale Geometrie (three.js-Grundformen), Vertexfarben, EIN Mesh je Aufbau.
// Keine fremden Modelle, keine Texturen. Rumpf zeigt lokal nach +Z, Wasserlinie bei y = 0.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
const FARBE = {
  rumpf: C('#6b4428'), rumpf2: C('#4e301c'), deck: C('#a7804f'), gold: C('#c9a24e'), segel: C('#ece2c8'), streifen: C('#a8402e'),
  mast: C('#5a3b22'), ruder: C('#8a6a44'), steg: C('#7d5d3c'), pfahl: C('#4a3424'), auge: C('#f2ede2'), augeD: C('#1d2a3a'),
  haut: C('#d9b08c'), tunika: C('#2f5f8f'), mantel: C('#7a2f24'), muetze: C('#3a2a1e'), bart: C('#5a4a3a'),
};
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export const mtx = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

/** Sammelt Dreiecke mit Vertexfarben und ergibt eine BufferGeometry (ein Draw-Call). */
export class Werkstatt {
  constructor() { this.p = []; this.c = []; }
  add(geo, m, col) {
    const g = geo.index ? geo.toNonIndexed() : geo; const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); this.c.push(col.r, col.g, col.b); }
    if (g !== geo) g.dispose(); geo.dispose();
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}

/** Rumpf: Kasten mit Spanten, zu Bug und Heck verjüngt und hochgezogen. */
function rumpf(w, lite) {
  const L = 14, B = 3.2, H = 1.7, seg = lite ? 6 : 12;
  const g = new THREE.BoxGeometry(B, H, L, 1, 2, seg); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) / (L / 2), y = p.getY(i) / (H / 2); // -1..1
    const breite = Math.cos(Math.min(1, Math.abs(z)) * 1.25) * 0.92 + 0.08; // spitz an den Enden
    const kiel = y < 0 ? 0.55 + 0.45 * (1 - Math.abs(z)) : 1; // Boden schmaler
    p.setX(i, p.getX(i) * breite * kiel);
    p.setY(i, p.getY(i) + Math.pow(Math.abs(z), 3) * 0.9 + 0.25);
  }
  w.add(g, mtx(0, 0, 0), FARBE.rumpf);
  // dunkler Streifen über der Wasserlinie, Deck
  w.add(new THREE.BoxGeometry(B * 0.97, 0.18, L * 0.86), mtx(0, 0.05, 0), FARBE.rumpf2);
  w.add(new THREE.BoxGeometry(B * 0.86, 0.12, L * 0.8), mtx(0, 1.12, 0), FARBE.deck);
  // Rammsporn (Bug) und hochgezogenes Heck
  w.add(new THREE.ConeGeometry(0.32, 1.8, lite ? 5 : 8).rotateX(Math.PI / 2), mtx(0, 0.15, L / 2 + 0.55), FARBE.gold);
  for (let k = 0; k < (lite ? 3 : 5); k++) { const t = k / (lite ? 2 : 4); w.add(new THREE.BoxGeometry(0.28, 0.5, 0.5), mtx(0, 1.9 + t * 1.3, -L / 2 - 0.1 + t * 0.6, 1, 1, 1, -0.5 - t * 0.9), FARBE.rumpf); }
  // Augen am Bug
  for (const sx of [-1, 1]) {
    w.add(new THREE.CircleGeometry(0.32, lite ? 6 : 10).rotateY(sx * Math.PI / 2), mtx(sx * 0.62, 1.05, L / 2 - 1.3), FARBE.auge);
    w.add(new THREE.CircleGeometry(0.16, lite ? 5 : 8).rotateY(sx * Math.PI / 2), mtx(sx * 0.64, 1.05, L / 2 - 1.3), FARBE.augeD);
  }
  // Ruder (Riemen) zu beiden Seiten
  const n = lite ? 5 : 8;
  for (const sx of [-1, 1]) for (let k = 0; k < n; k++) {
    const z = -4.2 + k * (8.4 / (n - 1));
    w.add(new THREE.BoxGeometry(0.08, 0.08, 4.2), mtx(sx * 2.4, 0.55, z, 1, 1, 1, 0, sx * Math.PI / 2, sx * -0.45), FARBE.ruder);
  }
  // Steuerruder am Heck
  for (const sx of [-1, 1]) w.add(new THREE.BoxGeometry(0.1, 2.2, 0.5), mtx(sx * 1.25, 0.4, -L / 2 + 0.9, 1, 1, 1, 0.5), FARBE.ruder);
  // Mast, Rah, Segel mit Streifen
  w.add(new THREE.CylinderGeometry(0.12, 0.17, 9, lite ? 5 : 8), mtx(0, 5.6, 0.6), FARBE.mast);
  w.add(new THREE.CylinderGeometry(0.08, 0.08, 7.2, lite ? 4 : 6).rotateZ(Math.PI / 2), mtx(0, 9.2, 0.6), FARBE.mast);
  w.add(new THREE.BoxGeometry(6.6, 4.4, 0.06), mtx(0, 6.95, 0.75), FARBE.segel);
  for (const y of [6.0, 7.9]) w.add(new THREE.BoxGeometry(6.62, 0.5, 0.08), mtx(0, y, 0.75), FARBE.streifen);
  // Reling (goldene Leiste)
  for (const sx of [-1, 1]) w.add(new THREE.BoxGeometry(0.08, 0.08, 10.5), mtx(sx * 1.38, 1.55, 0), FARBE.gold);
}

/** Kapitän (eigene Figur aus Grundformen): Beine, Tunika, Mantel, Kopf, Bart, Mütze. Fußpunkt bei (x, y, z). */
function kapitaen(w, x, y, z, ry, lite) {
  const s = lite ? 6 : 10, F = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(1, 1, 1));
  const at = (m) => new THREE.Matrix4().multiplyMatrices(F, m);
  for (const sx of [-0.13, 0.13]) w.add(new THREE.CylinderGeometry(0.08, 0.09, 0.8, s), at(mtx(sx, 0.4, 0)), FARBE.muetze);
  w.add(new THREE.CylinderGeometry(0.24, 0.3, 0.75, s), at(mtx(0, 1.15, 0)), FARBE.tunika);
  w.add(new THREE.CylinderGeometry(0.27, 0.33, 0.6, s, 1, true), at(mtx(0, 1.25, -0.04)), FARBE.mantel);
  for (const sx of [-1, 1]) w.add(new THREE.CylinderGeometry(0.06, 0.07, 0.62, s), at(mtx(sx * 0.31, 1.18, 0, 1, 1, 1, 0, 0, sx * 0.18)), FARBE.tunika);
  w.add(new THREE.SphereGeometry(0.17, s, lite ? 5 : 8), at(mtx(0, 1.7, 0)), FARBE.haut);
  w.add(new THREE.SphereGeometry(0.12, s, lite ? 4 : 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), at(mtx(0, 1.66, 0.06)), FARBE.bart);
  w.add(new THREE.CylinderGeometry(0.15, 0.19, 0.14, s), at(mtx(0, 1.86, 0)), FARBE.muetze);
}

/** Steg vom Ufer zum Heck: Bohlen auf Pfählen, Länge entlang -Z lokal. */
function steg(w, laenge, lite, z0) {
  w.add(new THREE.BoxGeometry(1.6, 0.14, laenge), mtx(0, 0.95, z0 - laenge / 2), FARBE.steg);
  const n = Math.max(2, Math.round(laenge / 3));
  for (let k = 0; k <= n; k++) for (const sx of [-0.7, 0.7]) w.add(new THREE.CylinderGeometry(0.1, 0.1, 2.4, lite ? 4 : 6), mtx(sx, 0, z0 - k * (laenge / n)), FARBE.pfahl);
}

const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

/**
 * Galeere bauen. o.steg = Steglänge (m) vom Heck Richtung Land (lokal -Z) oder 0; o.kapitaen = 'deck' | 'steg' | null.
 * Liefert THREE.Mesh (1 Draw-Call, wirft keinen Schatten: Budget). mesh.userData.stats = { dreiecke }.
 */
export function buildGaleere(o = {}) {
  const lite = !!o.lite, w = new Werkstatt();
  rumpf(w, lite);
  if (o.steg) steg(w, o.steg, lite, -7.2);
  if (o.kapitaen === 'deck') kapitaen(w, 0, 1.18, -4.6, 0, lite);
  if (o.kapitaen === 'steg') kapitaen(w, 0.45, 1.02, -7.2 - Math.max(1.5, (o.steg || 0) - 1.6), Math.PI, lite);
  const g = w.geometry();
  const mesh = new THREE.Mesh(g, MAT); mesh.castShadow = false; mesh.receiveShadow = !lite; mesh.name = o.name || 'galeere';
  mesh.userData.stats = { dreiecke: g.attributes.position.count / 3 };
  return mesh;
}
/** Deckplatz für die Spielfigur (lokal), Heckbereich. */
export const DECK = { x: 0, y: 1.18, z: -3.2 };
