// Iteration 1 · AP1.1 · T-3 (UniUSK · Toolbot): zwei Bewohner am Forum der Antike.
// Prozedurale Figuren (eigene Grundformen, CC0/Eigenbau, keine externen Modelle): je Figur EINE zusammengeführte
// Geometrie mit Vertex-Farben und ein gemeinsames Material = 1 Draw-Call pro Figur (+1 Schatten auf dem Desktop).
// Ruhe-Animation (Atmen, leichtes Wiegen), Blick zum Spieler in der Nähe, Interaktion über kit.interact (Taste E / Antippen).
// Gespräch: onTalk(npc) (Ara verdrahtet das mit der Dialog-Engine). Ohne onTalk sendet das Modul selbst `dialog:open`.
// Namen sind ROLLEN-PLATZHALTER, bis Robin entscheidet (E5). Keine Personennamen, nur Deutsch.
import * as THREE from 'three';

/**
 * Bewohner-Daten. `treeId` = Platzhalter-ID für Shivas Dialogbaum (src/dialogues/data/<treeId>.json, S-2).
 * Positionen relativ zur Forum-Mitte (Stadtmodul-Platz `forum`), geprüft gegen Kollisionen/Händlerstand.
 */
export const ANTIKE_NPCS = [
  { id: 'bewohner-gelehrte', role: 'Gelehrte am Brunnen', talkLabel: 'Mit der Gelehrten sprechen', treeId: 'bewohner-gelehrte-antike',
    placeholder: true, at: { poi: 'fountain', dx: -4.6, dz: -0.6 }, faceTo: { poi: 'fountain' }, look: 'gelehrte' },
  { id: 'bewohner-waechter', role: 'Tempelwächter', talkLabel: 'Mit dem Tempelwächter sprechen', treeId: 'bewohner-waechter-antike',
    placeholder: true, at: { poi: 'forum', dx: 5.2, dz: -16.5 }, faceTo: { poi: 'forum' }, look: 'waechter' },
];

const LOOKS = {
  gelehrte: { robe: '#3f5f8c', trim: '#d8c27a', skin: '#c99a74', hair: '#e8e4dc', extra: 'schriftrolle' },
  waechter: { robe: '#9a3b2c', trim: '#c9a75a', skin: '#b9875f', hair: '#3a2a1e', extra: 'speer' },
};

