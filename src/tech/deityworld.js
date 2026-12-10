// Gottheiten als Nichtspielerfiguren (13 Stück, nicht spielbar). Verteilung auf passende Orte der Karte,
// Laden und Entladen nach Entfernung (Handy: wenige, nahe Figuren), Namensschild, Info per E oder Antippen,
// Kartenmarker der Kategorie „Gottheiten“. Figuren selbst: ../js/deities.js (CC0-Körper aus models/v2/).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { configureDeities, DEITIES, getDeity, createDeity } from '../js/deities.js';

// Wunschorte (Meter, Welt-Mitte 0,0). Pro Ort ein Kartenmarker. Die Figuren stehen im Kreis und blicken zur Mitte (c).
// Dorf: um das Lagerfeuer, aber abseits von Start, Händler, Tafel und Häusern. Aussichtspunkt / Raumstation: im Abstand von der Anlage.
// Waldrand und Ostwiese: baumfreie Stellen (werden automatisch gesucht).
function sites(Z) {
  const V = Z.village, VP = Z.viewpoint, ST = Z.station, F = Z.forest;
  const toV = Math.atan2(V.x - ST.x, V.z - ST.z); // von der Raumstation Richtung Dorf
  const ring = (c, r, a0, n, k) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * k; return { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r }; });
  return [
    { id: 'dorf', label: 'Gottheiten (Dorf)', c: { x: V.x, z: V.z - 2 }, ids: ['ratnasambhava', 'amoghasiddhi', 'jambhala', 'vasudhara'],
      spots: [{ x: V.x - 8, z: V.z - 12 }, { x: V.x + 9, z: V.z - 13 }, { x: V.x - 20, z: V.z + 4 }, { x: V.x + 21, z: V.z + 6 }], face: { x: V.x, z: V.z - 2 } },
    { id: 'aussicht', label: 'Gottheiten (Aussicht)', c: { x: VP.x, z: VP.z }, ids: ['vairocana', 'prajnaparamita'], spots: ring(VP, 9, 0.9, 2, Math.PI), face: VP },
    { id: 'station', label: 'Gottheiten (Raumstation)', c: { x: ST.x, z: ST.z }, ids: ['akshobhya', 'manjushri', 'vajrapani'],
      spots: ring(ST, 15, toV - 0.7, 3, 1.4), face: ST },
    { id: 'wald', label: 'Gottheiten (Waldrand)', c: { x: F.x + 42, z: F.z + 32 }, ids: ['green_tara', 'mahakala'], spots: [{ x: F.x + 38, z: F.z + 28 }, { x: F.x + 47, z: F.z + 36 }], face: { x: F.x + 42, z: F.z + 32 } },
    { id: 'wiese', label: 'Gottheiten (Ostwiese)', c: { x: 62, z: 38 }, ids: ['amitabha', 'avalokiteshvara'], spots: [{ x: 60, z: 35 }, { x: 65, z: 41 }], face: { x: 62, z: 38 } },
  ];
}

