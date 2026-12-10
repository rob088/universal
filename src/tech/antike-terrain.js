// Antike-Welt (V3.1): eigenes Gelände mit Stadtebene, Olivenhain, Marmorbruch, Landeplatz und Küste im Osten.
// Gleiche Schnittstelle wie createTerrain() aus terrain.js, damit Kamera, Steuerung, Karte und Interaktion unverändert laufen.
// Alles im Code erzeugt (Rauschen + Grundformen), keine fremden Texturen oder Modelle.
import * as THREE from 'three';

function hash2(i, j, seed) { let n = (i * 374761393 + j * 668265263 + seed * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z, seed) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(xi, zi, seed), b = hash2(xi + 1, zi, seed), c = hash2(xi, zi + 1, seed), d = hash2(xi + 1, zi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, seed, oct = 4) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, z * f, seed + i * 17); n += a; a *= 0.5; f *= 2.03; } return s / n; }
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** Zonen der Antike. Stadt-Mitte = Forum (0,0); Tempel im Norden (-z), Stadttor im Süden (+z). Meer im Osten (+x). */
export const ANTIKE_ZONES = {
  city:     { x: 0,   z: 0,    r: 100, y: 2, label: 'Stadt' },
  landing:  { x: 0,   z: 104,  r: 14,  y: 2, label: 'Landeplatz' },
  olives:   { x: -104, z: 34,  r: 36,  label: 'Olivenhain' },
  quarry:   { x: -88, z: -112, r: 22,  y: 9, label: 'Marmorbruch' },
  coast:    { x: 128, z: 0,    r: 30,  label: 'Küste' },
};
export const SEA_LEVEL = 0;

