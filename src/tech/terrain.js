// Landschaft: prozedurale Höhenkarte mit Hügeln, Wald, Jagdgebiet, Dorflichtung, Aussichtspunkt, Landeplatz (Raumschiff).
// Alles im Code erzeugt (Rauschen + Grundformen), keine fremden Texturen oder Modelle.
import * as THREE from 'three';

export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function hash2(i, j, seed) { let n = (i * 374761393 + j * 668265263 + seed * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z, seed) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(xi, zi, seed), b = hash2(xi + 1, zi, seed), c = hash2(xi, zi + 1, seed), d = hash2(xi + 1, zi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, seed, oct = 5) { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, z * f, seed + i * 17); n += a; a *= 0.5; f *= 2.03; } return s / n; }
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

/** Standard-Zonen. Shiva kann eigene übergeben (gleiche Form). Koordinaten in Metern, Welt-Mitte = 0,0. */
export const DEFAULT_ZONES = {
  village:   { x: 0,    z: 20,   r: 30, label: 'Dorf' },
  forest:    { x: -95,  z: -60,  r: 70, label: 'Wald' },
  hunting:   { x: 100,  z: -75,  r: 60, label: 'Jagdgebiet' },
  viewpoint: { x: 75,   z: 115,  r: 10, label: 'Aussichtspunkt' },
  station:   { x: -115, z: 120,  r: 22, label: 'Landeplatz' },
  future1:   { x: -185, z: -185, r: 45, label: 'Zukunft 1' },
};

/**
 * @param {{size?:number, seg?:number, seed?:number, zones?:object, lite?:boolean}} o
 * @returns {{group, mesh, getHeightAt:(x:number,z:number)=>number, heightRaw, colorAt, zones, size, half, inZone, trees}}
 */
