// Antike-Wandel (Toolbot): verwandelt die Erde-Karte in eine antike Mittelmeer-Welt – gleiche Karte, gleiche Wege, neue Stimmung.
// Auslöser: kit.events 'welt:wandel' { ziel: 'antike' | 'erde' } (kommt vom Wahl-Dialog; zum Testen auch ?wandel=antike).
// Was passiert (alles prozedural im Code, keine fremden Modelle/Texturen, keine KI-Modelle):
//   Licht/Himmel/Nebel: V4-Look mit Preset 'antike' (atmosphere-v4.js) · Meer: der vorhandene See wird zur Meeresfläche auf Höhe MEER_Y
//   (gleicher Draw-Call, eigener Wasser-Shader mit Tiefe, Brandung, Sonnenglitzern) · Gelände: Farben werden mediterran (nur Vertexfarben)
//   Bäume: Nadelbäume -> Zypressen, Laubbäume -> Olivenbäume (gleiche Instanzen, nur Geometrie/Farbe getauscht), Detailbäume/Farn aus,
//   Gras trocken · Dorf: Häuser, Händlerstand, Auftragstafel werden durch EIN zusammengeführtes Mesh ersetzt (weiße Häuser, Brunnen, Statuen)
//   Stätten: Tempel mit Altar, Säulenhalle, Rundtempel am Aussichtspunkt, Säulenkranz am Landeplatz, Ruine im Jagdgebiet – alle Stätten zusammen 1 Mesh (1 Draw-Call).
// Budget: ersetzt mehr Draw-Calls, als es hinzufügt (Messwerte: HANDOVER-ANTIKE-PLUS.md). Keine neuen Storage-Keys, nichts wird gespeichert.
// Variante: applyAntikeWandel(kit, { welt: 'antike' }) auf der bisherigen Antike-Welt = nur Wasser-Shader für das vorhandene Meer.
import * as THREE from 'three';
import { applyLookV4 } from './atmosphere-v4.js';

export const WANDEL_EVENT = 'welt:wandel';
/** Meereshöhe nach dem Wandel (Erde-Karte). Tiefer als 0,6 m unter dem Meer kann die Figur nicht laufen. */
export const MEER_Y = 0.0;
const WATT = 0.6;

/**
 * Land/Wasser für Tiere (und andere Bodenfiguren): Wo ist gerade Wasser?
 *   Erde-Karte ohne Wandel: nur der See im Tal neben dem Dorf (Kreis um (45, 40), Radius 26, Oberfläche wie im Gelände-Modul).
 *   Nach dem Wandel (welt:wandel { ziel: 'antike' }) und auf der alten Antike-Welt: überall, wo das Gelände unter MEER_Y liegt (Meeresfläche).
 * Der Zustand steht in kit.wasser (vom Wandel gesetzt); ohne Wandel-Modul wird er aus dem Gelände abgeleitet (kit.terrain.sea = alte Antike-Welt).
 */
export const ERDE_SEE = { x: 45, z: 40, r: 26 };
/** Sicherheitsabstand über der Wasserlinie (m): Tiere bleiben auf trockenem Land, nicht im Ufersaum. */
export const LAND_RAND = 0.25;
export function wasserInfo(kit) {
  const T = kit.terrain; const W = kit.wasser;
  if (W && W.ueberall) return { ueberall: true, y: W.y ?? MEER_Y };
  if (W && W.see) return { ueberall: false, see: W.see };
  if (T && T.sea) return { ueberall: true, y: T.sea.position ? T.sea.position.y : 0 };
  const lake = T && T.group && T.group.children.find((c) => c.isMesh && c.geometry && c.geometry.type === 'CircleGeometry');
  return { ueberall: false, see: { ...ERDE_SEE, y: lake ? lake.position.y : Math.min(T.getHeightAt(ERDE_SEE.x, ERDE_SEE.z) + 0.6, 1.2) } };
}
/** true = (x, z) ist trockenes Land mit Abstand `rand` über der Wasserlinie (gilt für Erde, gewandelte Erde und alte Antike-Welt). */
export function istLand(kit, x, z, rand = LAND_RAND) {
  const T = kit.terrain; if (!T || !T.getHeightAt) return true;
  const h = T.getHeightAt(x, z), W = wasserInfo(kit);
  if (W.ueberall) return h >= W.y + rand;
  const S = W.see; return Math.hypot(x - S.x, z - S.z) > S.r || h >= S.y + rand;
}
/** Nächster Landpunkt um (x, z) (Ringe von 1,5 m, 16 Richtungen); null, wenn im Umkreis `maxR` keiner liegt. */
export function naechstesLand(kit, x, z, rand = LAND_RAND, maxR = 90) {
  if (istLand(kit, x, z, rand)) return { x, z };
  for (let r = 1.5; r <= maxR; r += 1.5) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (istLand(kit, px, pz, rand)) return { x: px, z: pz };
  }
  return null;
}

/** Stätten auf der Erde-Karte (Mitte x/z, Drehung ry; Blickrichtung des Eingangs). Alle Plätze trocken, eben, ohne Bäume (geprüft). */
export const ERDE_STAETTEN = {
  tempel:      { x: -24, z: 49, ry: 2.45, name: 'Tempel' },
  altar:       { x: -16.5, z: 40.2, ry: 2.45, name: 'Altar' },
  saeulenhalle:{ x: 0, z: 57, ry: Math.PI, name: 'Säulenhalle' },
  rundtempel:  { x: 75, z: 115, ry: 0, name: 'Rundtempel' },
  tor:         { x: -115, z: 120, ry: 0, name: 'Säulenkranz am Landeplatz' },
  ruine:       { x: 108, z: -62, ry: 0.4, name: 'Ruine' },
};
/**
 * AP1.1-Orte auf der Erde-Karte (gleiche Platz-IDs wie city.pois des Stadtmoduls). Für createAntikePlaces/createAntikeNpcs:
 * getCity: () => wandel.city  (liefert null, solange die Welt nicht gewandelt ist).
 */
export const ERDE_ORTE = [
  { id: 'forum', x: 0, z: 20, radius: 16, label_de: 'Forum (Dorfplatz)' },
  { id: 'fountain', x: -7, z: 27, radius: 4, label_de: 'Brunnen' },
  { id: 'stoa', x: 0, z: 57, radius: 6, label_de: 'Säulenhalle' },
  { id: 'temple', x: -19, z: 43, cx: -24, cz: 49, radius: 9, label_de: 'Tempel' },
  { id: 'altar', x: -16.5, z: 40.2, radius: 3.5, label_de: 'Altar' },
  { id: 'chakraTemple', x: 75, z: 110, cx: 75, cz: 115, radius: 9, label_de: 'Rundtempel' },
  { id: 'quarter', x: -15, z: 10, radius: 14, label_de: 'Wohnviertel' },
  { id: 'gate', x: -115, z: 106, radius: 7, label_de: 'Säulentor am Landeplatz' },
];
/**
 * V5-Vorbereitung: Schiffsroute durch das Meer nach dem Wandel (Erde-Karte) und Anlegestelle. Nur Daten, in V4 keine Objekte.
 * route: geschlossener Rundkurs [x, z] (Wassertiefe überall >= minTiefe, Abstand zum Ufer >= minAbstand; geprüft in tests/antikeplus).
 * antike: Küstenroute der bisherigen Antike-Welt (Meer im Osten), falls V5 dort fährt.
 */