/** Kleine Zusammenführung (nicht indiziert, Position/Normale/Farbe) – ohne Zusatzmodul. */
function mergeColored(parts) {
  let n = 0; const gs = parts.map(([g, color, m]) => { const x = (g.index ? g.toNonIndexed() : g.clone()); if (m) x.applyMatrix4(m); n += x.attributes.position.count; return [x, new THREE.Color(color)]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of gs) {
    const p = g.attributes.position.array, q = g.attributes.normal.array, k = g.attributes.position.count;
    pos.set(p, o * 3); nor.set(q, o * 3); for (let i = 0; i < k; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
    o += k; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere(); return out;
}
const M = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));

/** Figur-Geometrie (Fußpunkt 0, Blick +z). lite = weniger Segmente. */
export function buildFigureGeometry(lookId, lite = false) {
  const L = LOOKS[lookId] || LOOKS.gelehrte, seg = lite ? 6 : 12, hs = lite ? 5 : 10;
  const parts = [];
  // Gewand (Glocke), Gürtel, Oberkörper, Schulter-Überwurf
  const robe = new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.42, 0), new THREE.Vector2(0.36, 0.5), new THREE.Vector2(0.27, 1.0), new THREE.Vector2(0.24, 1.12), new THREE.Vector2(0.001, 1.12)], seg);
  parts.push([robe, L.robe]);
  if (!lite) parts.push([new THREE.CylinderGeometry(0.255, 0.255, 0.07, seg), L.trim, M(0, 1.0, 0)]);
  parts.push([new THREE.CylinderGeometry(0.2, 0.25, 0.36, seg), L.robe, M(0, 1.28, 0)]);
  parts.push([new THREE.CylinderGeometry(0.06, 0.29, 0.12, seg), L.trim, M(0, 1.47, 0, 0, 0, 0.08)]);
  // Kopf, Hals, Haar/Helm
  parts.push([new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6), L.skin, M(0, 1.53, 0)]);
  parts.push([new THREE.SphereGeometry(0.15, hs, Math.max(5, hs - 3)), L.skin, M(0, 1.7, 0.01)]);
  if (lookId === 'waechter') {
    parts.push([new THREE.SphereGeometry(0.165, hs, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), L.trim, M(0, 1.73, -0.005)]);
    parts.push([new THREE.BoxGeometry(0.04, 0.12, 0.34), L.robe, M(0, 1.9, -0.02)]); // Helmbusch
  } else {
    parts.push([new THREE.SphereGeometry(0.158, hs, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), L.hair, M(0, 1.72, -0.02)]);
    if (!lite) parts.push([new THREE.ConeGeometry(0.09, 0.16, 6), L.hair, M(0, 1.56, 0.1, Math.PI, 0, 0)]); // Bart
  }
  // Arme (leicht angewinkelt), Hände
  for (const sd of [-1, 1]) {
    parts.push([new THREE.CylinderGeometry(0.06, 0.07, 0.52, 6), L.robe, M(sd * 0.27, 1.2, 0.06, 0.35, 0, sd * 0.12)]);
    if (!lite) parts.push([new THREE.SphereGeometry(0.06, 6, 4), L.skin, M(sd * 0.3, 0.96, 0.16)]);
  }
  if (L.extra === 'schriftrolle') {
    parts.push([new THREE.CylinderGeometry(0.05, 0.05, 0.34, 7), '#efe6cc', M(0, 0.98, 0.2, 0, 0, Math.PI / 2)]);
  } else {
    parts.push([new THREE.CylinderGeometry(0.022, 0.022, 2.3, 5), '#6b4a2b', M(0.3, 1.15, 0.16)]);
    parts.push([new THREE.ConeGeometry(0.05, 0.2, 5), '#c9c2b0', M(0.3, 2.38, 0.16)]);
  }
  return mergeColored(parts);
}

/**
 * Bewohner erzeugen.
 * @param {object} o
 * @param {object} o.kit                 Kit (scene, interact, controller, events, onUpdate, Q, toast)
 * @param {()=>object} [o.getCity]       Stadtmodul (Plätze für die Position); sonst feste Ersatzwerte
 * @param {(x:number,z:number)=>number} [o.heightFn]  Bodenhöhe (Standard kit.terrain.getHeightAt)
 * @param {boolean} [o.lite]             Leichtmodus (Standard kit.Q.lite)
 * @param {(npc:object)=>void} [o.onTalk] Gespräch öffnen (Ara: Dialog-Engine). Ohne: Modul sendet dialog:open selbst
 * @param {boolean} [o.autoUpdate=true]
 */