export function createTerrain(o = {}) {
  const size = o.size ?? 480, half = size / 2, seed = o.seed ?? 7, Z = o.zones ?? DEFAULT_ZONES;
  const seg = o.seg ?? 160; // immer gerade: Leichtmodus nutzt jeden 2. Punkt (setDetail)
  const d2 = (x, z, p) => Math.hypot(x - p.x, z - p.z);
  // Zusätzliche flache Lichtungen (z. B. Orden-Hütte im Wald): [{ x, z, r }]. Höhe = Gelände in der Mitte vor dem Glätten,
  // gleiche Form wie hut.flatten / flattenHeight im Orden-Modul (voll flach bis 0.8 r, ausgeblendet bis 1.35 r).
  const clearings = (o.clearings || []).map((c) => ({ ...c }));

  // Analytische Höhe (ohne Raster). Die Spielhöhe getHeightAt() liest dagegen genau das gerenderte Dreiecksnetz.
  function heightRaw(x, z) {
    let h = (fbm(x / 120, z / 120, seed) - 0.45) * 26 + (fbm(x / 30, z / 30, seed + 5, 3) - 0.5) * 4;
    // Rand: Berge rahmen die Welt ein
    const edge = Math.max(Math.abs(x), Math.abs(z)) / half;
    h += smooth(0.78, 1.0, edge) * 45 * (0.7 + 0.6 * fbm(x / 40, z / 40, seed + 9, 3));
    // Aussichtspunkt: hoher Hügel mit flacher Kuppe
    const vp = Z.viewpoint, dv = d2(x, z, vp);
    const peak = 34 * Math.exp(-(dv * dv) / (2 * 26 * 26));
    h = Math.max(h, h * 0.4 + peak);
    if (dv < vp.r) h = h + (34 + 3 - h) * smooth(vp.r, vp.r * 0.4, dv);
    // Jagdgebiet: sanfte Wiese
    const dh = d2(x, z, Z.hunting); h = h + ((h * 0.35 + 1.5) - h) * smooth(Z.hunting.r, Z.hunting.r * 0.5, dh);
    // Flache Lichtungen: Dorf, Landeplatz, Zukunft 1 (geparkt)
    for (const k of ['village', 'station', 'future1']) {
      const p = Z[k], dd = d2(x, z, p), target = k === 'station' ? 9 : k === 'future1' ? 6 : 2;
      h = h + (target - h) * smooth(p.r * 1.35, p.r * 0.8, dd);
    }
    for (const c of clearings) { if (c.y === undefined) continue; h = h + (c.y - h) * smooth(c.r * 1.35, c.r * 0.8, d2(x, z, c)); }
    return h;
  }
  for (const c of clearings) c.y = heightRaw(c.x, c.z);

  // Raster
  const n = seg + 1, step = size / seg, H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = heightRaw(-half + i * step, -half + j * step);

  /** Höhe genau auf dem Dreiecksnetz (passt zur sichtbaren Fläche). */
  function getHeightAt(x, z) {
    let fx = (x + half) / step, fz = (z + half) / step;
    fx = Math.min(seg - 1e-4, Math.max(0, fx)); fz = Math.min(seg - 1e-4, Math.max(0, fz));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const h00 = H[j * n + i], h10 = H[j * n + i + 1], h01 = H[(j + 1) * n + i], h11 = H[(j + 1) * n + i + 1];
    return u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }
  function normalAt(x, z, out = new THREE.Vector3()) {
    const e = step * 0.5; return out.set(getHeightAt(x - e, z) - getHeightAt(x + e, z), 2 * e, getHeightAt(x, z - e) - getHeightAt(x, z + e)).normalize();
  }
  function inZone(x, z, key, k = 1) { const p = Z[key]; return p && d2(x, z, p) < p.r * k; }

  // Farbe nach Höhe, Hang und Zone (auch für die Karte genutzt)
  const C = { grass: new THREE.Color('#5d7a3a'), grass2: new THREE.Color('#7c8f45'), forest: new THREE.Color('#3f5a2c'), meadow: new THREE.Color('#8f9a52'),
    dirt: new THREE.Color('#8a7350'), rock: new THREE.Color('#77736b'), snow: new THREE.Color('#e9ecef'), plaza: new THREE.Color('#a48d68'), pad: new THREE.Color('#8e9298') };
  const _c = new THREE.Color(), _n = new THREE.Vector3();
  function colorAt(x, z, out = _c) {
    const h = getHeightAt(x, z), slope = 1 - normalAt(x, z, _n).y, t = fbm(x / 18, z / 18, seed + 3, 2);
    out.copy(C.grass).lerp(C.grass2, t);
    out.lerp(C.forest, smooth(1.05, 0.7, d2(x, z, Z.forest) / Z.forest.r));
    out.lerp(C.meadow, 0.7 * smooth(1.0, 0.6, d2(x, z, Z.hunting) / Z.hunting.r));
    out.lerp(C.plaza, 0.85 * smooth(0.75, 0.35, d2(x, z, Z.village) / Z.village.r));
    out.lerp(C.pad, 0.8 * smooth(0.8, 0.5, d2(x, z, Z.station) / Z.station.r));
    out.lerp(C.dirt, smooth(0.12, 0.3, slope) * 0.8);
    out.lerp(C.rock, smooth(0.25, 0.5, slope) + smooth(26, 40, h) * 0.6);
    out.lerp(C.snow, smooth(42, 55, h));
    return out;
  }

  // Netz (eigene Geometrie in XZ, Dreiecke passend zu getHeightAt)
  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = new (n * n > 65535 ? Uint32Array : Uint16Array)(seg * seg * 6);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const x = -half + i * step, z = -half + j * step; pos[k * 3] = x; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = z;
    colorAt(x, z); col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b;
  }
  for (let j = 0, t = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1; // a=(i,j) b=(i+1,j) c=(i,j+1) d=(i+1,j+1)
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d;
  }
  // grobes Netz (jeder 2. Punkt) für den Leichtmodus: gleiche Punkte, ein Viertel der Dreiecke
  const half2 = seg / 2, idxLite = new (n * n > 65535 ? Uint32Array : Uint16Array)(half2 * half2 * 6);
  for (let j = 0, t = 0; j < seg; j += 2) for (let i = 0; i < seg; i += 2) {
    const a = j * n + i, b = a + 2, c = a + 2 * n, d = c + 2;
    idxLite[t++] = a; idxLite[t++] = c; idxLite[t++] = b; idxLite[t++] = b; idxLite[t++] = c; idxLite[t++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fullIndex = new THREE.BufferAttribute(idx, 1), liteIndex = new THREE.BufferAttribute(idxLite, 1);
  geo.setIndex(o.lite ? liteIndex : fullIndex);
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true; mesh.name = 'terrain';
  const group = new THREE.Group(); group.add(mesh);

  // Wasser (ein See im Tal neben dem Dorf)
  const water = new THREE.Mesh(new THREE.CircleGeometry(26, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3d6f8a', transparent: true, opacity: 0.82 }));
  water.position.set(45, 0, 40); water.position.y = Math.min(getHeightAt(45, 40) + 0.6, 1.2);
  // nur zeigen, wenn dort eine Senke ist
  if (getHeightAt(45, 40) < 1) group.add(water);

  const trees = createForest({ getHeightAt, normalAt, inZone, Z, half, seed, lite: o.lite, d2, clearings });
  group.add(trees.group);

  /** Detailstufe umschalten (Leichtmodus zur Laufzeit): grobes oder feines Geländenetz. */
  function setDetail(lite) { geo.setIndex(lite ? liteIndex : fullIndex); geo.computeVertexNormals(); }
  return { group, mesh, getHeightAt, normalAt, heightRaw, colorAt, zones: Z, size, half, inZone, trees, setDetail, clearings };
}

// ---------- Bäume und Felsen (Instanzen: wenige Draw Calls) ----------
function createForest({ getHeightAt, normalAt, inZone, Z, half, seed, lite, d2, clearings = [] }) {
  const inClearing = (x, z) => clearings.some((c) => d2(x, z, c) < c.r * 1.25);
  const r = rng(seed * 31 + 1), group = new THREE.Group(), list = [], rocks = [];
  const want = lite ? 520 : 1100, nrm = new THREE.Vector3();
  let tries = 0;
  while (list.length < want && tries++ < want * 12) {
    const x = (r() * 2 - 1) * (half - 12), z = (r() * 2 - 1) * (half - 12);
    if (inClearing(x, z) || inZone(x, z, 'village', 1.15) || inZone(x, z, 'station', 1.4) || inZone(x, z, 'future1', 1.2) || inZone(x, z, 'viewpoint', 1.6)) continue;
    const forest = inZone(x, z, 'forest'), hunt = inZone(x, z, 'hunting');
    const p = forest ? 0.95 : hunt ? 0.05 : 0.16;
    if (r() > p) continue;
    const h = getHeightAt(x, z); if (h > 38 || normalAt(x, z, nrm).y < 0.8) continue;
    if (list.some((t) => Math.abs(t.x - x) < 3.2 && Math.abs(t.z - z) < 3.2)) continue;
    list.push({ x, z, y: h, s: 0.75 + r() * 0.6, rot: r() * 6.283, kind: r() < (forest ? 0.65 : 0.35) ? 'fir' : 'leaf', forest, alive: true });
  }
  for (let i = 0; i < (lite ? 60 : 140); i++) {
    const x = (r() * 2 - 1) * (half - 8), z = (r() * 2 - 1) * (half - 8);
    if (inClearing(x, z) || inZone(x, z, 'village', 1.1) || inZone(x, z, 'station', 1.3)) continue;
    rocks.push({ x, z, y: getHeightAt(x, z), s: 0.5 + r() * 1.6, rot: r() * 6.283 });
  }
  const firs = list.filter((t) => t.kind === 'fir'), leafs = list.filter((t) => t.kind === 'leaf');
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 3, lite ? 5 : 7).translate(0, 1.5, 0);
  const firGeo = mergeCones(lite);
  const leafGeo = new THREE.IcosahedronGeometry(1.9, lite ? 0 : 1).scale(1, 1.15, 1).translate(0, 4.4, 0);
  const rockGeo = new THREE.DodecahedronGeometry(1, 0).scale(1, 0.7, 1);
  const mk = (geo, color, count) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), Math.max(1, count)); m.castShadow = !lite; m.receiveShadow = false; m.frustumCulled = false; group.add(m); return m; };
  const trunks = mk(trunkGeo, '#5a4128', list.length), firM = mk(firGeo, '#ffffff', firs.length), leafM = mk(leafGeo, '#ffffff', leafs.length), rockM = mk(rockGeo, '#7d7a74', rocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  list.forEach((t, i) => { t.i = i; });
  firs.forEach((t, i) => { t.ci = i; t.cm = firM; c.setHSL(0.27 + r() * 0.05, 0.38, 0.2 + r() * 0.08); firM.setColorAt(i, c); });
  leafs.forEach((t, i) => { t.ci = i; t.cm = leafM; c.setHSL(0.2 + r() * 0.08, 0.42, 0.28 + r() * 0.1); leafM.setColorAt(i, c); });
  function place(t, scale) {
    q.setFromAxisAngle(up, t.rot); s.setScalar(t.s * scale * 1.3); p.set(t.x, t.y - 0.2, t.z);
    m4.compose(p, q, s); trunks.setMatrixAt(t.i, m4); t.cm.setMatrixAt(t.ci, m4);
  }
  list.forEach((t) => { t.near = false; place(t, 1); });
  rocks.forEach((k, i) => { q.setFromAxisAngle(up, k.rot); s.setScalar(k.s); p.set(k.x, k.y + k.s * 0.2, k.z); m4.compose(p, q, s); rockM.setMatrixAt(i, m4); });
  for (const m of [trunks, firM, leafM, rockM]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); }
  /** Baum fällen/nachwachsen lassen (Holzsammeln). */
  const show = (t) => (t.alive && !t.near ? 1 : 0);
  function setTreeAlive(t, on) { t.alive = on; place(t, show(t)); trunks.instanceMatrix.needsUpdate = true; t.cm.instanceMatrix.needsUpdate = true; if (onChange) onChange(t); }
  /** Baum durch ein detailliertes Modell ersetzt (nah) oder wieder als einfache Form zeigen (fern). */
  function setNear(t, on) { if (t.near === on) return; t.near = on; place(t, show(t)); trunks.instanceMatrix.needsUpdate = true; t.cm.instanceMatrix.needsUpdate = true; }
  let onChange = null;
  /** Bäume in Radius r um x,z */
  function near(x, z, rad) { return list.filter((t) => d2(x, z, t) < rad); }
  return { group, list, rocks, setTreeAlive, setNear, near, crownMats: [firM.material, leafM.material], set onChange(f) { onChange = f; } };
}
function mergeCones(lite) {
  const segs = lite ? 6 : 9, parts = [[2.2, 3.2, 2.6], [1.7, 2.8, 4.1], [1.1, 2.2, 5.5]];
  const geos = parts.map(([rad, h, y]) => new THREE.ConeGeometry(rad, h, segs).translate(0, y, 0));
  // einfache Zusammenführung (ohne BufferGeometryUtils)
  let total = 0; geos.forEach((g) => { total += g.index.count; });
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g of geos) { const a = g.attributes; pos.push(...a.position.array); nor.push(...a.normal.array); for (const v of g.index.array) idx.push(v + off); off += a.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setIndex(idx);
  return m;
}