/** @param {{lite?:boolean, size?:number, seed?:number}} o */
export function createAntikeTerrain(o = {}) {
  const size = o.size ?? 360, half = size / 2, seed = o.seed ?? 21, Z = ANTIKE_ZONES;
  const seg = o.seg ?? 144; // gerade: Leichtmodus nutzt jeden 2. Punkt
  const d2 = (x, z, p) => Math.hypot(x - p.x, z - p.z);
  /** 0 = Land, 1 = offenes Meer (Küstenlinie leicht gewellt) */
  const seaK = (x, z) => smooth(Z.coast.x - 26, Z.coast.x + 6, x + (fbm(z / 40, 3.1, seed + 4, 3) - 0.5) * 36 - Math.max(0, z - 60) * 0.25);

  function heightRaw(x, z) {
    let h = 3 + (fbm(x / 90, z / 90, seed) - 0.45) * 16 + (fbm(x / 24, z / 24, seed + 5, 3) - 0.5) * 2.5;
    // Berge rahmen Westen, Norden und Süden ein (nicht das Meer im Osten)
    const edge = Math.max(Math.max(0, -x), Math.abs(z)) / half;
    h += smooth(0.74, 1.0, edge) * 34 * (0.7 + 0.6 * fbm(x / 40, z / 40, seed + 9, 3)) * (1 - smooth(40, 110, x));
    // Hügel im Nordwesten mit dem Marmorbruch (Plateau)
    const dq = d2(x, z, Z.quarry); h += 16 * Math.exp(-(dq * dq) / (2 * 34 * 34));
    h = h + (Z.quarry.y - h) * smooth(Z.quarry.r * 1.3, Z.quarry.r * 0.7, dq);
    // Olivenhain: sanfter Hang
    const dol = d2(x, z, Z.olives); h = h + ((h * 0.35 + 2.6) - h) * smooth(Z.olives.r * 1.2, Z.olives.r * 0.5, dol);
    // flach: Stadt (wie flattenHeight im Stadtmodul: voll flach bis 0.8 r), Landeplatz
    for (const k of ['city', 'landing']) { const p = Z[k], dd = d2(x, z, p); h = h + (p.y - h) * smooth(p.r * 1.35, p.r * 0.8, dd); }
    // Küste: Strand, dann Meeresboden
    const sk = seaK(x, z); h = h * (1 - sk) + (-5) * sk;
    return h;
  }

  const n = seg + 1, step = size / seg, H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = heightRaw(-half + i * step, -half + j * step);
  /** Höhe auf dem gerenderten Netz */
  function meshHeight(x, z) {
    let fx = (x + half) / step, fz = (z + half) / step;
    fx = Math.min(seg - 1e-4, Math.max(0, fx)); fz = Math.min(seg - 1e-4, Math.max(0, fz));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const h00 = H[j * n + i], h10 = H[j * n + i + 1], h01 = H[(j + 1) * n + i], h11 = H[(j + 1) * n + i + 1];
    return u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }
  // Überlagerung (Stufen, Podeste der Stadt): wird vom Spielmodul gesetzt
  let overlay = null;
  function getHeightAt(x, z) { if (overlay) { const v = overlay(x, z); if (v !== null && v !== undefined) return v; } return meshHeight(x, z); }
  function normalAt(x, z, out = new THREE.Vector3()) { const e = step * 0.5; return out.set(meshHeight(x - e, z) - meshHeight(x + e, z), 2 * e, meshHeight(x, z - e) - meshHeight(x, z + e)).normalize(); }
  function inZone(x, z, key, k = 1) { const p = Z[key]; return !!p && d2(x, z, p) < p.r * k; }

  const C = { grass: new THREE.Color('#9fae5a'), dry: new THREE.Color('#c2b673'), olive: new THREE.Color('#8e9a55'), sand: new THREE.Color('#e6d49b'),
    wet: new THREE.Color('#bfae7c'), rock: new THREE.Color('#b3ab98'), marble: new THREE.Color('#e2ded2'), plaza: new THREE.Color('#cdbb90'), pad: new THREE.Color('#bdb6a6'), deep: new THREE.Color('#2f6f8f') };
  const _c = new THREE.Color(), _n = new THREE.Vector3();
  function colorAt(x, z, out = _c) {
    const h = meshHeight(x, z), slope = 1 - normalAt(x, z, _n).y, t = fbm(x / 16, z / 16, seed + 3, 2);
    out.copy(C.grass).lerp(C.dry, t * 0.8);
    out.lerp(C.olive, 0.6 * smooth(1.05, 0.6, d2(x, z, Z.olives) / Z.olives.r));
    out.lerp(C.plaza, 0.55 * smooth(0.8, 0.5, d2(x, z, Z.city) / Z.city.r));
    out.lerp(C.pad, 0.8 * smooth(1.0, 0.6, d2(x, z, Z.landing) / Z.landing.r));
    out.lerp(C.rock, smooth(0.14, 0.38, slope) * 0.9 + smooth(20, 34, h) * 0.6);
    out.lerp(C.marble, 0.85 * smooth(1.0, 0.55, d2(x, z, Z.quarry) / Z.quarry.r));
    const sk = seaK(x, z); out.lerp(C.sand, smooth(0.0, 0.25, sk) * (1 - smooth(0.5, 0.9, sk)) + smooth(1.6, 0.4, h) * (1 - sk) * 0.6);
    if (h < SEA_LEVEL - 0.2) out.lerp(C.deep, smooth(-0.2, -3, h));
    return out;
  }

  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = new (n * n > 65535 ? Uint32Array : Uint16Array)(seg * seg * 6);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const x = -half + i * step, z = -half + j * step; pos[k * 3] = x; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = z;
    colorAt(x, z); col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b;
  }
  for (let j = 0, t = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d; }
  const h2 = seg / 2, idxLite = new (n * n > 65535 ? Uint32Array : Uint16Array)(h2 * h2 * 6);
  for (let j = 0, t = 0; j < seg; j += 2) for (let i = 0; i < seg; i += 2) { const a = j * n + i, b = a + 2, c = a + 2 * n, d = c + 2; idxLite[t++] = a; idxLite[t++] = c; idxLite[t++] = b; idxLite[t++] = b; idxLite[t++] = c; idxLite[t++] = d; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fullIndex = new THREE.BufferAttribute(idx, 1), liteIndex = new THREE.BufferAttribute(idxLite, 1);
  geo.setIndex(o.lite ? liteIndex : fullIndex); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.receiveShadow = true; mesh.name = 'terrain';
  const group = new THREE.Group(); group.add(mesh);
  // Meer: eine große Fläche auf Meereshöhe (wenige Dreiecke)
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(size * 2.2, size * 2.2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3f8fb5', transparent: true, opacity: 0.86 }));
  sea.position.set(half * 0.9, SEA_LEVEL, 0); sea.name = 'meer'; group.add(sea);

  // Schnittstelle wie terrain.js (keine Wald-Bäume in der Antike; Olivenbäume setzt das Spielmodul)
  const trees = { group: new THREE.Group(), list: [], rocks: [], setTreeAlive() {}, setNear() {}, near: () => [], crownMats: [], onChange: null };
  function setDetail(lite) { geo.setIndex(lite ? liteIndex : fullIndex); geo.computeVertexNormals(); }
  return { group, mesh, sea, getHeightAt, meshHeight, normalAt, heightRaw, colorAt, zones: Z, size, half, inZone, trees, setDetail, seaK,
    setOverlay(f) { overlay = f; }, getOverlay: () => overlay, isWater: (x, z) => meshHeight(x, z) < SEA_LEVEL + 0.35 };
}