export const KUESTE_V5 = {
  erde: {
    meerY: MEER_Y, minTiefe: 1.2, minAbstandUfer: 6, minAbstandFels: 6,
    // Bucht am Dorf (westliches Becken): Rundkurs, Anlegestelle am Westufer, ca. 25 m vom Dorfrand
    route: [[40, -14], [56, -24], [70, -22], [84, -14], [86, 0], [84, 6], [64, 6], [50, 8], [46, 2], [38, -6]],
    hafen: { x: 22, z: 0, ry: Math.PI / 2, anleger: { x: 34, z: -6 }, name: 'Hafen am Dorf' },
    // Ostbucht (Jagdgebiet): zweiter Rundkurs. Zwischen beiden Becken ist das Wasser zu flach (< 1,2 m) – Verbindung in V5 nur mit Kanal/flachem Boot.
    routeOst: [[152, -40], [166, -64], [184, -64], [188, -36], [186, -12], [186, 10], [178, 26], [166, 16], [150, 6], [134, -4], [134, -28]],
  },
  antike: {
    meerY: 0, minTiefe: 1.2, minAbstandUfer: 8,
    // offene Küstenroute im Osten, mind. 15 m vor der Küstenlinie (Küste bei x ≈ 119–143)
    route: [[158, 165], [158, 100], [156, 40], [154, -20], [154, -80], [156, -140], [158, -170]],
    hafen: { x: 122, z: 100, ry: Math.PI / 2, anleger: { x: 136, z: 100 }, name: 'Hafen beim Landeplatz' },
  },
};

// ---------- Farben ----------
const C = (h) => new THREE.Color(h);
const PAL = {
  marmor: C('#ece6d8'), marmor2: C('#dcd3c0'), stein: C('#cbbf9f'), sockel: C('#b9ad92'), gold: C('#d4a640'), bronze: C('#a8742f'),
  ziegel: C('#b5573a'), ziegel2: C('#9c4630'), kalk: C('#f2ede2'), tuerBlau: C('#2f5f8f'), fenster: C('#24384f'), holz: C('#6b4a2e'),
  stoffW: C('#efe6d2'), stoffB: C('#3d6fa0'), amphore: C('#b86a3a'), wasser: C('#4fa7b8'), fries: C('#3f6688'), dunkel: C('#3a3226'),
};

// ---------- kleine Bau-Werkstatt: sammelt Dreiecke mit Vertexfarben, ergibt EIN Mesh ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const mtx = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromAxisAngle(_up, ry), _s.set(sx, sy, sz));
class Bau {
  constructor(lite) { this.lite = lite; this.p = []; this.c = []; this.geo = {}; this.rnd = mulberry(5); }
  g(key, make) { return this.geo[key] || (this.geo[key] = make()); }
  /** Geometrie (lokal) mit Matrix F·m in Farbe col; jit = leichte Helligkeitsstreuung je Teil */
  add(geo, F, m, col, jit = 0.04) {
    const g = geo.index ? geo.toNonIndexed() : geo; const a = g.attributes.position; const M = new THREE.Matrix4().multiplyMatrices(F, m);
    const k = 1 + (this.rnd() - 0.5) * 2 * jit;
    for (let i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z); this.c.push(col.r * k, col.g * k, col.b * k); }
    if (g !== geo) g.dispose();
  }
  box(F, x, y, z, w, h, d, col, ry = 0, jit) { this.add(this.g('box', () => new THREE.BoxGeometry(1, 1, 1)), F, mtx(x, y + h / 2, z, w, h, d, ry), col, jit); }
  cyl(F, x, y, z, rt, rb, h, col, seg, jit, open = false) { seg = seg || (this.lite ? 6 : 12); this.add(this.g(`c${rt / rb}_${seg}_${open}`, () => new THREE.CylinderGeometry(rt / rb, 1, 1, seg, 1, open)), F, mtx(x, y + h / 2, z, rb, h, rb), col, jit); }
  cone(F, x, y, z, r, h, col, seg) { seg = seg || (this.lite ? 6 : 10); this.add(this.g('k' + seg, () => new THREE.ConeGeometry(1, 1, seg)), F, mtx(x, y + h / 2, z, r, h, r), col); }
  sph(F, x, y, z, r, col, sy = 1) { this.add(this.g('s', () => new THREE.IcosahedronGeometry(1, this.lite ? 0 : 1)), F, mtx(x, y, z, r, r * sy, r), col); }
  /** Giebel (Dreiecksprisma) Breite w, Höhe h, Länge l, Mitte unten bei (x,y,z) */
  gable(F, x, y, z, w, h, l, col, ry = 0) {
    const geo = this.g('gable', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); });
    this.add(geo, F, mtx(x, y, z, w, h, l, ry), col);
  }
  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    for (const k in this.geo) this.geo[k].dispose();
    return geo;
  }
}
// Rahmen einer Stätte: Weltposition + Drehung; y = Geländehöhe in der Mitte
const frame = (x, y, z, ry = 0) => mtx(x, y, z, 1, 1, 1, ry);