export function createAntikeNpcs(o = {}) {
  const kit = o.kit, scene = o.scene || kit.scene, lite = o.lite ?? !!(kit.Q && kit.Q.lite);
  const H = o.heightFn || ((x, z) => kit.terrain.getHeightAt(x, z));
  const getCity = o.getCity || (() => null);
  const FALLBACK = { fountain: { x: 0, z: 4.4 }, forum: { x: 0, z: 7 } };
  const poiPos = (id) => { const c = getCity(); const p = c && c.pois ? c.pois.find((q) => q.id === id) : null; return p ? { x: p.x, z: p.z } : FALLBACK[id] || { x: 0, z: 0 }; };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const geos = {}; const list = []; const regs = []; const cols = []; let onTalk = o.onTalk || null;
  // Leichtmodus: nur in der Nähe zeichnen (ab 17 Einheiten unsichtbar). So bleibt der Lite-Messpunkt (0,30) exakt beim
  // heutigen Stand (40 820 Dreiecke / 36 Draw-Calls); erst auf dem Forum kommen die 2 Draw-Calls dazu.
  const DRAW_DIST2 = lite ? 17 * 17 : Infinity, LOOK_DIST2 = 7 * 7;

  for (const d of ANTIKE_NPCS) {
    const base = poiPos(d.at.poi), x = base.x + d.at.dx, z = base.z + d.at.dz;
    const f = poiPos(d.faceTo.poi), yaw0 = Math.atan2(f.x - x, f.z - z);
    const g = geos[d.look] ||= buildFigureGeometry(d.look, lite);
    const mesh = new THREE.Mesh(g, mat); mesh.name = 'npc-' + d.id;
    mesh.castShadow = !lite; mesh.receiveShadow = false; mesh.matrixAutoUpdate = true;
    mesh.position.set(x, H(x, z), z); mesh.rotation.y = yaw0; scene.add(mesh);
    const npc = { id: d.id, role: d.role, treeId: d.treeId, placeholder: d.placeholder, x, z, yaw0, yaw: yaw0, mesh, t: Math.random() * 6, talkT: 0 };
    const col = { x, z, r: 0.45, id: d.id }; kit.controller.colliders.push(col); cols.push(col);
    regs.push(kit.interact.register({ id: d.id, type: 'npc', x, z, radius: 2.6, pickHeight: 1.6, label: d.talkLabel,
      onInteract: () => talk(npc) }));
    list.push(npc);
  }

  function talk(npc) {
    kit.controller.stop(); npc.talkT = 2.5;
    const p = kit.player.position; npc.yaw = Math.atan2(p.x - npc.x, p.z - npc.z);
    if (typeof onTalk === 'function') { onTalk(npc); return; }
    // Ohne Dialog-Engine: Ereignis selbst senden (nodeId 'start' wie im Schema 3.1)
    kit.events.emit('dialog:open', { treeId: npc.treeId, nodeId: 'start', speaker: npc.role, source: 'npc', npcId: npc.id });
  }

  function update(dt, pp) {
    for (let i = 0; i < list.length; i++) {
      const n = list[i], m = n.mesh, dx = pp.x - n.x, dz = pp.z - n.z, d2 = dx * dx + dz * dz;
      m.visible = d2 < DRAW_DIST2; if (!m.visible) continue;
      n.t += dt; if (n.talkT > 0) n.talkT -= dt;
      // Blick: zum Spieler, wenn nah, sonst zurück zur Grundrichtung
      const want = d2 < LOOK_DIST2 ? Math.atan2(dx, dz) : n.yaw0;
      let a = want - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.yaw += a * (1 - Math.exp(-3 * dt));
      const talking = n.talkT > 0 ? 1 : 0;
      m.rotation.y = n.yaw + Math.sin(n.t * 0.7) * 0.04;
      m.rotation.z = Math.sin(n.t * 0.9) * 0.012;
      m.rotation.x = talking * Math.sin(n.t * 6) * 0.03;
      const s = 1 + Math.sin(n.t * 1.8) * 0.012; m.scale.set(1, s, 1);
    }
  }
  let alive = true;
  if (o.autoUpdate !== false && kit.onUpdate) kit.onUpdate((dt) => { if (alive) update(dt, kit.player.position); });

  return {
    npcs: list, update,
    /** Gesprächs-Rückruf später setzen/ändern (z. B. wenn Shivas Bäume geladen sind); null = dialog:open selbst senden. */
    setOnTalk: (fn) => { onTalk = typeof fn === 'function' ? fn : null; },
    talk: (id) => { const n = list.find((x) => x.id === id); if (n) talk(n); return !!n; },
    stats: () => ({ meshes: list.length, triangles: list.reduce((s, n) => s + n.mesh.geometry.attributes.position.count / 3, 0) }),
    dispose() {
      alive = false; for (const r of regs) r.remove();
      kit.controller.colliders = kit.controller.colliders.filter((c) => !cols.includes(c));
      for (const n of list) scene.remove(n.mesh); for (const g of Object.values(geos)) g.dispose(); mat.dispose();
    },
  };
}