export function createDeityWorld(kit, o = {}) {
  const { terrain, scene, controller } = kit, H = terrain.getHeightAt;
  // Handys (grober Zeiger) gelten für die Figuren von Anfang an als „leicht“, auch bevor die automatische Leistungsstufe greift
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const isLite = () => !!kit.Q.lite || touch;
  configureDeities({ base: './models/v2/', lite: isLite(), env: o.env || null, skeletonUtils: o.skeletonUtils });
  const loader = new GLTFLoader();
  const keep = (o.keepOut || []).slice();      // [{x,z,r}] Bereiche, die frei bleiben (Händler, Tafel, Feuer, Start ...)
  const free = (x, z, ignore) => {
    if (Math.abs(x) > terrain.half - 30 || Math.abs(z) > terrain.half - 30) return false;
    if (terrain.inZone(x, z, 'future1', 1.4)) return false;
    if (terrain.normalAt(x, z).y < 0.94) return false;
    for (const k of keep) if (k !== ignore && Math.hypot(x - k.x, z - k.z) < k.r) return false;
    for (const t of terrain.trees.list) if (t.alive && Math.hypot(x - t.x, z - t.z) < 2.6) return false;
    for (const r of terrain.trees.rocks) if (Math.hypot(x - r.x, z - r.z) < 1.2 + r.s) return false;
    for (const c of controller.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + 1.4) return false;
    return true;
  };
  function spot(w) { // nächste freie Stelle am Wunschort (Spirale)
    for (let r = 0; r < 24; r += 1) for (let i = 0; i < Math.max(1, Math.round(r * 5)); i++) {
      const a = (i / Math.max(1, Math.round(r * 5))) * 6.283, x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r;
      if (free(x, z)) return { x, z };
    }
    return { x: w.x, z: w.z };
  }

  // Leichtmodus: viele kleine Roben-Teile mit gleichem Material zu einem Mesh zusammenfassen (weniger Zeichenaufrufe)
  function mergeStatic(root) {
    root.updateMatrixWorld(true);
    const groups = new Map(), inv = new THREE.Matrix4();
    const anchorOf = (o) => { // erster Vorfahre, der ein Knochen oder die Haltergruppe ist; Gruppen mit Eigenbewegung (Drehen) ausschließen
      for (let a = o.parent; a; a = a.parent) { if (a.userData.spin || a.userData.flower || a.userData.update) return null; if (a.isBone || a.name === 'deity_holder') return a; if (a === root) return null; }
      return null; };
    root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.name !== 'deity_autotick' && !Object.keys(o.userData).length) {
      const an = anchorOf(o); if (!an) return; const key = an.uuid + '|' + o.material.uuid; (groups.get(key) || groups.set(key, { an, list: [] }).get(key)).list.push(o); } });
    let n = 0;
    for (const { an, list: arr } of groups.values()) {
      if (arr.length < 2) continue; inv.copy(an.matrixWorld).invert();
      const geos = arr.map((m) => { const g = m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g : g.toNonIndexed(); });
      const idx = geos.filter((g) => g.index).length; const same = geos.map((g) => (idx === geos.length ? g : g.index ? g.toNonIndexed() : g));
      const mg = mergeGeometries(same, false); if (!mg) continue;
      const m = new THREE.Mesh(mg, arr[0].material); m.castShadow = false; an.add(m);
      for (const a of arr) { a.parent.remove(a); a.geometry.dispose(); } n++;
    }
    return n;
  }
  const list = []; const mapSites = [];
  for (const S of sites(terrain.zones)) {
    const used = [];
    S.ids.forEach((id, i) => {
      const p = spot(S.spots[i]); const def = getDeity(id);
      const dx = S.face.x - p.x, dz = S.face.z - p.z;
      // Blickrichtung: Figur blickt bei rotation.y = 0 nach +Z, bei Drehung a nach (sin a, cos a) -> a = atan2(dx, dz)
      const yaw = Math.atan2(dx, dz);
      const d = { id, def, site: S.id, x: p.x, z: p.z, y: H(p.x, p.z), yaw, g: null, state: 'weg', dist: Infinity, ready: false };
      list.push(d); used.push(d); keep.push({ x: p.x, z: p.z, r: 1.6 }); controller.colliders.push({ x: p.x, z: p.z, r: 0.7 });
      kit.interact.register({ id: 'gott_' + id, type: 'gottheit', x: p.x, z: p.z, radius: 3.4, pickHeight: 1.7 * (def.height || 1), enabled: () => d.state === 'da',
        label: () => `${def.name} · ${def.role}`,
        onInteract: () => { kit.toast(`${def.name} – ${def.role}. ${def.text}`, 6500); kit.events.emit('deity', d); } });
    });
    const cx = used.reduce((a, d) => a + d.x, 0) / used.length, cz = used.reduce((a, d) => a + d.z, 0) / used.length;
    mapSites.push({ id: 'gott_' + S.id, label: S.label, x: cx, z: cz });
    kit.map.addMarker({ id: 'gott_' + S.id, type: 'gottheit', label: S.label, x: cx, z: cz });
  }

  const conf = () => (isLite() ? { load: 30, drop: 42, cap: 3, anim: 20, label: 9 } : { load: 60, drop: 78, cap: 6, anim: 40, label: 14 });
  let cfg = conf(), busy = 0, acc = 0, frame = 0; const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
  function load(d) {
    configureDeities({ lite: isLite() });
    d.state = 'laedt'; busy++;
    const g = createDeity(THREE, loader, d.def); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; g.visible = false; scene.add(g); d.g = g;
    g.userData.setLabelVisible(false);
    g.userData.ready.then(() => { if (d.state === 'laedt') { if (isLite()) { try { mergeStatic(g); } catch (e) { console.warn('Zusammenfassen', e); } } d.state = 'da'; g.visible = true; } else { dispose(d); } busy--; }).catch((e) => { console.warn('Gottheit', d.id, e); busy--; d.state = 'fehler'; });
  }
  function dispose(d) { if (!d.g) { d.state = 'weg'; return; } scene.remove(d.g); try { d.g.userData.dispose(); } catch (_) { /* egal */ } d.g = null; d.state = 'weg'; }
  function update(dt) {
    frame++; acc += dt; cfg = conf();
    const pp = kit.player.position, cam = kit.camera;
    for (const d of list) d.dist = Math.hypot(d.x - pp.x, d.z - pp.z);
    if (acc > 0.4) { // Laden/Entladen höchstens alle 0,4 s, immer nur eine Figur gleichzeitig laden
      acc = 0;
      for (const d of list) if ((d.state === 'da' || d.state === 'laedt') && d.dist > cfg.drop) { if (d.state === 'da') dispose(d); else d.state = 'weg'; }
      const act = list.filter((d) => d.state === 'da' || d.state === 'laedt').length;
      if (!busy && act < cfg.cap) { const c = list.filter((d) => d.state === 'weg' && d.dist < cfg.load).sort((a, b) => a.dist - b.dist)[0]; if (c) load(c); }
      else if (act > cfg.cap) { const far = list.filter((d) => d.state === 'da').sort((a, b) => b.dist - a.dist)[0]; if (far) dispose(far); }
    }
    cam.getWorldDirection(fwd);
    for (const d of list) {
      if (d.state !== 'da') continue;
      // nur zeichnen, wenn im Blickfeld (Skinned Meshes werden sonst immer gezeichnet)
      tmp.set(d.x - cam.position.x, 0, d.z - cam.position.z); const L = tmp.length() || 1;
      const inView = d.dist < 6 || (tmp.x * fwd.x + tmp.z * fwd.z) / (L * Math.hypot(fwd.x, fwd.z) || 1) > 0.25;
      d.g.visible = inView;
      if (!inView) continue;
      d.g.userData.setLabelVisible(d.dist < cfg.label);
      if (d.dist < cfg.anim && (d.dist < 14 || (frame + d.id.length) % 2 === 0)) d.g.userData.update(d.dist < 14 ? dt : dt * 2);
    }
  }
  kit.onUpdate((dt) => update(dt));
  return { list, sites: mapSites, defs: DEITIES, update, get loaded() { return list.filter((d) => d.state === 'da').length; }, get loading() { return list.filter((d) => d.state === 'laedt').length; } };
}