// ---------- Bauteile ----------
/** Dorische Säule: Basis, sich verjüngender Schaft, Wulst, Deckplatte; broken = abgebrochen (Höhe in 0..1) */
function column(b, F, x, z, y0, h, r, o = {}) {
  const col = o.col || PAL.marmor, hs = h * (o.broken ?? 1);
  b.cyl(F, x, y0, z, r * 1.25, r * 1.3, 0.22, PAL.marmor2);
  b.cyl(F, x, y0 + 0.22, z, r * 0.82, r, hs - (o.broken ? 0.22 : 0.62), col, o.seg, undefined, b.lite && !o.broken); // Leicht: Schaft ohne Deckel (Basis/Kapitell decken ab)
  if (o.broken) return;
  b.cyl(F, x, y0 + h - 0.4, z, r * 1.18, r * 0.86, 0.22, col);
  b.box(F, x, y0 + h - 0.18, z, r * 2.7, 0.18, r * 2.7, PAL.marmor2);
  if (o.goldRing) b.cyl(F, x, y0 + h - 0.48, z, r * 0.9, r * 0.9, 0.08, PAL.gold, null, 0);
}
/** Stufenunterbau (Krepis) mit Fundament bis 2 m unter Gelände */
function krepis(b, F, w, l, steps = 3, sh = 0.32) {
  b.box(F, 0, -2, 0, w + steps * 0.9, 2, l + steps * 0.9, PAL.sockel, 0, 0.02);
  for (let i = 0; i < steps; i++) { const k = (steps - i) * 0.9; b.box(F, 0, i * sh, 0, w + k - 0.9, sh, l + k - 0.9, i % 2 ? PAL.marmor : PAL.marmor2, 0, 0.02); }
  return steps * sh;
}
/** Statue auf Sockel (Gewand, Oberkörper, Kopf, erhobener Arm mit Speer oder Kranz) */
function statue(b, F, x, z, y0, s = 1, col = PAL.marmor, ry = 0) {
  const G = new THREE.Matrix4().multiplyMatrices(F, mtx(x, y0, z, s, s, s, ry));
  b.box(G, 0, 0, 0, 1.3, 1.4, 1.3, PAL.sockel); b.box(G, 0, 1.4, 0, 1.45, 0.15, 1.45, PAL.marmor2);
  b.cyl(G, 0, 1.55, 0, 0.32, 0.5, 1.5, col); b.cyl(G, 0, 3.05, 0, 0.36, 0.3, 0.7, col);
  b.sph(G, 0, 4.0, 0, 0.24, col); b.cyl(G, 0, 3.75, 0, 0.1, 0.1, 0.12, col, 6);
  b.box(G, 0.42, 3.3, 0, 0.16, 0.95, 0.18, col, 0); // erhobener Arm
  b.cyl(G, 0.5, 1.6, 0.05, 0.035, 0.035, 3.6, PAL.gold, 5, 0); // Speer, vergoldet
  b.cyl(G, -0.38, 3.15, 0.05, 0.08, 0.1, 0.7, col, 6);
}
/** Tempel: Stufen, Säulenumgang (nx × nz), Cella, Gebälk mit Fries, Giebel, Ziegeldach, goldene Firstzier */
function tempel(b, F, w, l, nx, nz, h) {
  const y = krepis(b, F, w, l), r = Math.min(w / nx, l / nz) * 0.2, cx = (w - r * 3) / 2, cz = (l - r * 3) / 2;
  for (let i = 0; i < nx; i++) for (const zz of [-cz, cz]) column(b, F, -cx + (2 * cx * i) / (nx - 1), zz, y, h, r, { goldRing: true });
  for (let j = 1; j < nz - 1; j++) for (const xx of [-cx, cx]) column(b, F, xx, -cz + (2 * cz * j) / (nz - 1), y, h, r, { goldRing: true });
  b.box(F, 0, y, -0.6, w * 0.58, h - 0.2, l * 0.62, PAL.kalk, 0, 0.02);                     // Cella
  b.box(F, 0, y, l * 0.31 - 0.55, 1.6, 2.8, 0.1, PAL.dunkel);                               // Tür (Eingang +z)
  b.box(F, 0, y + h, 0, w + 0.2, 0.55, l + 0.2, PAL.marmor2, 0, 0.01);                      // Architrav
  b.box(F, 0, y + h + 0.55, 0, w + 0.25, 0.5, l + 0.25, PAL.fries, 0, 0.01);                // Fries
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) b.box(F, i * w / 7.5, y + h + 0.6, s * (l / 2 + 0.14), 0.22, 0.4, 0.04, PAL.gold, 0, 0); // Triglyphen in Gold
  b.box(F, 0, y + h + 1.05, 0, w + 0.45, 0.2, l + 0.45, PAL.marmor, 0, 0.01);                // Gesims
  b.gable(F, 0, y + h + 1.25, 0, w + 0.2, w * 0.2, l + 0.3, PAL.marmor2);                   // Giebel
  const rise = w * 0.2, half = (w + 0.9) / 2, slope = Math.atan2(rise, half), len = Math.hypot(rise, half);
  for (const s of [-1, 1]) { const m = new THREE.Matrix4().multiplyMatrices(F, mtx(s * half / 2, y + h + 1.28 + rise / 2, 0)); m.multiply(new THREE.Matrix4().makeRotationZ(-s * slope)); b.add(b.g('box', () => new THREE.BoxGeometry(1, 1, 1)), m, new THREE.Matrix4().makeScale(len + 0.2, 0.16, l + 0.7), PAL.ziegel, 0.02); }
  for (const zz of [-(l / 2 + 0.3), l / 2 + 0.3]) { b.cone(F, 0, y + h + 1.25 + rise, zz, 0.35, 0.9, PAL.gold); b.cone(F, -half, y + h + 1.25, zz, 0.25, 0.6, PAL.gold); b.cone(F, half, y + h + 1.25, zz, 0.25, 0.6, PAL.gold); }
}
/** Rundtempel (Tholos): flacher Boden (begehbar), Säulenkranz, Gebälk, Kegeldach, goldene Kugel */
function tholos(b, F, R, n, h) {
  b.cyl(F, 0, -6, 0, R + 0.8, R + 1.0, 6.12, PAL.marmor2, b.lite ? 12 : 24, 0.02);
  b.cyl(F, 0, 0.1, 0, R + 0.6, R + 0.6, 0.06, PAL.marmor, b.lite ? 12 : 24, 0.02);
  const r = 0.34;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / n; column(b, F, Math.cos(a) * R, Math.sin(a) * R, 0.16, h, r, { goldRing: true }); }
  b.cyl(F, 0, 0.16 + h, 0, R + 0.5, R + 0.5, 0.7, PAL.marmor2, b.lite ? 12 : 24, 0.01);
  b.cyl(F, 0, 0.86 + h, 0, R + 0.25, R + 0.25, 0.18, PAL.fries, b.lite ? 12 : 24, 0.01);
  b.cone(F, 0, 1.04 + h, 0, R + 0.9, R * 0.55, PAL.ziegel, b.lite ? 12 : 24);
  b.sph(F, 0, 1.04 + h + R * 0.55 + 0.25, 0, 0.42, PAL.gold);
}
/** Säulenhalle: Plattform, Säulenreihe vorn (+z), Rückwand, Pultdach */
function stoa(b, F, len, depth, n, h) {
  const y = krepis(b, F, len, depth, 2, 0.28);
  for (let i = 0; i < n; i++) column(b, F, -len / 2 + 0.6 + (i * (len - 1.2)) / (n - 1), depth / 2 - 0.6, y, h, 0.3);
  b.box(F, 0, y, -depth / 2 + 0.3, len, h + 0.3, 0.5, PAL.kalk, 0, 0.02);
  for (const s of [-1, 1]) b.box(F, s * (len / 2 - 0.25), y, 0, 0.5, h + 0.3, depth, PAL.kalk);
  b.box(F, 0, y + h, depth / 2 - 0.6, len + 0.3, 0.5, 0.9, PAL.marmor2);
  const m = new THREE.Matrix4().multiplyMatrices(F, mtx(0, y + h + 0.75, 0)); m.multiply(new THREE.Matrix4().makeRotationX(0.18));
  b.add(b.g('box', () => new THREE.BoxGeometry(1, 1, 1)), m, new THREE.Matrix4().makeScale(len + 0.8, 0.2, depth + 1), PAL.ziegel);
  for (let i = 0; i < 4; i++) b.cyl(F, -len / 2 + 2 + i * 1.1, y, -depth / 2 + 1.3, 0.22, 0.3, 0.8, PAL.amphore, 8);
}
/** Altar: Stufenblock, Opferschale in Gold */
function altar(b, F) {
  b.box(F, 0, -1, 0, 3.4, 1.2, 2.4, PAL.sockel); b.box(F, 0, 0.2, 0, 2.6, 0.9, 1.6, PAL.marmor); b.box(F, 0, 1.1, 0, 2.9, 0.18, 1.9, PAL.marmor2);
  b.cyl(F, 0, 1.28, 0, 0.55, 0.32, 0.3, PAL.gold, 12, 0);
}
/** Brunnen: runde Schale mit Wasser, Mittelsäule mit Schale */
function brunnen(b, F) {
  b.cyl(F, 0, -0.4, 0, 2.3, 2.4, 1.0, PAL.marmor2, 16); b.cyl(F, 0, 0.45, 0, 2.0, 2.0, 0.08, PAL.wasser, 16, 0);
  b.cyl(F, 0, 0.5, 0, 0.3, 0.38, 1.4, PAL.marmor, 10); b.cyl(F, 0, 1.9, 0, 0.9, 0.35, 0.3, PAL.marmor, 12); b.cyl(F, 0, 2.15, 0, 0.75, 0.75, 0.05, PAL.wasser, 12, 0);
  b.sph(F, 0, 2.4, 0, 0.2, PAL.gold);
}
/** Weißes Haus (Kalkwände, Ziegeldach, blaue Tür, Fensterläden), Maße wie das ersetzte Haus */
function haus(b, F, w, d) {
  b.box(F, 0, -0.6, 0, w, 3.4, d, PAL.kalk, 0, 0.03);
  b.box(F, 0, 2.8, 0, w + 0.3, 0.18, d + 0.3, PAL.marmor2);
  b.add(b.g('roof4', () => new THREE.CylinderGeometry(0.01, 0.78, 1, 4, 1).rotateY(Math.PI / 4)), F, mtx(0, 3.55, 0, d * (w / d) * 1.05, 1.3, d * 1.05), PAL.ziegel, 0.05);
  b.box(F, 0, 0, d / 2 + 0.02, 0.95, 1.8, 0.08, PAL.tuerBlau, 0, 0);
  for (const s of [-1, 1]) { b.box(F, s * w * 0.3, 1.3, d / 2 + 0.02, 0.7, 0.7, 0.06, PAL.fenster, 0, 0); b.box(F, s * w * 0.3 - 0.45, 1.3, d / 2 + 0.04, 0.2, 0.75, 0.05, PAL.tuerBlau, 0, 0); }
  b.cyl(F, w * 0.38, 0, d / 2 + 0.7, 0.28, 0.2, 0.55, PAL.amphore, 8); // Pflanzkübel
  b.sph(F, w * 0.38, 0.85, d / 2 + 0.7, 0.42, C('#6f7d3c'));
}
/** Marktstand mit gestreiftem Sonnensegel und Amphoren (Maße wie der ersetzte Stand) */
function stand(b, F) {
  b.box(F, 0, 0, 0.6, 3.2, 0.9, 1.0, PAL.holz); b.box(F, 0, 0.9, 0.6, 3.3, 0.06, 1.1, PAL.marmor2);
  for (const [px, pz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 1.0], [1.6, 1.0]]) b.cyl(F, px, 0, pz, 0.06, 0.07, 2.5, PAL.holz, 6);
  for (let i = 0; i < 6; i++) { const m = new THREE.Matrix4().multiplyMatrices(F, mtx(-1.5 + i * 0.6, 2.55, 0)); m.multiply(new THREE.Matrix4().makeRotationX(0.12)); b.add(b.g('box', () => new THREE.BoxGeometry(1, 1, 1)), m, new THREE.Matrix4().makeScale(0.6, 0.1, 2.3), i % 2 ? PAL.stoffB : PAL.stoffW, 0); }
  for (let i = 0; i < 4; i++) { b.cyl(F, -1.1 + i * 0.7, 0.96, 0.6, 0.12, 0.18, 0.5, PAL.amphore, 8); b.sph(F, -1.1 + i * 0.7, 1.5, 0.6, 0.12, PAL.amphore); }
  b.cyl(F, -2.2, 0, -0.2, 0.3, 0.22, 0.9, PAL.amphore, 8); b.cyl(F, 2.2, 0, 0.1, 0.25, 0.2, 0.75, PAL.amphore, 8);
}
/** Stele statt Auftragstafel (gleicher Platz): Marmorplatte mit Goldrand */
function stele(b, F) { b.box(F, 0, 0, 0, 1.5, 0.3, 0.7, PAL.sockel); b.box(F, 0, 0.3, 0, 1.2, 1.9, 0.28, PAL.marmor); b.box(F, 0, 2.2, 0, 1.35, 0.16, 0.36, PAL.gold, 0, 0); b.gable(F, 0, 2.36, 0, 1.35, 0.35, 0.34, PAL.marmor2); }

