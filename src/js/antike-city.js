// Antike Stadt: Säulen, Forum mit Stoa, Tempel, Stadthäuser, Stadttor mit Mauer und Pflasterwege.
// Reines ES-Modul, kein Build-Schritt. Alles prozedural (keine Modelle, keine Texturen).
// Einheiten: Meter. +x = Ost, -z = Nord. Die Hauptachse läuft vom Stadttor (Süden) über das Forum zum Tempel (Norden).
//
//   import { buildAntikeCity } from './antike-city.js';
//   const city = buildAntikeCity(scene, { origin: {x, z}, heightFn, lite, scale: 1 });
//
// Rückgabe: { group, colliders, pois, groundAt, bounds, flatten, stats, dispose }
import * as THREE_DEFAULT from 'three';

let T = THREE_DEFAULT; // wird pro Aufruf auf opts.THREE gesetzt (falls übergeben)

const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Gelände an die Stadt anpassen: gleiche Form wie die Zonen in tech/terrain.js (voll flach bis 0.8 r, ausgeblendet bis 1.35 r). */
export function flattenHeight(h, x, z, zone) {
  const d = Math.hypot(x - zone.x, z - zone.z);
  return h + (zone.y - h) * smooth(zone.r * 1.35, zone.r * 0.8, d);
}

/**
 * Kollisionsformen (Kreis/Box) in Kreise {x,z,r,id} umrechnen. Das ist das Format von PlayerController.colliders
 * in tech/player.js (pushOut arbeitet mit Kreisen).
 */
export function collidersToCircles(colliders, opts = {}) {
  const maxR = opts.maxR ?? 1.2, out = [];
  for (const c of colliders) {
    if (c.type === 'circle') { out.push({ x: c.x, z: c.z, r: c.r, id: c.id }); continue; }
    const r = Math.max(0.35, Math.min(c.hx, c.hz, maxR)), step = r * 1.5;
    const cs = Math.cos(c.rot), sn = Math.sin(c.rot); // Box-Achse x = (cos, -sin), Achse z = (sin, cos)
    const nx = Math.max(1, Math.ceil((2 * Math.max(0, c.hx - r)) / step) + 1), nz = Math.max(1, Math.ceil((2 * Math.max(0, c.hz - r)) / step) + 1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lx = nx === 1 ? 0 : -(c.hx - r) + (2 * (c.hx - r) * i) / (nx - 1);
      const lz = nz === 1 ? 0 : -(c.hz - r) + (2 * (c.hz - r) * j) / (nz - 1);
      out.push({ x: c.x + lx * cs + lz * sn, z: c.z - lx * sn + lz * cs, r, id: c.id });
    }
  }
  return out;
}

// ---------- kleine Helfer ----------
function mtx(x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0) {
  return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(sx, sy, sz));
}
const frame = (x, z, ry = 0) => mtx(x, 0, z, 1, 1, 1, ry);
const yawOf = (F) => Math.atan2(F.elements[8], F.elements[10]);
function slopeBasis(X, Z) {
  X = X.clone().normalize(); Z = Z.clone().normalize();
  const Y = new T.Vector3().crossVectors(Z, X);
  if (Y.y < 0) { X.negate(); Y.negate(); }
  return new T.Matrix4().makeBasis(X, Y, Z);
}

/** Sammelt Dreiecke (mit Farbe je Aufruf) zu einer einzigen Geometrie. */
class GB {
  constructor(rnd) { this.p = []; this.n = []; this.c = []; this.rnd = rnd; }
  add(geo, color, M, jit = 0.03) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (M) g.applyMatrix4(M);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    const c = color.isColor ? color : new T.Color(color);
    const k = 1 + (this.rnd() - 0.5) * 2 * jit;
    const r = Math.min(1, c.r * k), gg = Math.min(1, c.g * k), b = Math.min(1, c.b * k);
    for (let i = 0; i < p.length; i += 3) { this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(r, gg, b); }
    g.dispose();
  }
  get triangles() { return this.p.length / 9; }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

const PAL = {
  marble: '#efe8d6', marble2: '#e2d8c0', stone: '#d6cab0', stone2: '#c9bc9f', stone3: '#bdb094', base: '#9c917b', bed: '#a39880',
  wall: ['#eee3cb', '#e8dcc2', '#f1e8d3', '#e3d6b8'], wood: '#6e4a2e', dark: '#2f3a4a', terracotta: '#a95a38', roofUnder: '#8a5a3e',
  bronze: '#8d7140', gold: '#d3a63c', water: '#4aa9d8', flame: '#ee8a2e', slate: '#6f7f8f', tymp: '#b3c0c4',
  pave: ['#d4c6a4', '#c7b995'], pathc: '#c9b88f', tileC: ['#b5603c', '#c26b44', '#a8553a', '#bf7a4c'],
};

