// V5 · Agora, Hephaistos-Tempel auf dem Hügel, Sokrates, zwei Geister und der Rollenwahl-Punkt in der alten Antike-Welt.
// V6 (Robin, 10.12.2026): Sokrates steht oben auf dem Tempelhügel (Akropolis) vor dem Eingang des Hephaistos-Tempels, auf der Hügelkuppe, Gespräch: Baum 'sokrates'.
// Alles prozedural (three.js-Grundformen, Vertexfarben), keine Modelle, keine Texturen.
// Draw-Calls: Stein (Agora + Stoa + Tempel) 1, Sokrates 1, Geister 2. Gezeichnet wird nur in der Nähe (Budget an den Messpunkten).
// Ereignisse: tempel:oben { ort:'hephaistos' } (einmal je Besuch oben), geist:begegnet { id:'geist_tempel'|'geist_stoa' }.
// Dialog-IDs (von Shiva): sokrates (V6-Haken, vorher v5-sokrates), v5-geist-tempel, v5-geist-stoa, v5-rolle-agora. rolle:gewaehlt sendet welten-v5.js aus der Dialog-Aktion.
import * as THREE from 'three';
import { Werkstatt, mtx } from './galeere.js';

const C = (h) => new THREE.Color(h);
const F = {
  platte: C('#d8cdb4'), stufe: C('#e6dcc6'), saeule: C('#efe7d6'), gebaelk: C('#e3d8c0'), dach: C('#a9583a'),
  fries: C('#7c95a8'), huegel: C('#8f8a63'), huegel2: C('#7d7a55'), cella: C('#ddd1b6'), dunkel: C('#5d5446'),
  haut: C('#d6ab86'), chiton: C('#e9e2d0'), mantel: C('#8c7a5a'), bart: C('#bdb7ab'), stele: C('#cfc4aa'), tafel: C('#6b5a40'),
};
/** Lage in der Antike-Welt (Westseite der Stadt, frei von Stadt-Hindernissen). Einheiten m, +x Ost, -z Nord. */
export const AGORA_V5 = {
  agora: { x: -46, z: 2, w: 26, d: 22 },
  stoa: { x: -46, z: -11, laenge: 22 },
  tempel: { x: -76, z: -2, huegelR: 13, hoehe: 4.2, w: 7, l: 13 },
  sokrates: { x: -76, z: 5.9 }, rolle: { x: -38, z: 9 },
  geistStoa: { x: -53, z: -8.6 }, geistTempel: { x: -73.4, z: 0.2 },
};

/**
 * @param {object} kit  Teil-Kit der Antike (scene = Antike-Gruppe, onUpdate im Bereich 'antike')
 * @param {{ terrain:object, lite?:boolean, openTree?:(id:string)=>boolean, busy?:()=>boolean }} o
 */