// ---------- Gelände-Farben (mediterran) ----------
function mediterraneTerrainColors(T, col) {
  const pos = T.mesh.geometry.attributes.position, nor = T.mesh.geometry.attributes.normal, Z = T.zones, out = new Float32Array(col.length);
  const c = new THREE.Color(), t = new THREE.Color();
  const G1 = C('#a3964f'), G2 = C('#7f8442'), MAQ = C('#56652f'), OCK = C('#ad8455'), KALK = C('#a8987a'), SAND = C('#dccb98'), NASS = C('#9fb59a'), TIEF = C('#3f7f8a'), PLATZ = C('#d6c9a6'), PAD = C('#e2dccb');
  const sm = (a, b2, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b2 - a))); return k * k * (3 - 2 * k); };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor ? nor.getY(i) : 1;
    const n1 = 0.5 + 0.5 * Math.sin(x * 0.071 + Math.sin(z * 0.053) * 2.1) * Math.cos(z * 0.067 - x * 0.021);
    c.copy(G1).lerp(G2, n1);
    const dF = Math.hypot(x - Z.forest.x, z - Z.forest.z) / Z.forest.r; c.lerp(MAQ, 0.75 * sm(1.05, 0.6, dF) + 0.35 * sm(0.55, 0.85, n1) * (1 - sm(0.0, 0.15, 1 - ny)));
    c.lerp(OCK, sm(0.08, 0.25, 1 - ny) * 0.8);
    c.lerp(KALK, Math.min(1, sm(0.22, 0.45, 1 - ny) * 0.85 + sm(20, 38, y) * 0.55)); c.lerp(MAQ, 0.4 * sm(0.5, 0.9, n1) * sm(8, 20, y) * (1 - sm(40, 50, y)));
    if (Z.village) c.lerp(PLATZ, 0.8 * sm(0.75, 0.35, Math.hypot(x - Z.village.x, z - Z.village.z) / Z.village.r));
    if (Z.station) c.lerp(PAD, 0.7 * sm(0.8, 0.5, Math.hypot(x - Z.station.x, z - Z.station.z) / Z.station.r));
    c.lerp(SAND, sm(1.6, 0.3, y - MEER_Y));
    if (y < MEER_Y) { t.copy(NASS).lerp(TIEF, sm(0.2, 2.5, MEER_Y - y)); c.copy(t); }
    out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b;
  }
  return out;
}