// ---------- Hauptfunktion ----------
export function buildAntikeCity(scene, opts = {}) {
  T = opts.THREE || THREE_DEFAULT;
  const lite = !!opts.lite;
  const scale = opts.scale ?? 1;
  const origin = opts.origin || { x: 0, z: 0 };
  const heightFn = opts.heightFn || (() => 0);
  const y0 = opts.y ?? heightFn(origin.x, origin.z);
  const rnd = mulberry(opts.seed ?? 11);
  const shadows = opts.shadows ?? !lite;
  const ox = origin.x, oz = origin.z;

  const gb = new GB(rnd);
  const colliders = [], pois = [], surfaces = [];
  const inst = { doric: [], ionic: [], tiles: [], slabs: [] };
  const own = []; // Geometrien/Materialien, die dispose() freigeben muss

  // --- Weltkoordinaten ---
  const wx = (lx) => ox + lx * scale, wz = (lz) => oz + lz * scale;
  const toW = (F, cx, cz) => { const v = new T.Vector3(cx, 0, cz).applyMatrix4(F); return [wx(v.x), wz(v.z)]; };
  const colBox = (id, F, cx, cz, hx, hz, ry = 0) => { const [x, z] = toW(F, cx, cz); colliders.push({ type: 'box', id, x, z, hx: hx * scale, hz: hz * scale, rot: yawOf(F) + ry }); };
  const colCircle = (id, F, cx, cz, r) => { const [x, z] = toW(F, cx, cz); colliders.push({ type: 'circle', id, x, z, r: r * scale }); };
  const surfaceCircle = (cx, cz, r, y) => { surfaces.push({ x: cx, z: cz, r, hx: 0, hz: 0, rot: 0, y }); };
  const surface = (F, cx, cz, hx, hz, y) => { const v = new T.Vector3(cx, 0, cz).applyMatrix4(F); surfaces.push({ x: v.x, z: v.z, hx, hz, rot: yawOf(F), y }); };
  const poi = (id, lx, lz, de, en, r, extra = {}) => { pois.push({ id, type: 'landmark', x: wx(lx), z: wz(lz), y: y0 + (surfAt(lx, lz) ?? 0) * scale, radius: r * scale, r: r * scale, label_en: en, label_de: de, ...extra }); };
  function surfAt(lx, lz) {
    let best = null;
    for (const s of surfaces) {
      const dx = lx - s.x, dz = lz - s.z, cs = Math.cos(s.rot), sn = Math.sin(s.rot);
      const u = dx * cs - dz * sn, v = dx * sn + dz * cs;
      const inside = s.r !== undefined ? Math.hypot(dx, dz) <= s.r : Math.abs(u) <= s.hx && Math.abs(v) <= s.hz;
      if (inside && (best === null || s.y > best)) best = s.y;
    }
    return best;
  }

  // --- Formen ---
  const boxG = new T.BoxGeometry(1, 1, 1);
  const unitCyl = (seg) => new T.CylinderGeometry(1, 1, 1, seg);
  own.push(boxG);
  /** Quader: Mitte (cx,cz), Unterkante y */
  const bx = (F, cx, y, cz, w, h, d, color, ry = 0, jit) => gb.add(boxG, color, F.clone().multiply(mtx(cx, y + h / 2, cz, w, h, d, ry)), jit);
  const cyl = (F, cx, y, cz, rt, rb, h, seg, color, open = false, jit) => gb.add(new T.CylinderGeometry(rt, rb, h, seg, 1, open), color, F.clone().multiply(mtx(cx, y + h / 2, cz)), jit);
  const sph = (F, cx, cy, cz, r, color, ws = 8, hs = 6, sy = 1) => gb.add(new T.SphereGeometry(r, ws, hs), color, F.clone().multiply(mtx(cx, cy, cz, 1, sy, 1)));
  const found = (F, cx, cz, w, d, top = 0) => bx(F, cx, -1.8, cz, w, 1.8 + top, d, PAL.base, 0, 0.02);
  const prismTri = (w, h, d) => { // Dreieck (x,y) entlang z extrudiert, z von 0 bis d
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  };

  // --- Dachflächen ---
  /** Schräge Platte; A = Punkt auf der Oberseite (Kante oben), X = Breitenrichtung, Z = Gefälle */
  function slopeSlab(F, A, X, Z, w, l, t, color) {
    const B = slopeBasis(X, Z);
    const Y = new T.Vector3().setFromMatrixColumn(B, 1);
    const c = A.clone().addScaledVector(X.clone().normalize(), w / 2).addScaledVector(Z.clone().normalize(), l / 2).addScaledVector(Y, -t / 2);
    const M = new T.Matrix4().multiplyMatrices(new T.Matrix4().makeTranslation(c.x, c.y, c.z), B.clone().multiply(new T.Matrix4().makeScale(w, t, l)));
    gb.add(boxG, color, F.clone().multiply(M), 0.02);
  }
  /** Ziegelreihen (Instanzen) auf einer Dachfläche. */
  function tileRect(F, A, X, Z, w, l, tw = 0.9) {
    if (lite) return;
    const Xn = X.clone().normalize(), Zn = Z.clone().normalize(), B = slopeBasis(Xn, Zn);
    const nx = Math.max(1, Math.round(w / tw)), nz = Math.max(1, Math.round(l / 1.0));
    const cw = w / nx, pitch = l / nz;
    for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
      const p = A.clone().addScaledVector(Xn, (c + 0.5) * cw).addScaledVector(Zn, r * pitch);
      const M = new T.Matrix4().multiplyMatrices(new T.Matrix4().makeTranslation(p.x, p.y, p.z), B.clone().multiply(new T.Matrix4().makeScale(cw * 0.96, 1, pitch * 1.3)));
      const col = new T.Color(PAL.tileC[(rnd() * PAL.tileC.length) | 0]).multiplyScalar(0.92 + rnd() * 0.16);
      inst.tiles.push({ m: F.clone().multiply(M), c: col });
    }
  }
  /** Satteldach, First entlang z, Traufe auf Höhe y. */
  function gableRoof(F, W, L, y, rise, ov, color = PAL.roofUnder, fill = null) {
    const half = W / 2 + ov, S = Math.hypot(half, rise), a = Math.atan2(rise, half), zmax = L / 2 + ov;
    for (const s of [1, -1]) {
      const A = new T.Vector3(0, y + rise, -zmax), X = new T.Vector3(0, 0, 1), Z = new T.Vector3(s * Math.cos(a), -Math.sin(a), 0);
      slopeSlab(F, A, X, Z, 2 * zmax, S, 0.25, lite ? PAL.tileC[0] : color);
      tileRect(F, A, X, Z, 2 * zmax, S);
    }
    bx(F, 0, y + rise - 0.04, 0, 0.34, 0.3, 2 * zmax + 0.1, PAL.tileC[2], 0, 0.02);
    if (fill) gb.add(prismTri(W, rise - 0.25, L), fill, F.clone().multiply(mtx(0, y, -L / 2)), 0.01); // Giebelwand unter dem Dach
  }

  // ---------- Säulen ----------
  function doricGeo(h, rb, seg, flute) {
    const g = new GB(() => 0.5), capH = 0.3, abH = 0.28, shH = h - capH - abH, rt = rb * 0.8;
    const sh = new T.CylinderGeometry(rt, rb, shH, seg, flute ? 2 : 1, true);
    if (flute) {
      const p = sh.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const xi = i % (seg + 1), row = Math.floor(i / (seg + 1));
        const f = (xi % 2 ? 0.9 : 1) * (row === 1 ? 1.035 : 1);
        p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
      }
    }
    g.add(sh, PAL.marble, mtx(0, shH / 2, 0), 0);
    g.add(new T.CylinderGeometry(rt * 1.45, rt, capH, seg, 1, true), PAL.marble2, mtx(0, shH + capH / 2, 0), 0);
    g.add(boxG, PAL.marble2, mtx(0, shH + capH + abH / 2, 0, rb * 2.9, abH, rb * 2.9), 0);
    return g.build();
  }
  function ionicGeo(h, rb, seg, detail) {
    const g = new GB(() => 0.5), baseH = 0.24, capH = 0.5, shH = h - baseH - capH;
    if (detail) g.add(new T.CylinderGeometry(rb * 1.3, rb * 1.38, baseH, seg), PAL.marble2, mtx(0, baseH / 2, 0), 0);
    else g.add(boxG, PAL.marble2, mtx(0, baseH / 2, 0, rb * 2.7, baseH, rb * 2.7), 0);
    g.add(new T.CylinderGeometry(rb * 0.86, rb, shH, seg, 1, true), PAL.marble, mtx(0, baseH + shH / 2, 0), 0);
    if (detail) {
      g.add(new T.CylinderGeometry(rb * 1.2, rb * 0.86, 0.2, seg, 1, true), PAL.marble2, mtx(0, baseH + shH + 0.1, 0), 0);
      for (const sx of [-1, 1]) g.add(new T.CylinderGeometry(0.17, 0.17, rb * 2.4, 6), PAL.marble2, new T.Matrix4().compose(new T.Vector3(sx * rb * 1.15, baseH + shH + 0.32, 0), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2), new T.Vector3(1, 1, 1)), 0);
    }
    g.add(boxG, PAL.marble2, mtx(0, h - 0.1, 0, rb * 3.0, 0.2, rb * 3.0), 0);
    return g.build();
  }
  const DORIC_H = 6.0, IONIC_H = 4.2;
  const doricG = doricGeo(DORIC_H, 0.62, lite ? 6 : 16, !lite);
  const ionicG = ionicGeo(IONIC_H, 0.3, lite ? 6 : 12, !lite);
  own.push(doricG, ionicG);
  const addCol = (kind, F, x, y, z) => inst[kind].push(F.clone().multiply(mtx(x, y, z)));

  // ---------- Pflaster ----------
  const _slab = new T.BoxGeometry(1, 1, 1); // Unterseite weg (10 statt 12 Dreiecke)
  const slabGeo = (() => {
    const idx = _slab.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 6) if (i !== 18) keep.push(idx[i], idx[i + 1], idx[i + 2], idx[i + 3], idx[i + 4], idx[i + 5]);
    _slab.setIndex(keep); _slab.translate(0, 0.5, 0); return _slab;
  })();
  own.push(slabGeo);
  function slabAt(x, y, z, sx, sy, sz, ry, color) { inst.slabs.push({ m: mtx(x, y, z, sx, sy, sz, ry), c: color }); }
  const tint = (hex, v = 0.07) => new T.Color(hex).multiplyScalar(1 - v + rnd() * v * 2);
  function padRect(x0, z0, x1, z1, ps, bedH, thick, checker) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    bx(frame(0, 0), cx, 0, cz, w, bedH, d, PAL.bed, 0, 0.01);
    const nx = Math.max(1, Math.round(w / ps)), nz = Math.max(1, Math.round(d / ps));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const hex = checker ? PAL.pave[(i + j) & 1] : PAL.pathc;
      slabAt(x0 + (i + 0.5) * (w / nx), bedH, z0 + (j + 0.5) * (d / nz), (w / nx) * 0.95, thick, (d / nz) * 0.95, 0, tint(hex));
    }
  }
  const PS = lite ? 3.0 : 1.8; // Plattengröße Wege
  function pathSeg(ax, az, bx_, bz, width) {
    const dx = bx_ - ax, dz = bz - az, len = Math.hypot(dx, dz), th = Math.atan2(-dz, dx);
    const ux = dx / len, uz = dz / len, px = uz, pz = -ux; // Querrichtung
    const mx = (ax + bx_) / 2, mz = (az + bz) / 2;
    gb.add(boxG, PAL.bed, mtx(mx, 0.015, mz, len, 0.03, width, th), 0.01);
    const na = Math.max(1, Math.round(len / PS)), nc = Math.max(1, Math.round(width / PS));
    for (let i = 0; i < na; i++) for (let j = 0; j < nc; j++) {
      const s = ((i + 0.5) / na - 0.5) * len, t = ((j + 0.5) / nc - 0.5) * width;
      slabAt(mx + ux * s + px * t, 0.03, mz + uz * s + pz * t, (len / na) * 0.95, 0.05, (width / nc) * 0.95, th, tint(PAL.pathc, 0.06));
    }
  }

  // ---------- Stoa (Säulenhalle) ----------
  // Rahmen F: Vorderkante der Säulenreihe bei z=0, Platz liegt bei +z, Rückwand bei z=-depth.
  function stoa(id, F, x0, x1, depth, twoRows) {
    const len = x1 - x0, sp = lite ? 3.6 : 2.9, n = Math.max(2, Math.round(len / sp)), step = len / n, cx = (x0 + x1) / 2;
    bx(F, cx, 0, -depth / 2 + 0.35, len + 0.8, 0.3, depth + 1.3, PAL.stone2);
    bx(F, cx, 0, 0.9, len + 1.2, 0.14, 0.9, PAL.stone3);
    const wallH = 5.7;
    bx(F, cx, 0.3, -depth - 0.25, len + 0.6, wallH - 0.3, 0.5, PAL.wall[0]);
    bx(F, cx, 0.3, -depth + 0.05, len + 0.6, 0.35, 0.1, PAL.stone2); // Sockelleiste
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * step;
      addCol('ionic', F, x, 0.3, 0); colCircle(id + '-col', F, x, 0, 0.38);
      if (twoRows) { addCol('ionic', F, x, 0.3, -depth / 2); colCircle(id + '-col', F, x, -depth / 2, 0.38); }
    }
    const top = 0.3 + IONIC_H;
    bx(F, cx, top, 0, len + 0.7, 0.6, 0.8, PAL.marble);
    if (twoRows) bx(F, cx, top, -depth / 2, len + 0.7, 0.6, 0.8, PAL.marble);
    bx(F, cx, top + 0.6, 0, len + 0.7, 0.35, 1.0, PAL.stone, 0, 0.02);
    // Pultdach: hinten hoch, vorne niedrig
    const yb = wallH + 0.25, yf = top + 0.95, S = Math.hypot(depth + 1.4, yb - yf);
    const A = new T.Vector3(x0 - 0.5, yb, -depth - 0.5), X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, yf - yb, depth + 1.4);
    slopeSlab(F, A, X, Z, len + 1, S, 0.25, lite ? PAL.tileC[0] : PAL.roofUnder);
    tileRect(F, A, X, Z, len + 1, S);
    bx(F, cx, yb - 0.1, -depth - 0.5, len + 1, 0.4, 0.3, PAL.tileC[2]);
    colBox(id + '-wall', F, cx, -depth - 0.25, len / 2 + 0.3, 0.3);
    surface(F, cx, -depth / 2 + 0.35, len / 2 + 0.4, depth / 2 + 0.65, 0.3);
  }

  // ---------- Statue (abstrakte Formen auf Sockel) ----------
  function statue(k, F, x, z) {
    bx(F, x, 0, z, 1.5, 0.35, 1.5, PAL.stone3);
    bx(F, x, 0.35, z, 1.1, 1.3, 1.1, PAL.stone);
    bx(F, x, 1.65, z, 1.4, 0.2, 1.4, PAL.stone3);
    const Y = 1.85, B = PAL.bronze, f = F.clone();
    if (k === 0) { cyl(f, x, Y, z, 0.26, 0.42, 1.6, 8, B); sph(f, x, Y + 1.85, z, 0.27, B); gb.add(boxG, B, f.clone().multiply(mtx(x + 0.45, Y + 1.5, z, 0.7, 0.14, 0.14)), 0.02); }
    else if (k === 1) { bx(f, x, Y, z, 0.7, 1.2, 0.45, B); sph(f, x, Y + 1.5, z, 0.27, B); cyl(f, x + 0.5, Y, z, 0.04, 0.04, 2.7, 5, PAL.wood); }
    else if (k === 2) { cyl(f, x, Y, z, 0.35, 0.5, 0.5, 8, B); gb.add(new T.TorusGeometry(0.6, 0.13, 6, 12), B, f.clone().multiply(mtx(x, Y + 1.25, z)), 0.02); sph(f, x, Y + 1.25, z, 0.22, PAL.gold); }
    else { gb.add(new T.ConeGeometry(0.55, 1.4, 8), B, f.clone().multiply(mtx(x, Y + 0.7, z)), 0.02); sph(f, x, Y + 1.7, z, 0.3, B); bx(f, x, Y, z, 0.9, 0.25, 0.9, PAL.stone3); }
    colCircle('statue', F, x, z, 0.85);
  }

  // ---------- Forum ----------
  const F0 = frame(0, 0);
  function forum() {
    const X0 = -17, X1 = 17, Z0 = -12, Z1 = 13;
    // zwei umlaufende Stufen (Süden, Osten, Westen) + gepflasterte Fläche
    bx(F0, 0, 0, (Z0 + Z1 + 1.6) / 2, X1 - X0 + 3.2, 0.1, Z1 - Z0 + 1.6, PAL.stone3, 0, 0.02);
    bx(F0, 0, 0, (Z0 + Z1 + 0.8) / 2, X1 - X0 + 1.6, 0.2, Z1 - Z0 + 0.8, PAL.stone2, 0, 0.02);
    const ps = lite ? 3.4 : 2.4;
    padRect(X0, Z0, X1, Z1, ps, 0.22, 0.08, true);
    surface(F0, 0, (Z0 + Z1 + 1.6) / 2, (X1 - X0 + 3.2) / 2, (Z1 - Z0 + 1.6) / 2, 0.1);
    surface(F0, 0, (Z0 + Z1 + 0.8) / 2, (X1 - X0 + 1.6) / 2, (Z1 - Z0 + 0.8) / 2, 0.2);
    surface(F0, 0, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2, 0.3);
    // Stoa: Nordflügel in zwei Teilen (Durchgang zum Tempel), Ost- und Westflügel
    const Fn = frame(0, -13.0);
    stoa('stoa-n-e', Fn, 3.8, 24.0, 5.0, !lite);
    stoa('stoa-n-w', Fn, -24.0, -3.8, 5.0, !lite);
    stoa('stoa-e', frame(19.6, 0, -Math.PI / 2), -13.5, 9.0, 4.4, false);
    stoa('stoa-w', frame(-19.6, 0, Math.PI / 2), -9.0, 13.5, 4.4, false);
    // Brunnen
    const Rb = 2.6, sides = lite ? 8 : 10;
    gb.add(new T.CylinderGeometry(Rb, Rb * 1.04, 0.7, sides, 1, true), PAL.stone, mtx(0, 0.3 + 0.35, 1.5), 0.02);
    gb.add(new T.RingGeometry(Rb - 0.45, Rb, sides), PAL.marble2, new T.Matrix4().compose(new T.Vector3(0, 1.0, 1.5), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), new T.Vector3(1, 1, 1)), 0.01);
    gb.add(new T.CircleGeometry(Rb - 0.4, sides), PAL.water, new T.Matrix4().compose(new T.Vector3(0, 0.96, 1.5), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), new T.Vector3(1, 1, 1)), 0.0);
    cyl(F0, 0, 0.3, 1.5, 0.3, 0.5, 1.9, 8, PAL.marble);
    cyl(F0, 0, 2.1, 1.5, 0.9, 0.3, 0.3, 10, PAL.stone, true);
    if (!lite) { cyl(F0, 0, 2.3, 1.5, 0.12, 0.3, 0.3, 8, PAL.marble2); sph(F0, 0, 2.8, 1.5, 0.2, PAL.gold); }
    colCircle('fountain', F0, 0, 1.5, Rb + 0.1);
    // Statuen (nur Vollversion)
    if (!lite) { statue(0, F0, -10.5, -4.5); statue(1, F0, 10.5, -4.5); statue(2, F0, -10.5, 8.5); statue(3, F0, 10.5, 8.5); }
    poi('forum', 0, 7, 'Forum', 'Forum', 16);
    poi('fountain', 0, 4.4, 'Brunnen', 'Fountain', 4);
    poi('stoa', -13, -9.5, 'Säulenhalle', 'Colonnade', 6);
  }

  // ---------- Tempel ----------
  const TZ = -46;
  function temple() {
    const F = frame(0, TZ), TW = 15.6, TL = 29.0, SH = 0.28;
    // Stufen (drei Stufen rundum)
    found(F, 0, 0, TW + 3.6, TL + 3.6);
    for (let k = 0; k < 3; k++) {
      const w = TW + (2 - k) * 1.8, l = TL + (2 - k) * 1.8, h = (k + 1) * SH;
      bx(F, 0, 0, 0, w, h, l, k === 2 ? PAL.stone : PAL.stone2, 0, 0.02);
      surface(F, 0, 0, w / 2, l / 2, h);
    }
    const SY = 3 * SH, Wc = 13.6, Lc = 27.0, nf = lite ? 4 : 6, ns = lite ? 7 : 11;
    // Säulen
    const pos = [];
    for (let i = 0; i < nf; i++) { const x = -Wc / 2 + (Wc * i) / (nf - 1); pos.push([x, -Lc / 2], [x, Lc / 2]); }
    for (let j = 1; j < ns - 1; j++) { const z = -Lc / 2 + (Lc * j) / (ns - 1); pos.push([-Wc / 2, z], [Wc / 2, z]); }
    for (const [x, z] of pos) { addCol('doric', F, x, SY, z); colCircle('temple-col', F, x, z, 0.7); }
    // Gebälk: Architrav, Fries mit Triglyphen, Gesims
    const ay = SY + DORIC_H, AW = Wc + 1.5, AL = Lc + 1.5;
    const ring = (y, h, depth, color, grow = 0) => {
      const w = AW + grow * 2, l = AL + grow * 2;
      bx(F, 0, y, -l / 2 + depth / 2, w, h, depth, color, 0, 0.02); bx(F, 0, y, l / 2 - depth / 2, w, h, depth, color, 0, 0.02);
      bx(F, -w / 2 + depth / 2, y, 0, depth, h, l - 2 * depth, color, 0, 0.02); bx(F, w / 2 - depth / 2, y, 0, depth, h, l - 2 * depth, color, 0, 0.02);
    };
    ring(ay, 0.7, 1.5, PAL.marble);
    ring(ay + 0.7, 0.8, 1.3, PAL.marble2);
    ring(ay + 1.5, 0.35, 1.5, PAL.marble, 0.4);
    if (!lite) {
      const sf = Wc / (nf - 1) / 2, ss = Lc / (ns - 1) / 2;
      for (let i = 0; i <= 2 * (nf - 1); i++) for (const sg of [-1, 1]) bx(F, -Wc / 2 + i * sf, ay + 0.85, sg * (Lc / 2 + 0.69), 0.42, 0.62, 0.1, PAL.slate, 0, 0.02);
      for (let j = 1; j < 2 * (ns - 1); j++) for (const sg of [-1, 1]) bx(F, sg * (Wc / 2 + 0.69), ay + 0.85, -Lc / 2 + j * ss, 0.1, 0.62, 0.42, PAL.slate, 0, 0.02);
    }
    // Dach mit Giebeln
    const ey = ay + 1.85, half = AW / 2 + 0.4, rise = 2.5, zmax = AL / 2 + 0.4 + 0.2;
    gb.add(prismTri(half * 2 - 0.6, rise - 0.22, zmax * 2), PAL.stone, F.clone().multiply(mtx(0, ey, -zmax)), 0.02);
    for (const s of [-1, 1]) { // Giebelfeld (leicht vorstehend, anders gefärbt)
      const g2 = prismTri(half * 1.55, rise * 0.62, 0.12);
      gb.add(g2, PAL.tymp, F.clone().multiply(mtx(0, ey + 0.28, s > 0 ? zmax : -zmax - 0.12)), 0.01);
      if (!lite) { gb.add(new T.ConeGeometry(0.32, 0.9, 6), PAL.gold, F.clone().multiply(mtx(0, ey + rise + 0.3, s * (zmax - 0.2))), 0.0); }
    }
    gableRoof(F, 2 * half, zmax * 2, ey, rise, 0.0, PAL.roofUnder);
    // Cella
    const cw = 7.6, th = 0.7, zb = -Lc / 2 + 1.8, zf = Lc / 2 - 5.0, ch = 9.9 - SY, door = 3.2;
    bx(F, 0, SY, zb + th / 2, cw, ch, th, PAL.wall[2]);
    bx(F, -cw / 2 + th / 2, SY, (zb + zf) / 2, th, ch, zf - zb, PAL.wall[2]);
    bx(F, cw / 2 - th / 2, SY, (zb + zf) / 2, th, ch, zf - zb, PAL.wall[2]);
    const sideW = (cw - door) / 2;
    bx(F, -(door / 2 + sideW / 2), SY, zf - th / 2, sideW, ch, th, PAL.wall[2]);
    bx(F, door / 2 + sideW / 2, SY, zf - th / 2, sideW, ch, th, PAL.wall[2]);
    bx(F, 0, SY + 5.0, zf - th / 2, door, ch - 5.0, th, PAL.wall[2]);
    bx(F, 0, SY + 5.0, zf + 0.02, door + 0.5, 0.3, 0.25, PAL.marble); // Türsturz
    for (const sx of [-1, 1]) bx(F, sx * (door / 2 + 0.12), SY, zf + 0.0, 0.25, 5.0, 0.3, PAL.marble2);
        if (!lite) { // Kultbild-Sockel mit abstrakter goldener Figur
      bx(F, 0, SY, zb + 2.0, 2.4, 1.3, 2.4, PAL.stone);
      cyl(F, 0, SY + 1.3, zb + 2.0, 0.5, 0.85, 2.6, 8, PAL.gold);
      sph(F, 0, SY + 4.25, zb + 2.0, 0.55, PAL.gold);
    }
    colBox('temple-cella-back', F, 0, zb + th / 2, cw / 2, th / 2);
    colBox('temple-cella-l', F, -cw / 2 + th / 2, (zb + zf) / 2, th / 2, (zf - zb) / 2);
    colBox('temple-cella-r', F, cw / 2 - th / 2, (zb + zf) / 2, th / 2, (zf - zb) / 2);
    colBox('temple-cella-fl', F, -(door / 2 + sideW / 2), zf - th / 2, sideW / 2, th / 2);
    colBox('temple-cella-fr', F, door / 2 + sideW / 2, zf - th / 2, sideW / 2, th / 2);
    if (!lite) colCircle('temple-idol', F, 0, zb + 2.0, 1.5);
    // Vorplatz (Pflasterband) und Altar
    const t0w = TW + 3.6, t0l = TL + 3.6, band = 2.4, zf0 = TZ + t0l / 2, zb0 = TZ - t0l / 2, xw = t0w / 2;
    padRect(-xw - band, zf0, xw + band, zf0 + band, PS, 0.03, 0.05, false);
    padRect(-xw - band, zb0 - band, xw + band, zb0, PS, 0.03, 0.05, false);
    padRect(-xw - band, zb0, -xw, zf0, PS, 0.03, 0.05, false);
    padRect(xw, zb0, xw + band, zf0, PS, 0.03, 0.05, false);
    const FA = frame(0, -23.5);
    bx(FA, 0, 0, 0, 3.8, 0.3, 2.8, PAL.stone2); bx(FA, 0, 0.3, 0, 2.4, 1.15, 1.5, PAL.stone); bx(FA, 0, 1.45, 0, 2.8, 0.2, 1.9, PAL.marble2);
    if (!lite) for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(FA, sx * 1.15, 1.65, sz * 0.75, 0.3, 0.4, 0.3, PAL.marble);
    cyl(FA, 0, 1.65, 0, 0.35, 0.6, 0.4, 8, PAL.bronze);
    gb.add(new T.ConeGeometry(0.28, 0.7, lite ? 5 : 7), PAL.flame, FA.clone().multiply(mtx(0, 2.4, 0)), 0.04);
    colBox('altar', FA, 0, 0, 1.9, 1.4);
    surface(FA, 0, 0, 1.9, 1.4, 0.3);
    poi('temple', 0, TZ + t0l / 2 + 0.6, 'Tempel', 'Temple', 9, { cx: wx(0), cz: wz(TZ) });
    poi('altar', 0, -20.6, 'Altar', 'Altar', 3.5);
  }

  // ---------- Chakren-Tempel (offener Rundtempel, zwei freie Stellplätze für Schreine) ----------
  const CT = { x: 32, z: -40 };
  function chakraTemple() {
    const F = frame(CT.x, CT.z), seg = lite ? 10 : 18, R = 5.2, FH = 0.4;
    found(F, 0, 0, 15.4, 15.4);
    cyl(F, 0, 0, 0, 7.2, 7.4, 0.2, seg, PAL.stone2);
    cyl(F, 0, 0.2, 0, 6.5, 6.6, 0.2, seg, PAL.stone);
    surfaceCircle(CT.x, CT.z, 7.2, 0.2); surfaceCircle(CT.x, CT.z, 6.5, FH);
    if (!lite) gb.add(new T.CircleGeometry(3.6, 14), PAL.pave[1], new T.Matrix4().compose(new T.Vector3(0, FH + 0.012, 0), new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), new T.Vector3(1, 1, 1)), 0.01); // Bodenscheibe
    const n = lite ? 6 : 8;
    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n;
      if (Math.abs(Math.cos(a) + 1) < 1e-6) continue; // Eingang im Westen (zum Forum): keine Säule
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      addCol('ionic', F, x, FH, z); colCircle('chakra-col', F, x, z, 0.4);
    }
    const top = FH + IONIC_H;
    cyl(F, 0, top, 0, 5.9, 5.9, 0.55, seg, PAL.marble);
    cyl(F, 0, top + 0.55, 0, 6.15, 6.15, 0.25, seg, PAL.stone);
    gb.add(new T.ConeGeometry(6.3, 2.6, seg), lite ? PAL.tileC[0] : PAL.tileC[3], F.clone().multiply(mtx(0, top + 0.8 + 1.3, 0)), 0.03);
    sph(F, 0, top + 3.55, 0, 0.3, PAL.gold, 8, 6);
    // Stellplätze: frei und begehbar, kein Collider. Blick zur Mitte, hinten (Osten) links/rechts.
    const slots = [[3.0, -2.3], [3.0, 2.3]];
    slots.forEach(([sx, sz], i) => {
      const x = CT.x + sx, zz = CT.z + sz, rot = Math.atan2(-sx, -sz);
      pois.push({ id: 'shrine_' + (i + 1), type: 'shrine', position: { x: wx(x), y: y0 + FH * scale, z: wz(zz) }, x: wx(x), z: wz(zz), y: y0 + FH * scale, rotationY: rot, radius: 1.2 * scale, label_en: 'Shrine spot ' + (i + 1), label_de: 'Schrein-Platz ' + (i + 1) });
    });
    pathSeg(3.4, -27.5, CT.x - 8.2, CT.z, 3.0);
    poi('chakraTemple', CT.x - 7.6, CT.z, 'Chakren-Tempel', 'Chakra temple', 9, { cx: wx(CT.x), cz: wz(CT.z) });
  }

  // ---------- Häuser ----------
  const doorPts = [];
  function house(F, W, L, H, roof) {
    found(F, 0, 0, W + 0.6, L + 0.6);
    bx(F, 0, 0, 0, W + 0.24, 0.4, L + 0.24, PAL.stone3, 0, 0.02);
    const wallCol = PAL.wall[(rnd() * PAL.wall.length) | 0];
    bx(F, 0, 0.4, 0, W, H - 0.4, L, wallCol, 0, 0.0);
    // Tür an der +x-Seite
    bx(F, W / 2 + 0.03, 0.4, 0, 0.14, 2.0, 1.1, PAL.wood);
    bx(F, W / 2 + 0.06, 2.4, 0, 0.22, 0.22, 1.5, PAL.stone2);
    if (!lite) {
      for (const z of [-L / 2 + 1.3, L / 2 - 1.3]) { bx(F, W / 2 + 0.03, 1.4, z, 0.1, 0.9, 0.75, PAL.dark); bx(F, W / 2 + 0.07, 1.25, z, 0.16, 0.12, 1.0, PAL.stone2); }
      bx(F, -W / 2 - 0.03, 1.5, 0, 0.1, 0.8, 0.7, PAL.dark);
    }
    if (roof === 'gable') gableRoof(F, W, L, H, Math.min(1.7, W * 0.28), 0.45, PAL.roofUnder, wallCol);
    else { bx(F, 0, H, 0, W + 0.5, 0.25, L + 0.5, PAL.stone2); for (const [x, z, w, d] of [[0, -L / 2 - 0.2, W + 0.5, 0.2], [0, L / 2 + 0.2, W + 0.5, 0.2], [-W / 2 - 0.2, 0, 0.2, L], [W / 2 + 0.2, 0, 0.2, L]]) bx(F, x, H + 0.25, z, w, 0.45, d, PAL.stone, 0, 0.02); }
    colBox('house', F, 0, 0, W / 2 + 0.15, L / 2 + 0.15);
  }
  function houses() {
    const zs = lite ? [30, 44] : [26, 35, 44, 53];
    zs.forEach((z, i) => {
      for (const side of [-1, 1]) {
        const W = 5.6 + ((i * 3 + (side > 0 ? 1 : 0)) % 3) * 0.5, L = 6.2 + ((i + (side > 0 ? 2 : 0)) % 3) * 0.7, H = 3.2 + (i % 2) * 0.5;
        const roof = (i + (side > 0 ? 1 : 0)) % 3 === 1 ? 'flat' : 'gable';
        const cx = side * (22.5 + ((i * 7) % 3) * 0.6);
        const F = frame(cx, z, (side < 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.12);
        house(F, W, L, H, roof);
        doorPts.push({ x: cx - side * (W / 2 + 0.2), z });
      }
    });
    poi('quarter', -22.5, 40, 'Wohnviertel', 'Residential quarter', 14);
  }

  // ---------- Stadttor und Mauer ----------
  function wallRun(id, F, x0, x1, h = 6.2, t = 2.4) {
    const len = x1 - x0, cx = (x0 + x1) / 2;
    bx(F, cx, -1.8, 0, len, 1.8, t, PAL.base);
    const cols = [PAL.stone, PAL.stone2, PAL.stone];
    for (let k = 0; k < 3; k++) bx(F, cx, (h / 3) * k, 0, len, h / 3 + 0.02, t, cols[k], 0, 0.035);
    bx(F, cx, h, 0, len + 0.0, 0.3, t + 0.3, PAL.stone3);
    if (!lite) for (const sg of [-1, 1]) { const n = Math.floor(len / 2.0); for (let i = 0; i < n; i++) bx(F, x0 + (i + 0.5) * (len / n), h + 0.3, sg * (t / 2 + 0.05), 1.0, 0.9, 0.5, PAL.stone, 0, 0.03); }
    colBox(id, F, cx, 0, len / 2, t / 2 + 0.1);
  }
  function tower(id, F, cx, cz, w, h) {
    found(F, cx, cz, w + 0.6, w + 0.6);
    bx(F, cx, 0, cz, w, h, w, PAL.stone, 0, 0.03);
    bx(F, cx, h * 0.34, cz, w + 0.12, 0.25, w + 0.12, PAL.stone3);
    bx(F, cx, h, cz, w + 0.8, 0.5, w + 0.8, PAL.stone3);
    if (!lite) {
      const e = (w + 0.8) / 2 - 0.3, nm = 3;
      for (let s = 0; s < 4; s++) for (let i = 0; i < nm; i++) {
        const u = -e + (2 * e * i) / (nm - 1), a = s * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
        bx(F, cx + u * c + e * sn, h + 0.5, cz - u * sn + e * c, 0.8, 0.9, 0.8, PAL.stone, 0, 0.03);
      }
      bx(F, cx, h * 0.62, cz + w / 2 + 0.02, 0.28, 1.2, 0.1, PAL.dark);
    }
    colBox(id, F, cx, cz, w / 2 + 0.1, w / 2 + 0.1);
  }
  function gate() {
    const GZ = 62, F = frame(0, GZ), bw = 9.0, bh = 7.6, aw = 4.6, ah = 3.4, dep = 2.4;
    found(F, 0, 0, bw + 0.6, dep + 0.6);
    const s = new T.Shape();
    s.moveTo(-bw / 2, 0); s.lineTo(-aw / 2, 0); s.lineTo(-aw / 2, ah); s.absarc(0, ah, aw / 2, Math.PI, 0, true); s.lineTo(aw / 2, 0); s.lineTo(bw / 2, 0); s.lineTo(bw / 2, bh); s.lineTo(-bw / 2, bh); s.closePath();
    gb.add(new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false, curveSegments: lite ? 5 : 10 }), PAL.stone, F.clone().multiply(mtx(0, 0, -dep / 2)), 0.02);
    bx(F, 0, ah + aw / 2 - 0.05, 0, 0.7, 0.9, dep + 0.3, PAL.marble); // Schlussstein
    bx(F, 0, bh, 0, bw + 0.6, 0.35, dep + 0.5, PAL.stone3);
    if (!lite) for (let i = 0; i < 4; i++) bx(F, -bw / 2 + 0.6 + i * 2.6, bh + 0.35, 0, 1.0, 0.9, dep, PAL.stone, 0, 0.03);
    colBox('gate-jamb-w', F, -(aw / 2 + (bw - aw) / 4), 0, (bw - aw) / 4, dep / 2);
    colBox('gate-jamb-e', F, aw / 2 + (bw - aw) / 4, 0, (bw - aw) / 4, dep / 2);
    tower('gate-tower-w', F, -7.5, 0, 6.0, 10.5); tower('gate-tower-e', F, 7.5, 0, 6.0, 10.5);
    wallRun('wall-s-w', F, -40, -10.5); wallRun('wall-s-e', F, 10.5, 40);
    tower('wall-corner-w', F, -40, 0, 5.0, 9.0); tower('wall-corner-e', F, 40, 0, 5.0, 9.0);
    for (const sx of [-1, 1]) { // Rückläufe nach Norden
      const R = frame(sx * 40, GZ, Math.PI / 2);
      wallRun(sx < 0 ? 'wall-w' : 'wall-e', R, 2.5, 26);
      tower(sx < 0 ? 'wall-end-w' : 'wall-end-e', R, 28.0, 0, 4.0, 7.5);
    }
    // Weg durch das Tor und ein Stück nach draußen
    surface(F, 0, 0, 0.1, 0.1, 0);
    poi('gate', 0, GZ + 4.5, 'Stadttor', 'City gate', 7);
  }

  // ---------- Aufbau ----------
  forum();
  temple();
  houses();
  chakraTemple();
  gate();
  // Wege
  pathSeg(0, 74, 0, 15.5, 5.6);       // Hauptachse: Tor -> Forum
  pathSeg(0, -12.2, 0, -29.6, 6.0);   // Forum -> Tempel (durch die Stoa-Lücke)
  doorPts.forEach((d) => pathSeg(Math.sign(d.x) * 2.6, d.z, d.x, d.z, 2.0));

  // ---------- Meshes ----------
  const staticGeo = gb.build();
  const matStatic = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const matPlain = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  own.push(staticGeo, matStatic, matPlain);
  const group = new T.Group(); group.name = 'AntikeCity';
  group.position.set(ox, y0, oz); group.scale.setScalar(scale);
  const meshes = [];
  const sm = new T.Mesh(staticGeo, matStatic); sm.name = 'antike-static'; meshes.push(sm);
  let instCount = 0, instTris = 0;
  function mkInst(name, geo, material, items, withColor) {
    if (!items.length) return;
    const im = new T.InstancedMesh(geo, material, items.length); im.name = name;
    items.forEach((it, i) => { im.setMatrixAt(i, it.m || it); if (withColor) im.setColorAt(i, it.c); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    if (im.computeBoundingSphere) im.computeBoundingSphere();
    meshes.push(im); instCount += items.length; instTris += items.length * (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  }
  mkInst('antike-columns-doric', doricG, matStatic, inst.doric, false);
  mkInst('antike-columns-ionic', ionicG, matStatic, inst.ionic, false);
  // Dachziegel: Bogenprofil, 6 Dreiecke
  if (inst.tiles.length) {
    const tg = new T.BufferGeometry(), h = 0.12;
    const v = [];
    const prof = [[-0.5, 0], [-0.25, h], [0.25, h], [0.5, 0]];
    for (let i = 0; i < 3; i++) { const a = prof[i], b = prof[i + 1]; v.push(a[0], a[1], 0, a[0], a[1], 1, b[0], b[1], 0, b[0], b[1], 0, a[0], a[1], 1, b[0], b[1], 1); }
    tg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); tg.computeVertexNormals(); own.push(tg);
    mkInst('antike-roof-tiles', tg, matPlain, inst.tiles, true);
  }
  mkInst('antike-paving', slabGeo, matPlain, inst.slabs, true);
  for (const m of meshes) { m.castShadow = shadows; m.receiveShadow = true; group.add(m); }
  scene.add(group);

  const triStatic = staticGeo.attributes.position.count / 3;
  const stats = {
    lite, triangles: Math.round(triStatic + instTris), staticTriangles: triStatic, instancedTriangles: instTris, instances: instCount,
    drawCalls: meshes.length, drawCallsWithShadows: shadows ? meshes.length * 2 : meshes.length, materials: 2, colliders: colliders.length, pois: pois.length,
  };
  const bounds = { x: wx(0), z: wz(0), r: 78 * scale };
  const flatten = { x: ox, z: oz, r: 100 * scale, y: y0 }; // Zone für flattenHeight(): voll flach bis 0.8 r = 80 m
  function groundAt(x, z) {
    const lx = (x - ox) / scale, lz = (z - oz) / scale;
    if (Math.hypot(lx, lz) > 78) return heightFn(x, z);
    const s = surfAt(lx, lz);
    return y0 + (s ?? 0) * scale;
  }
  function dispose() {
    scene.remove(group);
    for (const m of meshes) if (m.isInstancedMesh) m.dispose();
    for (const o of own) o.dispose();
    meshes.length = 0;
  }
  return { group, colliders, pois, groundAt, bounds, flatten, stats, dispose };
}
