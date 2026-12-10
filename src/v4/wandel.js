// V4 · Weltwandel „Antike“: dieselbe Karte, anderes Thema (Gelände-Farben, Bäume, Licht, Wasser, Bauwerke). Ein Weg, kein Neuladen.
//
// HAKEN für das Umgebungspaket (Toolbot): beim Wandel wird auf window ein CustomEvent „welt:wandel“ gesendet.
//   detail = { welt:'antike', kit, scene, terrain, animated, claim(), olives:{ register(points) }, look }
// Ruft ein Paket detail.claim() auf, baut das Paket die Umgebung selbst (Tempel, Olivenhaine, Küste, Licht);
// die einfachen Platzhalter-Bauwerke dieses Moduls entfallen dann. Der Gelände-Farbwechsel und das Licht (V4-Look) laufen immer.
// Oliven: das Paket meldet seine Bäume mit olives.register([{ x, z, r?, onPick? }]); das Spiel stellt „Oliven pflücken“ bereit.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { MISSION as TX } from './mission-texts.js';

const MARBLE = new THREE.Color('#efe8d8'), ROOF = new THREE.Color('#b4552e'), STONE = new THREE.Color('#d8cfba');
const colored = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.index) g = g.toNonIndexed(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
const at = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };

export function createWandel(kit, o) {
  const { terrain, scene } = kit;
  const st = () => o.game.state();
  let on = false; const added = []; let origCol = null; const oliveItems = [];
  const lite = () => kit.Q.lite;

  // ---- Gelände: warme, sonnige Farben (Original wird gemerkt) ----
  function recolor() {
    const att = terrain.mesh.geometry.attributes.color; origCol = att.array.slice();
    const c = new THREE.Color(), gold = new THREE.Color('#cdb872');
    for (let i = 0; i < att.count; i++) {
      c.setRGB(att.array[i * 3], att.array[i * 3 + 1], att.array[i * 3 + 2]);
      const green = Math.max(0, Math.min(1, (c.g - Math.max(c.r, c.b)) * 6)); // grüne Wiese stärker zu Gold-Gras
      c.r = Math.min(1, c.r * 1.16 + 0.05); c.g = Math.min(1, c.g * 1.05 + 0.035); c.b *= 0.74; c.lerp(gold, 0.35 * green);
      att.array[i * 3] = c.r; att.array[i * 3 + 1] = c.g; att.array[i * 3 + 2] = c.b;
    }
    att.needsUpdate = true;
  }
  // ---- Bäume: Kiefern -> Zypressen (dunkel), Laubbäume -> Olivgrün ----
  function recolorTrees() {
    const T = terrain.trees, col = new THREE.Color();
    for (const t of T.list) { if (!t.cm || !t.cm.instanceColor) continue; t.kind === 'fir' ? col.setHSL(0.31, 0.32, 0.14 + (t.i % 5) * 0.012) : col.setHSL(0.19, 0.3, 0.36 + (t.i % 7) * 0.014); t.cm.setColorAt(t.ci, col); }
    const seen = new Set(); for (const t of T.list) if (t.cm && !seen.has(t.cm)) { seen.add(t.cm); t.cm.instanceColor.needsUpdate = true; }
  }
  // ---- Wasser: türkis ----
  function recolorWater() {
    terrain.group.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.transparent && m !== terrain.mesh) { m.material.color.set('#2fa6c4'); m.material.opacity = 0.9; m.scale.setScalar(1.35); } });
  }

  // ---- Platzhalter-Bauwerke (eigene Grundformen, ein Netz): Tempel mit Säulen, Säulenruinen ----
  function temple(cx, cz) {
    const H = terrain.getHeightAt, geos = [];
    const W = 8, L = 14, nx = 6, nz = 9; let h = -1e9; for (const dx of [-W / 2, W / 2]) for (const dz of [-L / 2, L / 2]) h = Math.max(h, H(cx + dx, cz + dz)); h += 0.1;
    geos.push(colored(at(new THREE.BoxGeometry(W + 3, 3.2, L + 3), cx, h - 1.3, cz), STONE), colored(at(new THREE.BoxGeometry(W + 1.6, 0.5, L + 1.6), cx, h + 0.55, cz), MARBLE), colored(at(new THREE.BoxGeometry(W + 0.6, 0.35, L + 0.6), cx, h + 0.98, cz), MARBLE));
    const y0 = h + 1.15, ch = 4.8, cyl = new THREE.CylinderGeometry(0.34, 0.4, ch, lite() ? 8 : 12);
    const col = (x, z) => { geos.push(colored(at(cyl.clone(), x, y0 + ch / 2, z), MARBLE), colored(at(new THREE.BoxGeometry(1.0, 0.28, 1.0), x, y0 + ch + 0.14, z), MARBLE), colored(at(new THREE.BoxGeometry(0.95, 0.22, 0.95), x, y0 + 0.11, z), MARBLE)); };
    for (let i = 0; i < nx; i++) { const x = cx - W / 2 + (i / (nx - 1)) * W; col(x, cz - L / 2); col(x, cz + L / 2); }
    for (let j = 1; j < nz - 1; j++) { const z = cz - L / 2 + (j / (nz - 1)) * L; col(cx - W / 2, z); col(cx + W / 2, z); }
    const top = y0 + ch + 0.28;
    geos.push(colored(at(new THREE.BoxGeometry(W + 0.9, 0.7, L + 0.9), cx, top + 0.35, cz), MARBLE));
    // Cella (Innenraum) und Giebeldach
    geos.push(colored(at(new THREE.BoxGeometry(W - 2.2, ch, L - 3.6), cx, y0 + ch / 2, cz), STONE));
    const roofH = 2.4, shape = new THREE.Shape(); shape.moveTo(-(W + 0.9) / 2, 0); shape.lineTo((W + 0.9) / 2, 0); shape.lineTo(0, roofH); shape.closePath();
    const pg = new THREE.ExtrudeGeometry(shape, { depth: L + 1.2, bevelEnabled: false }); pg.translate(0, 0, -(L + 1.2) / 2);
    geos.push(colored(at(pg, cx, top + 0.7, cz, 0), ROOF));
    const sx = cx; geos.push(colored(at(new THREE.BoxGeometry(2.4, 0.35, 0.9), sx, h + 1.4, cz + L / 2 + 2.1), STONE)); // Stufe vor dem Eingang
    return { geos, h, circle: { x: cx, z: cz, r: Math.hypot(W, L) / 2 + 1.2 } };
  }
  function ruins(rnd) {
    const geos = [], H = terrain.getHeightAt, pts = [];
    const spots = [[-26, 38], [-33, 30], [30, 62], [38, 54], [-42, 60], [12, 78], [-8, 86], [52, 20]];
    for (const [x, z] of spots) { const h = H(x, z); const n = 2 + ((rnd() * 3) | 0); for (let i = 0; i < n; i++) { const dx = (i - n / 2) * 2.4 + (rnd() - 0.5), len = 1.2 + rnd() * 3.4, yy = H(x + dx, z); geos.push(colored(at(new THREE.CylinderGeometry(0.36, 0.42, len, 10), x + dx, yy + len / 2, z), MARBLE)); if (len > 3) geos.push(colored(at(new THREE.BoxGeometry(0.95, 0.26, 0.95), x + dx, yy + len + 0.1, z), MARBLE)); pts.push({ x: x + dx, z, r: 0.6 }); } geos.push(colored(at(new THREE.BoxGeometry(2.6, 0.5, 2.0), x, h + 0.1, z + 1.8, rnd() - 0.5), STONE)); }
    return { geos, pts };
  }
  function olives(rnd, count) {
    const V = terrain.zones.village, list = [], H = terrain.getHeightAt;
    for (let tries = 0; list.length < count && tries < 600; tries++) {
      const a = rnd() * 6.283, d = 16 + rnd() * 48, x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d;
      if (Math.abs(x) > terrain.half - 25 || Math.abs(z) > terrain.half - 25) continue;
      if (H(x, z) > 14 || H(x, z) < 0.6 || list.some((p) => Math.hypot(p.x - x, p.z - z) < 6)) continue;
      if (o.avoid && o.avoid.some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
      list.push({ x, z, y: H(x, z), s: 0.9 + rnd() * 0.5, rot: rnd() * 6.283 });
    }
    return list;
  }
  function buildPlaceholders() {
    const rnd = (() => { let s = 4242; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    const V = terrain.zones.village, T = temple(V.x - 6, V.z + 62);
    const R = ruins(rnd), all = [...T.geos, ...R.geos].map((g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); return g; });
    const geo = mergeGeometries(all, false);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.castShadow = !lite(); mesh.receiveShadow = true; mesh.name = 'v4-antike-bau'; scene.add(mesh); added.push(mesh);
    kit.controller.colliders.push(T.circle, ...R.pts);
    kit.addMarker({ id: 'tempel', type: 'aussicht', label: 'Tempel', x: V.x - 6, z: V.z + 62 });
    // Olivenbäume (Stamm + Krone, Instanzen) und Zypressen
    const list = olives(rnd, lite() ? 12 : 18);
    const trunkG = new THREE.CylinderGeometry(0.2, 0.36, 1.7, 7).translate(0, 0.85, 0).rotateZ(0.12), crownG = new THREE.IcosahedronGeometry(1.05, 1).scale(1.2, 0.72, 1.1);
    const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: '#6b5a44' }), list.length), cr = new THREE.InstancedMesh(crownG, new THREE.MeshLambertMaterial({ color: '#8c9a62' }), list.length * 3);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), cc = new THREE.Color();
    list.forEach((t, i) => { q.setFromAxisAngle(up, t.rot); sc.setScalar(t.s * 1.25); p.set(t.x, t.y - 0.1, t.z); m4.compose(p, q, sc); tr.setMatrixAt(i, m4);
      for (let k = 0; k < 3; k++) { const a = t.rot + k * 2.1; p.set(t.x + Math.cos(a) * 0.6 * t.s, t.y + (1.9 + k * 0.28) * t.s * 1.25, t.z + Math.sin(a) * 0.6 * t.s); sc.setScalar(t.s * (1.15 - k * 0.12)); m4.compose(p, q, sc); cr.setMatrixAt(i * 3 + k, m4); cc.setHSL(0.2 + rnd() * 0.04, 0.26, 0.42 + rnd() * 0.08); cr.setColorAt(i * 3 + k, cc); } });
    for (const m of [tr, cr]) { m.castShadow = !lite(); m.frustumCulled = false; scene.add(m); added.push(m); }
    registerOlives(list.map((t) => ({ x: t.x, z: t.z, r: 0.55 })));
    const cyp = []; for (let i = 0; i < (lite() ? 10 : 18); i++) { const a = rnd() * 6.283, d = 20 + rnd() * 70, x = V.x + Math.cos(a) * d, z = V.z + Math.sin(a) * d; if (Math.abs(x) > terrain.half - 25 || Math.abs(z) > terrain.half - 25 || terrain.getHeightAt(x, z) > 14 || terrain.getHeightAt(x, z) < 0.6) continue; cyp.push({ x, z, y: terrain.getHeightAt(x, z), s: 0.9 + rnd() * 0.7 }); }
    const cg = new THREE.ConeGeometry(0.7, 6, 8).translate(0, 3.2, 0), cy = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ color: '#2c4a2c' }), Math.max(1, cyp.length));
    cyp.forEach((t, i) => { sc.set(t.s, t.s * 1.1, t.s); p.set(t.x, t.y - 0.1, t.z); m4.compose(p, new THREE.Quaternion(), sc); cy.setMatrixAt(i, m4); }); cy.castShadow = !lite(); cy.frustumCulled = false; scene.add(cy); added.push(cy);
  }
  // ---- Oliven pflücken (auch für Pakete): { x, z, r?, onPick? } ----
  function registerOlives(points) {
    for (const pt of points) {
      const it = { id: 'olive' + oliveItems.length, type: 'baum', x: pt.x, z: pt.z, radius: 2.6, pickHeight: 2, ripe: true,
        label: () => (it.ripe ? 'Oliven pflücken' : 'Der Baum ist leer'), enabled: () => true,
        onInteract: () => {
          if (!it.ripe) { kit.toast(TX.oliveEmpty, 1800); return; }
          const s = st(), n = s.upg.includes('korb') ? 3 : 2; it.ripe = false; s.res.oliven = (s.res.oliven || 0) + n; s.total.oliven = (s.total.oliven || 0) + n; o.game.give(0, 0);
          kit.toast(`+${n} ${TX.olivePick}`, 1800); kit.player.userData.play && kit.player.userData.play('PickUp'); kit.events.emit('olive', n);
          if (s.total.oliven >= 5 && !s.visited.oliven) { s.visited.oliven = true; o.game.give(0, 0); setTimeout(() => kit.toast(TX.olivesDone, 3000), 1800); }
          setTimeout(() => { it.ripe = true; }, 45000); pt.onPick && pt.onPick(n);
        } };
      kit.interact.register(it); oliveItems.push(it); if (pt.r) kit.controller.colliders.push({ x: pt.x, z: pt.z, r: pt.r });
    }
    if (points.length) kit.addMarker({ id: 'olivenhain', type: 'holz', label: 'Olivenbäume', x: points[0].x, z: points[0].z });
  }

  function flash(show) { return new Promise((res) => { let f = document.querySelector('.v4-flash'); if (!f) { f = document.createElement('div'); f.className = 'v4-flash'; document.body.appendChild(f); } f.classList.toggle('off', !show); void f.offsetWidth; f.classList.toggle('on', show); setTimeout(res, show ? 950 : 1500); }); }
  async function apply({ animated = true } = {}) {
    if (on) return; on = true; if (animated) await flash(true);
    recolor(); recolorTrees(); recolorWater();
    const detail = { welt: 'antike', kit, scene, terrain, animated, claimed: false, claim() { this.claimed = true; }, olives: { register: registerOlives }, look: null };
    detail.look = o.setLook('antike'); document.body.dataset.welt = 'antike'; document.body.classList.add('v4-antike');
    window.dispatchEvent(new CustomEvent('welt:wandel', { detail }));
    if (!detail.claimed) buildPlaceholders();
    kit.events.emit('wandel', 'antike'); kit.events.emit('welt:wandel', { von: 'erde', nach: 'antike', quelle: 'dialog' });
    if (animated) await flash(false);
  }
  return { apply, registerOlives, get active() { return on; }, get items() { return oliveItems; }, get added() { return added; } };
}