// ---------- Wasser-Shader (Meer): Tiefe aus Höhentextur, Wellen, Sonnenglitzern, Brandung; Leicht = ohne Wellenrauschen ----------
const WATER_VS = `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const WATER_FS = (full) => `${full ? '#define FULL 1' : ''}
uniform float uTime; uniform float uLevel; uniform float uHalf; uniform sampler2D uHeight; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uDeep; uniform vec3 uShallow;
varying vec3 vW;
#include <fog_pars_fragment>
void main(){
  vec2 uv = (vW.xz + uHalf) / (2.0 * uHalf);
  float ground = texture2D(uHeight, uv).r * 24.0 - 12.0;
  float depth = clamp(uLevel - ground, 0.0, 8.0);
  vec3 V = normalize(cameraPosition - vW); float t = uTime;
  float dx = cos(vW.x*0.55 + t*1.1)*0.10 + cos((vW.x+vW.z)*1.3 + t*1.9)*0.05;
  float dz = cos(vW.z*0.47 - t*0.9)*0.10 + cos((vW.z-vW.x)*1.1 + t*1.6)*0.05;
#ifdef FULL
  dx += cos(vW.x*3.1 + vW.z*0.7 + t*3.3)*0.03 + cos(vW.x*5.3 - t*4.1)*0.015;
  dz += cos(vW.z*2.9 - vW.x*0.9 + t*2.8)*0.03 + cos(vW.z*6.1 + t*3.7)*0.015;
#endif
  vec3 N = normalize(vec3(-dx, 1.0, -dz));
  float fres = 0.03 + 0.45 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 water = mix(uShallow, uDeep, smoothstep(0.0, 4.0, depth));
  vec3 c = mix(water, uSky, fres);
  vec3 Hh = normalize(uSunDir + V); float nh = max(dot(N, Hh), 0.0);
  c += uSunCol * (pow(nh, 220.0) * 2.4 + pow(nh, 30.0) * 0.12);
  float shore = 1.0 - smoothstep(0.0, 0.45, depth);
  float foam = shore * (0.55 + 0.45 * sin(depth * 22.0 - t * 2.2 + vW.x * 0.3));
  c = mix(c, vec3(0.97, 0.96, 0.92), clamp(foam, 0.0, 1.0) * 0.7);
  float a = mix(0.5, 0.93, smoothstep(0.0, 2.2, depth));
  gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
const SKY_TINT = new THREE.Color('#5f9fd0');
function heightTexture(T, N = 128) {
  const data = new Uint8Array(N * N * 4), half = T.half;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -half + ((i + 0.5) / N) * 2 * half, z = -half + ((j + 0.5) / N) * 2 * half;
    const h = (T.meshHeight || T.getHeightAt)(x, z); const v = Math.max(0, Math.min(255, Math.round(((h + 12) / 24) * 255)));
    const k = (j * N + i) * 4; data[k] = v; data[k + 1] = v; data[k + 2] = v; data[k + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
function makeWater(kit, level) {
  const { env, terrain: T } = kit;
  const uni = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 }, uLevel: { value: level }, uHalf: { value: T.half }, uHeight: { value: null }, uSunDir: { value: env.sunDir }, uSunCol: { value: new THREE.Color() },
    uSky: { value: new THREE.Color('#bcd6e6') }, uDeep: { value: new THREE.Color('#0a3c66') }, uShallow: { value: new THREE.Color('#1f9fa6') } }]);
  uni.uHeight.value = heightTexture(T); uni.uSunDir.value = env.sunDir;
  const mk = (full) => new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS(full), uniforms: uni, transparent: true, depthWrite: false, fog: true });
  const full = mk(true), lite = mk(false);
  return { full, lite, uni, update(dt, scene) { uni.uTime.value += dt; uni.uSunCol.value.copy(env.sun.color).multiplyScalar(Math.min(1.5, env.sun.intensity / 2.5)); if (scene.fog) uni.uSky.value.copy(scene.fog.color).lerp(SKY_TINT, 0.55); },
    dispose() { full.dispose(); lite.dispose(); uni.uHeight.value.dispose(); } };
}

// ---------- Baumformen ----------
function cypressGeo(lite) {
  const prof = lite ? [[0.05, 0], [0.9, 1.6], [0.85, 4.2], [0.45, 6.6], [0.05, 7.8]] : [[0.05, 0], [0.55, 0.6], [0.95, 2.2], [0.9, 3.8], [0.7, 5.4], [0.4, 6.8], [0.05, 7.8]];
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), lite ? 5 : 7).translate(0, 0.9, 0);
}
function oliveCrownGeo(lite) {
  const parts = [[0, 3.0, 0, 1.9, 0.85], [1.1, 2.7, 0.5, 1.3, 0.8], [-1.0, 2.8, -0.4, 1.35, 0.8], [0.2, 3.4, -0.9, 1.1, 0.75]];
  // Leicht: ein breiter, flacher Ikosaeder (20 Dreiecke wie die Erde-Krone) – Budget wie V3.2
  if (lite) return mergeSimple([new THREE.IcosahedronGeometry(2.0, 0).rotateY(0.6).scale(1.25, 0.72, 1.05).translate(0, 2.9, 0)]);
  const geos = parts.map(([x, y, z, r, sy]) => new THREE.IcosahedronGeometry(r, 0).scale(1, sy, 1).translate(x, y, z));
  return mergeSimple(geos);
}
function oliveTrunkGeo(lite) {
  const g = new THREE.CylinderGeometry(0.2, 0.42, 3, lite ? 4 : 6, lite ? 1 : 2, true).translate(0, 1.5, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.7) * 0.18); p.setZ(i, p.getZ(i) + Math.cos(y * 1.3) * 0.12); }
  g.computeVertexNormals(); return g;
}
function mergeSimple(geos) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g of geos) { const a = g.attributes; pos.push(...a.position.array); nor.push(...a.normal.array); if (g.index) for (const v of g.index.array) idx.push(v + off); else for (let i = 0; i < a.position.count; i++) idx.push(i + off); off += a.position.count; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setIndex(idx); return m;
}