export function createAgoraV5(kit, o = {}) {
  const lite = !!o.lite, T = o.terrain, L = AGORA_V5, P = L.tempel;
  const base = T.meshHeight ? T.meshHeight(L.agora.x, L.agora.z) : T.getHeightAt(L.agora.x, L.agora.z);
  const top = base + P.hoehe; // Oberkante Hügel, darauf der Stufenbau
  const stylo = top + 0.9; // Laufhöhe oben auf dem Tempel (3 Stufen)
  // ---- Höhe: Hügel (Kolonos) + Stufenbau, sonst bisherige Überlagerung (Stadt) ----
  const huegel = (x, z) => {
    const d = Math.hypot(x - P.x, z - P.z); if (d > P.huegelR) return null;
    const dx = Math.abs(x - P.x), dz = Math.abs(z - P.z);
    if (dx <= P.w / 2 && dz <= P.l / 2) return stylo; // auf dem Tempel
    if (dx <= P.w / 2 + 0.9 && dz <= P.l / 2 + 0.9) return top + 0.9 * (1 - Math.max((dx - P.w / 2) / 0.9, (dz - P.l / 2) / 0.9)); // Stufen (Rampe)
    return base + P.hoehe * (1 - Math.min(1, Math.max(0, (d - P.huegelR * 0.62) / (P.huegelR * 0.38)))); // wie der Kegelstumpf (gerade Flanke)
  };
  // Überlagerung verketten: Hügel zuerst, sonst die der Stadt (antike.js setzt sie beim Laden und bei Neuaufbau über setOverlay)
  let prev = T.getOverlay ? T.getOverlay() : null; const raw = T.setOverlay.bind(T);
  const apply = () => raw((x, z) => { const h = huegel(x, z); if (h !== null) return h; return prev ? prev(x, z) : null; });
  T.setOverlay = (f) => { prev = f; apply(); }; apply();

  // ---- Stein: Agora-Pflaster, Stoa, Hügel, Hephaistos-Tempel (ein Mesh) ----
  const w = new Werkstatt(); const box = (x, y, z, sx, sy, sz, col, ry = 0) => w.add(new THREE.BoxGeometry(sx, sy, sz), mtx(x, y, z, 1, 1, 1, 0, ry, 0), col);
  const cyl = (x, y, z, r, h, col, seg) => w.add(new THREE.CylinderGeometry(r * 0.88, r, h, seg || (lite ? 6 : 10), 1), mtx(x, y + h / 2, z), col);
  const A = L.agora; box(A.x, base + 0.03, A.z, A.w, 0.12, A.d, F.platte);
  for (let i = -1; i <= 1; i += 2) box(A.x, base + 0.05, A.z + i * A.d * 0.25, A.w * 0.96, 0.12, 0.35, F.dunkel); // Pflasterfugen (Wege)
  // Stoa: Stufe, Säulenreihe, Rückwand, Gebälk, Pultdach
  const S = L.stoa, nS = lite ? 7 : 11;
  box(S.x, base + 0.2, S.z, S.laenge, 0.4, 5.2, F.stufe); box(S.x, base + 2.4, S.z - 2.3, S.laenge, 4.4, 0.5, F.cella);
  for (let i = 0; i < nS; i++) cyl(S.x - S.laenge / 2 + 0.9 + i * (S.laenge - 1.8) / (nS - 1), base + 0.4, S.z + 2.1, 0.32, 3.6, F.saeule);
  box(S.x, base + 4.25, S.z, S.laenge + 0.3, 0.5, 5.4, F.gebaelk); w.add(new THREE.BoxGeometry(S.laenge + 0.8, 0.25, 6.2), mtx(S.x, base + 4.75, S.z - 0.2, 1, 1, 1, -0.18, 0, 0), F.dach);
  // Hügel als flacher Kegel-Stumpf mit Ring (Farbe), Weg die Ostflanke hinauf
  const hg = new THREE.CylinderGeometry(P.huegelR * 0.62, P.huegelR, P.hoehe, lite ? 14 : 24, 2); w.add(hg, mtx(P.x, base + P.hoehe / 2 - 0.02, P.z), F.huegel);
  // Stufenbau (3 Stufen) und Ringhalle: 6 x 13 Säulen (lite 4 x 7)
  for (let s = 0; s < 3; s++) box(P.x, top + 0.15 + s * 0.3, P.z, P.w + 1.8 - s * 0.6, 0.3, P.l + 1.8 - s * 0.6, F.stufe);
  const nx = lite ? 4 : 6, nz = lite ? 7 : 13, hS = 4.6, cols = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
    const x = P.x - P.w / 2 + 0.4 + i * (P.w - 0.8) / (nx - 1), z = P.z - P.l / 2 + 0.4 + j * (P.l - 0.8) / (nz - 1);
    cyl(x, stylo, z, 0.36, hS, F.saeule); if (i < nx - 1 || j === 0 || j === nz - 1) cols.push({ x, z, r: 0.42 }); // Ostseite (zur Agora) bleibt begehbar
  }
  box(P.x, stylo + 1.9, P.z - 0.6, P.w - 3.2, 3.8, P.l - 4.6, F.cella); // Cella (Eingang Ost = +z bleibt Vorhalle)
  box(P.x, stylo + hS + 0.35, P.z, P.w + 0.2, 0.7, P.l + 0.2, F.gebaelk); box(P.x, stylo + hS + 0.85, P.z, P.w + 0.3, 0.3, P.l + 0.3, F.fries);
  { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateX(-Math.PI / 2); // Giebeldach: dreiseitiges Prisma entlang z, First oben
    const sx = (P.w + 0.4) / 1.732, sy = 1.25 / 1.5; w.add(g, mtx(P.x, stylo + hS + 1.0 + 0.5 * sy, P.z, sx, sy, P.l + 0.5), F.dach); }
  const steinG = w.geometry(); const stein = new THREE.Mesh(steinG, new THREE.MeshLambertMaterial({ vertexColors: true }));
  stein.name = 'v5-agora-stein'; stein.castShadow = !lite; stein.receiveShadow = !lite; kit.scene.add(stein);
  // Hindernisse: Stoa-Rückwand und -Säulen, Cella, Ringhalle
  const C0 = kit.controller.colliders;
  for (let i = 0; i < 6; i++) C0.push({ x: S.x - S.laenge / 2 + 1.8 + i * (S.laenge - 3.6) / 5, z: S.z - 2.3, r: 1.9 });
  for (const dz of [-3.9, -1.9, 0.1, 2.1]) C0.push({ x: P.x, z: P.z - 0.6 + dz + 0.6, r: 1.9 }); C0.push(...cols); // Cella, Ringhalle

  // ---- Sokrates (eine Figur, ein Mesh) ----
  const figur = (wk, x, y, z, ry, farbe) => {
    const m = (a, b, c, sx, sy, sz) => mtx(x + Math.cos(ry) * a + Math.sin(ry) * c, y + b, z - Math.sin(ry) * a + Math.cos(ry) * c, sx, sy, sz, 0, ry, 0);
    const seg = lite ? 6 : 10;
    wk.add(new THREE.CylinderGeometry(0.26, 0.42, 1.25, seg), m(0, 0.62, 0, 1, 1, 1), farbe.chiton);
    wk.add(new THREE.CylinderGeometry(0.3, 0.3, 0.62, seg), m(0.03, 1.5, 0, 1, 1, 0.8), farbe.mantel);
    wk.add(new THREE.SphereGeometry(0.19, seg, seg - 2), m(0, 1.98, 0, 1, 1, 1), farbe.haut);
    wk.add(new THREE.SphereGeometry(0.16, seg, seg - 2), m(0, 1.86, 0.08, 1, 1.15, 0.8), farbe.bart);
    wk.add(new THREE.BoxGeometry(0.12, 0.55, 0.12), m(0.32, 1.35, 0.12, 1, 1, 1), farbe.chiton);
    wk.add(new THREE.BoxGeometry(0.12, 0.55, 0.12), m(-0.32, 1.35, 0.12, 1, 1, 1), farbe.mantel);
  };
  const sw = new Werkstatt(); const Y = (p) => T.getHeightAt(p.x, p.z);
  figur(sw, L.sokrates.x, Y(L.sokrates), L.sokrates.z, 0, F); // V6: Hügelkuppe vor dem Tempeleingang, Blick vom Tempel weg
  // Rollenwahl: Stele mit Tafel (gleiches Mesh)
  const R = L.rolle; sw.add(new THREE.BoxGeometry(0.5, 1.6, 0.4), mtx(R.x, Y(R) + 0.8, R.z), F.stele); sw.add(new THREE.BoxGeometry(1.2, 0.7, 0.08), mtx(R.x, Y(R) + 1.75, R.z + 0.22), F.tafel);
  const leute = new THREE.Mesh(sw.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })); leute.name = 'v5-sokrates'; leute.castShadow = !lite; kit.scene.add(leute);
  C0.push({ x: L.sokrates.x, z: L.sokrates.z, r: 0.5 }, { x: R.x, z: R.z, r: 0.5 });

  // ---- Geister: durchscheinende, leicht leuchtende Figuren (je ein Mesh, schweben) ----
  const geistMat = new THREE.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const GF = { chiton: C('#ffffff'), mantel: C('#d8ecff'), haut: C('#ffffff'), bart: C('#e6f2ff') };
  const geist = (id, p, y) => { const g = new Werkstatt(); figur(g, 0, 0, 0, 0, GF); const geo = g.geometry(); geo.deleteAttribute('color'); const m = new THREE.Mesh(geo, geistMat); m.name = 'v5-' + id; m.position.set(p.x, y, p.z); m.userData.y0 = y; m.renderOrder = 2; kit.scene.add(m); return m; };
  const gStoa = geist('geist-stoa', L.geistStoa, Y(L.geistStoa) + 0.15), gTempel = geist('geist-tempel', L.geistTempel, stylo + 0.15);
  gTempel.rotation.y = Math.PI; gStoa.rotation.y = 0.4;

  // ---- Interaktionen (Dialog-IDs von Shiva) ----
  const offen = (id) => !!(o.openTree && o.openTree(id));
  const frei = () => !(o.busy && o.busy());
  const begegnet = new Set();
  const geistTreffen = (id) => { if (!begegnet.has(id)) { begegnet.add(id); kit.events.emit('geist:begegnet', { id }); } };
  kit.interact.register({ id: 'v5-sokrates', type: 'npc', x: L.sokrates.x, z: L.sokrates.z, radius: 2.6, pickHeight: 1.6, label: () => 'Mit Sokrates sprechen', enabled: frei,
    onInteract: () => { kit.controller.stop(); if (!offen('sokrates')) kit.toast('Sokrates sieht dich fragend an.', 2400); } });
  kit.interact.register({ id: 'v5-rolle-agora', type: 'npc', x: R.x, z: R.z, radius: 2.4, pickHeight: 1.4, label: () => 'Deine Rolle in der Stadt wählen', enabled: frei,
    onInteract: () => { kit.controller.stop(); if (!offen('v5-rolle-agora')) kit.toast('Die Tafel der Agora: Hier wählst du bald deine Rolle.', 2600); } });
  for (const [id, m, tree, p] of [['geist_stoa', gStoa, 'v5-geist-stoa', L.geistStoa], ['geist_tempel', gTempel, 'v5-geist-tempel', L.geistTempel]]) {
    kit.interact.register({ id: 'v5-' + tree.slice(3), type: 'npc', x: p.x, z: p.z, radius: 2.6, pickHeight: m.userData.y0 + 1.4 - Y(p), label: () => 'Den Geist ansprechen', enabled: frei,
      onInteract: () => { kit.controller.stop(); geistTreffen(id); if (!offen(tree)) kit.toast('Der Geist flüstert etwas, das du noch nicht verstehst.', 2600); } });
  }
  kit.addMarker({ id: 'v5-agora', type: 'ort', label: 'Agora', x: A.x, z: A.z }); kit.addMarker({ id: 'v5-hephaistos', type: 'tempel', label: 'Hephaistos-Tempel', x: P.x, z: P.z });

  // ---- pro Bild: Geister schweben, Zeichnen nur in der Nähe, Tempelspitze ----
  const D2 = (lite ? 42 : 60) ** 2, CX = (A.x + P.x) / 2, CZ = A.z; let t = 0, ct = 0, oben = false;
  kit.onUpdate((dt) => {
    t += dt; ct -= dt; const pl = kit.player.position;
    if (ct <= 0) {
      ct = 0.25; const near = (pl.x - CX) ** 2 + (pl.z - CZ) ** 2 < D2; stein.visible = leute.visible = gStoa.visible = gTempel.visible = near;
      const auf = Math.abs(pl.x - P.x) <= P.w / 2 && Math.abs(pl.z - P.z) <= P.l / 2 && pl.y >= stylo - 0.35;
      if (auf && !oben) kit.events.emit('tempel:oben', { ort: 'hephaistos' }); oben = auf;
    }
    if (gStoa.visible) { gStoa.position.y = gStoa.userData.y0 + Math.sin(t * 1.3) * 0.12; gTempel.position.y = gTempel.userData.y0 + Math.sin(t * 1.1 + 1) * 0.12; geistMat.opacity = 0.36 + Math.sin(t * 2.1) * 0.08; }
  });
  const dreiecke = (m) => m.geometry.attributes.position.count / 3;
  return { stein, leute, geister: { stoa: gStoa, tempel: gTempel }, stylo, top, lage: L, huegel,
    stats: () => ({ drawCalls: 4, dreiecke: dreiecke(stein) + dreiecke(leute) + dreiecke(gStoa) + dreiecke(gTempel) }) };
}