/**
 * @param {object} kit  Spiel-Kit (createGameKit)
 * @param {{welt?:'erde'|'antike', zeit?:'morgen'|'tag'|'abend', look?:boolean, sofort?:boolean}} o
 *   welt 'erde' (Standard): Wandel per Ereignis. look:false = V4-Look nicht umschalten. sofort: gleich wandeln (sonst ?wandel=antike oder Ereignis).
 * @returns Schnittstelle { aktiv, wandel(ziel), city, staetten, orte, kueste, stats(), dispose() }
 */
export function applyAntikeWandel(kit, o = {}) {
  const welt = o.welt === 'antike' ? 'antike' : 'erde';
  const { scene, terrain: T, Q, controller } = kit;
  const water = makeWater(kit, welt === 'antike' ? 0 : MEER_Y);
  let dead = false, aktiv = false;
  kit.onUpdate((dt) => { if (!dead && (aktiv || welt === 'antike')) water.update(dt, scene); });

  // ---- Variante Antike-Welt: nur das vorhandene Meer bekommt den Wasser-Shader (0 zusätzliche Draw-Calls) ----
  if (welt === 'antike') {
    const sea = T.sea; const oldMat = sea && sea.material;
    kit.wasser = { ueberall: true, y: sea && sea.position ? sea.position.y : 0 };
    if (sea) { sea.material = Q.lite ? water.lite : water.full; sea.renderOrder = 1; }
    kit.perf.onLite((on) => { if (!dead && sea) sea.material = on ? water.lite : water.full; });
    return { welt, aktiv: true, city: null, staetten: {}, orte: [], kueste: KUESTE_V5.antike, wandel: () => false,
      stats: () => ({ welt, meshes: 0, triangles: 0 }), dispose() { dead = true; if (sea) sea.material = oldMat; water.dispose(); } };
  }

  let built = null; const saved = {};
  {
    const lake0 = T.group && T.group.children.find((c) => c.isMesh && c.geometry && c.geometry.type === 'CircleGeometry');
    kit.wasser = { ueberall: false, see: { ...ERDE_SEE, y: lake0 ? lake0.position.y : Math.min(T.getHeightAt(ERDE_SEE.x, ERDE_SEE.z) + 0.6, 1.2) } };
  }
  const lite = () => !!Q.lite;
  const trees = T.trees, [trunkM, firM, leafM, rockM] = trees.group.children;

  // Objekte der Erde-Kulisse finden (ohne game.js zu ändern): Häuser, Händlerstand, Auftragstafel, Aussichtspunkt-Steine/Mast/Fahne, Landeplatz
  function findKulisse() {
    const K = { houses: [], stall: null, board: null, vp: [], station: null, lake: null, detail: [], fern: null, grass: null };
    const geoOf = (m) => m && m.geometry && m.geometry.parameters ? m.geometry.parameters : {};
    for (const ob of scene.children) {
      if (ob.isGroup && ob.children.length === 3 && ob.children[0].isMesh && ob.children[0].geometry.type === 'BoxGeometry' && geoOf(ob.children[0]).height === 2.8) K.houses.push(ob);
      else if (ob.isGroup && ob.children.some((c) => c.isMesh && c.geometry.type === 'BoxGeometry' && geoOf(c).width === 3.6 && geoOf(c).height === 0.15)) K.stall = ob;
      else if (ob.isGroup && ob.children.some((c) => c.isMesh && c.geometry.type === 'PlaneGeometry' && geoOf(c).width === 0.4)) K.board = ob;
      else if (ob.isGroup && ob.children.some((c) => c.isMesh && c.geometry.type === 'TorusGeometry')) K.station = ob;
      else if (ob.isMesh && !ob.isInstancedMesh && Math.hypot(ob.position.x - T.zones.viewpoint.x, ob.position.z - T.zones.viewpoint.z) < 5 &&
        (ob.geometry.type === 'DodecahedronGeometry' || (ob.geometry.type === 'CylinderGeometry' && geoOf(ob).height === 4) || (ob.geometry.type === 'PlaneGeometry' && geoOf(ob).width === 1.4))) K.vp.push(ob);
      else if (ob.isInstancedMesh && ob.material && ob.material.userData && ob.material.userData.wind) {
        const cap = ob.instanceMatrix.count; if (cap === 180) K.fern = ob; else if (cap === 320) K.grass = ob; else K.detail.push(ob);
      } else if (ob.isInstancedMesh && ob.instanceMatrix.count === 16) K.detail.push(ob);
    }
    K.lake = T.group.children.find((c) => c.isMesh && c.geometry.type === 'CircleGeometry') || null;
    return K;
  }

  // ---- Stätten bauen (je Stätte 1 Mesh, ein gemeinsames Material) ----
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  function buildAll(K) {
    const L = lite(), H = (x, z) => T.getHeightAt(x, z), meshes = [], cols = [];
    // Alle Stätten in EIN Mesh (1 Draw-Call + 1 Schatten-Draw-Call, egal wie viele Stätten im Bild sind)
    const B = new Bau(L), mesh = () => {};
    const S = ERDE_STAETTEN;
    // Dorf: Häuser (gleiche Plätze/Maße), Stand, Stele, Brunnen, zwei Statuen, Säulenpaar am Platz
    { const b = B, V = T.zones.village, F0 = frame(0, 0, 0);
      for (const h of K.houses) { const p = h.children[0].geometry.parameters; haus(b, frame(h.position.x, h.position.y + 0.1, h.position.z, h.rotation.y), p.width, p.depth); }
      if (K.stall) stand(b, frame(K.stall.position.x, K.stall.position.y, K.stall.position.z, K.stall.rotation.y));
      if (K.board) stele(b, frame(K.board.position.x, K.board.position.y, K.board.position.z, K.board.rotation.y));
      const fo = ERDE_ORTE.find((q) => q.id === 'fountain'); brunnen(b, frame(fo.x, H(fo.x, fo.z), fo.z)); cols.push({ x: fo.x, z: fo.z, r: 2.4 });
      for (const [x, z, ry, gold] of [[V.x - 9, V.z - 13, 0.4, false], [V.x + 9, V.z + 26, 3.0, true]]) { statue(b, F0, x, z, H(x, z) - 0.05, 0.9, gold ? PAL.bronze : PAL.marmor, ry); cols.push({ x, z, r: 0.9 }); }
      for (const x of [-4.5, 4.5]) { const z = V.z - 24; column(b, F0, V.x + x, z, H(V.x + x, z) - 0.05, 5.2, 0.36, { goldRing: true }); cols.push({ x: V.x + x, z, r: 0.55 }); }
      mesh('dorf', b);
    }
    // Tempel + Altar
    { const b = B, s = S.tempel, a = S.altar; tempel(b, frame(s.x, H(s.x, s.z) - 0.1, s.z, s.ry), 9.5, 16, 6, 9, 5.4); altar(b, frame(a.x, H(a.x, a.z), a.z, a.ry));
      for (let i = -2; i <= 2; i++) { const c = Math.cos(s.ry), sn = Math.sin(s.ry); cols.push({ x: s.x + sn * i * 2.4, z: s.z + c * i * 2.4, r: 5.6 }); }
      cols.push({ x: a.x, z: a.z, r: 1.7 }); mesh('tempel', b); }
    // Säulenhalle
    { const b = B, s = S.saeulenhalle; stoa(b, frame(s.x, H(s.x, s.z) - 0.1, s.z, s.ry), 16, 5.5, 9, 4.2);
      for (let i = -3; i <= 3; i++) cols.push({ x: s.x + i * 2.4, z: s.z, r: 2.9 }); mesh('saeulenhalle', b); }
    // Rundtempel am Aussichtspunkt (begehbar)
    { const b = B, s = S.rundtempel, n = 8, R = 3.4; tholos(b, frame(s.x, H(s.x, s.z) - 0.1, s.z), R, n, 4.8);
      for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2 + Math.PI / n; cols.push({ x: s.x + Math.cos(an) * R, z: s.z + Math.sin(an) * R, r: 0.5 }); } mesh('rundtempel', b); }
    // Säulenkranz um den Landeplatz (mit Torbogen nach Norden)
    { const b = B, s = S.tor, n = L ? 8 : 12, R = 13.5, F0 = frame(0, 0, 0);
      for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2; const x = s.x + Math.sin(an) * R, z = s.z - Math.cos(an) * R; if (i === 0) continue; column(b, F0, x, z, H(x, z) - 0.05, 5, 0.38, { goldRing: true }); cols.push({ x, z, r: 0.55 }); }
      const g = ERDE_ORTE.find((q) => q.id === 'gate'), Fg = frame(g.x, H(g.x, g.z), g.z);
      for (const sx of [-2.4, 2.4]) { column(b, Fg, sx, 0, -0.05, 5.6, 0.45, { goldRing: true }); cols.push({ x: g.x + sx, z: g.z, r: 0.6 }); }
      b.box(Fg, 0, 5.55, 0, 6.2, 0.6, 1.2, PAL.marmor2); b.box(Fg, 0, 6.15, 0, 6.4, 0.25, 1.3, PAL.fries); b.gable(Fg, 0, 6.4, 0, 6.4, 1.1, 1.3, PAL.marmor);
      mesh('tor', b); }
    // Ruine im Jagdgebiet: Stufen, gebrochene Säulen, liegende Trommeln
    { const b = B, s = S.ruine, F = frame(s.x, H(s.x, s.z) - 0.15, s.z, s.ry), rr = mulberry(9);
      const y = krepis(b, F, 8, 12, 2, 0.3);
      const br = [1, 0.35, 0.8, 0.2, 1, 0.55, 0.15, 0.9, 0.4, 0.7];
      for (let i = 0; i < 5; i++) for (const sx of [-3.2, 3.2]) column(b, F, sx, -4.8 + i * 2.4, y, 4.8, 0.36, { broken: br[i * 2 + (sx > 0 ? 1 : 0)] < 1 ? br[i * 2 + (sx > 0 ? 1 : 0)] : undefined });
      b.box(F, -3.2, y + 4.8, -2.4, 0.9, 0.5, 5.6, PAL.marmor2);
      for (let i = 0; i < 6; i++) { const m = new THREE.Matrix4().multiplyMatrices(F, mtx(-5 + rr() * 10, 0.35, -8 + rr() * 16, 1, 1, 1, rr() * 3)); m.multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)); b.add(b.g('c1_' + (L ? 7 : 12), () => new THREE.CylinderGeometry(1, 1, 1, L ? 7 : 12)), m, new THREE.Matrix4().makeScale(0.36, 1.0 + rr(), 0.36), PAL.marmor2); }
      statue(b, F, 0, 3.2, y, 0.85, PAL.bronze, Math.PI);
      for (let i = -2; i <= 2; i++) cols.push({ x: s.x + Math.sin(s.ry) * i * 2.6, z: s.z + Math.cos(s.ry) * i * 2.6, r: 4.6 });
      mesh('ruine', b); }
    // Landeplatz: Marmorplatte + Goldring statt Betonplatte/Ring (gleiche Maße), Kraftfeld bleibt unverändert
    if (K.station) { const st = K.station, F = frame(st.position.x, st.position.y, st.position.z, st.rotation.y); B.cyl(F, 0, 0, 0, 9, 9.5, 0.6, PAL.marmor, L ? 16 : 28, 0.01); B.cyl(F, 0, 0.6, 0, 7.75, 7.75, 0.06, PAL.gold, L ? 16 : 28, 0); B.cyl(F, 0, 0.6, 0, 7.45, 7.45, 0.08, PAL.marmor, L ? 16 : 28, 0); }
    const m = new THREE.Mesh(B.build(), mat); m.name = 'wandel-staetten'; m.castShadow = !L; m.receiveShadow = true; meshes.push(m);
    return { meshes, cols };
  }

  // ---- Wandel an/aus ----
  function an() {
    if (aktiv || dead) return false; aktiv = true;
    kit.wasser = { ueberall: true, y: MEER_Y }; // Tiere: Meer statt See (siehe istLand)
    const K = saved.K = findKulisse();
    // Licht/Himmel/Nebel
    if (o.look !== false) { try { saved.look = applyLookV4(kit, { preset: 'antike', zeit: o.zeit }); } catch (e) { console.warn('Look nicht umgeschaltet', e); } }
    // Gelände
    const cAttr = T.mesh.geometry.attributes.color; saved.colors = cAttr.array.slice(); cAttr.array.set(mediterraneTerrainColors(T, cAttr.array)); cAttr.needsUpdate = true;
    // Bäume: Geometrie/Farbe tauschen (gleiche Instanzen, gleiche Draw-Calls)
    saved.trees = { trunkG: trunkM.geometry, firG: firM.geometry, leafG: leafM.geometry, trunkC: trunkM.material.color.clone(), rockC: rockM.material.color.clone(),
      firCol: firM.instanceColor && firM.instanceColor.array.slice(), leafCol: leafM.instanceColor && leafM.instanceColor.array.slice() };
    trunkM.geometry = oliveTrunkGeo(lite()); firM.geometry = cypressGeo(lite()); leafM.geometry = oliveCrownGeo(lite());
    trunkM.material.color.set('#6e5e4c'); rockM.material.color.set('#d2c8ae');
    const c = new THREE.Color(), r = mulberry(3);
    for (let i = 0; i < firM.count; i++) { c.setHSL(0.30 + r() * 0.04, 0.32, 0.15 + r() * 0.06); firM.setColorAt(i, c); }
    for (let i = 0; i < leafM.count; i++) { c.setHSL(0.18 + r() * 0.04, 0.26, 0.30 + r() * 0.07); leafM.setColorAt(i, c); }
    for (const m of [firM, leafM]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // Detailbäume aus (einfache Instanzen bleiben überall sichtbar), Farn aus, Gras trocken
    saved.setNear = trees.setNear; trees.setNear = (t, on) => saved.setNear(t, false);
    // Bäume, die jetzt im Meer stünden, ausblenden (nicht fällbar, solange die Welt antik ist)
    const replace = (t) => { t.near = true; saved.setNear(t, false); };
    saved.drowned = trees.list.filter((t) => t.alive && T.getHeightAt(t.x, t.z) < MEER_Y + 0.15);
    for (const t of saved.drowned) t.alive = false;
    for (const t of trees.list) replace(t);
    saved.hidden = [...K.detail, K.fern, ...K.houses, K.stall, K.board, ...K.vp, ...(K.station ? K.station.children.filter((c) => c.geometry && /Cylinder|Torus/.test(c.geometry.type) && !(c.material && c.material.transparent)) : [])].filter(Boolean).map((x) => [x, x.visible]);
    for (const [x] of saved.hidden) x.visible = false;
    if (K.grass) { saved.grassC = K.grass.material.color.clone(); K.grass.material.color.set('#e6cf86'); }
    // Meer: der See wird zur Meeresfläche (gleiches Mesh, gleiche Draw-Call-Zahl, größere Fläche)
    if (K.lake) {
      saved.lake = { geo: K.lake.geometry, mat: K.lake.material, pos: K.lake.position.clone(), parent: K.lake.parent, order: K.lake.renderOrder };
      K.lake.geometry = new THREE.PlaneGeometry(T.size * 1.6, T.size * 1.6).rotateX(-Math.PI / 2); K.lake.position.set(0, MEER_Y, 0);
      K.lake.material = lite() ? water.lite : water.full; K.lake.renderOrder = 1;
    }
    // Stätten
    if (!built || built.lite !== lite()) { if (built) disposeBuilt(); built = { ...buildAll(K), lite: lite() }; }
    for (const m of built.meshes) scene.add(m);
    controller.colliders.push(...built.cols);
    kit.events && kit.events.emit && kit.events.emit('welt:gewandelt', { ziel: 'antike' });
    return true;
  }
  function aus() {
    if (!aktiv) return false; aktiv = false; const K = saved.K;
    kit.wasser = { ueberall: false, see: { ...ERDE_SEE, y: saved.lake ? saved.lake.pos.y : Math.min(T.getHeightAt(ERDE_SEE.x, ERDE_SEE.z) + 0.6, 1.2) } };
    if (o.look !== false) { try { saved.look = applyLookV4(kit, { preset: 'nordisch', zeit: null }); } catch (_) { /* egal */ } }
    const cAttr = T.mesh.geometry.attributes.color; cAttr.array.set(saved.colors); cAttr.needsUpdate = true;
    const st = saved.trees; for (const [m, g] of [[trunkM, st.trunkG], [firM, st.firG], [leafM, st.leafG]]) { m.geometry.dispose(); m.geometry = g; }
    trunkM.material.color.copy(st.trunkC); rockM.material.color.copy(st.rockC);
    if (st.firCol) { firM.instanceColor.array.set(st.firCol); firM.instanceColor.needsUpdate = true; }
    if (st.leafCol) { leafM.instanceColor.array.set(st.leafCol); leafM.instanceColor.needsUpdate = true; }
    trees.setNear = saved.setNear;
    for (const t of saved.drowned) { t.alive = true; t.near = true; saved.setNear(t, false); }
    for (const [x, v] of saved.hidden) x.visible = v;
    if (K.grass && saved.grassC) K.grass.material.color.copy(saved.grassC);
    if (K.lake && saved.lake) { K.lake.geometry.dispose(); K.lake.geometry = saved.lake.geo; K.lake.material = saved.lake.mat; K.lake.position.copy(saved.lake.pos); K.lake.renderOrder = saved.lake.order; }
    for (const m of built.meshes) scene.remove(m);
    controller.colliders = controller.colliders.filter((c) => !built.cols.includes(c));
    kit.events && kit.events.emit && kit.events.emit('welt:gewandelt', { ziel: 'erde' });
    return true;
  }
  function disposeBuilt() { for (const m of built.meshes) { scene.remove(m); m.geometry.dispose(); } controller.colliders = controller.colliders.filter((c) => !built.cols.includes(c)); built = null; }

  // Leichtmodus zur Laufzeit: Stätten neu (weniger Segmente, ohne Schatten), Wasser einfacher
  kit.perf.onLite((on) => {
    if (dead || !aktiv) return; const K = saved.K;
    if (K.lake) K.lake.material = on ? water.lite : water.full;
    disposeBuilt(); built = { ...buildAll(K), lite: on }; for (const m of built.meshes) scene.add(m); controller.colliders.push(...built.cols);
  });
  // Nicht ins tiefe Meer laufen (Watt bis 0,6 m)
  const last = new THREE.Vector3().copy(kit.player.position);
  kit.onUpdate(() => {
    if (!aktiv || dead) return; const p = kit.player.position;
    if (T.getHeightAt(p.x, p.z) < MEER_Y - WATT) { p.x = last.x; p.z = last.z; p.y = T.getHeightAt(p.x, p.z); controller.stop(); } else last.copy(p);
  });

  const onEvt = (e) => { const z = e && e.ziel; if (z === 'antike') an(); else if (z === 'erde') aus(); };
  if (kit.events && kit.events.on) kit.events.on(WANDEL_EVENT, onEvt);
  const city = { pois: ERDE_ORTE.map((p) => ({ type: 'landmark', r: p.radius, ...p })), stats: { lite: false }, colliders: [] };
  const api = {
    welt, get aktiv() { return aktiv; }, get look() { return saved.look || null; },
    /** Ziel 'antike' oder 'erde' (gleich wie das Ereignis welt:wandel) */
    wandel(ziel) { return ziel === 'antike' ? an() : ziel === 'erde' ? aus() : false; },
    /** Pseudo-Stadt für antike-places.js / antike-npcs.js (getCity); null, solange nicht gewandelt */
    get city() { city.stats.lite = lite(); return aktiv ? city : null; },
    staetten: ERDE_STAETTEN, orte: ERDE_ORTE, kueste: KUESTE_V5.erde, water,
    stats() { const ms = built ? built.meshes : []; return { welt, aktiv, meshes: aktiv ? ms.length : 0, triangles: aktiv ? ms.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0) : 0, colliders: built ? built.cols.length : 0 }; },
    dispose() { if (aktiv) aus(); dead = true; if (built) disposeBuilt(); water.dispose(); mat.dispose(); },
  };
  let wantNow = !!o.sofort; try { if (new URLSearchParams(location.search).get('wandel') === 'antike') wantNow = true; } catch (_) { /* ohne URL */ }
  if (wantNow) an();
  return api;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
