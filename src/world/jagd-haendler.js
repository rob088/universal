// Jagdtier (Hirsch) und Händler – NUR Erscheinen (Spawning) und Animation (Toolbot). Spielmechanik, Waffen, Inventar und
// Oberfläche baut ein anderes Teammitglied; dieses Modul hört nur auf Ereignisse und meldet Animations-Ende.
// Modelle (CC0, menschliche Autoren, keine KI-Modelle), Quelle/Lizenz: assets/LIZENZEN.txt und HANDOVER-ANTIKE-PLUS.md
//   assets/hirsch.glb   – „Deer“ von Quaternius (Ultimate Animated Animal Pack), https://poly.pizza/m/T6Cs7tmMHJ, CC0 1.0
//   assets/haendler.glb – „Farmer“ von Quaternius (Ultimate Modular Men Pack), https://poly.pizza/m/7pn3R6hPvE, CC0 1.0
// Beim Laden werden alle Teile eines Modells (je Material ein Teil) zu EINEM Skinned-Mesh mit Vertexfarben zusammengeführt
// → 1 Draw-Call je Figur (+1 im Schatten, nur Voll-Modus).
// Ereignisse (kit.events, Format bereich:aktion):
//   empfängt 'jagd:treffer' { id }  → das Tier mit dieser id spielt „Fallen/Tod“
//   sendet   'jagd:gefallen' { id, x, z } wenn die Tod-Animation fertig ist (Beute/Fell vergibt die Spielmechanik)
//   empfängt 'handel:start' { id }  → Händler spielt die Handel-Geste (ohne id: alle Händler dieses Moduls)
//   sendet   'handel:geste' { id } wenn die Geste fertig ist
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { istLand, naechstesLand } from './antike-wandel.js';

export const JAGD_ASSETS = {
  tier: { file: './assets/hirsch.glb', name: 'Hirsch', autor: 'Quaternius', quelle: 'https://poly.pizza/m/T6Cs7tmMHJ', paket: 'Ultimate Animated Animal Pack', lizenz: 'CC0 1.0', lizenzLink: 'https://creativecommons.org/publicdomain/zero/1.0/',
    hoehe: 1.7, clips: { idle: 'Idle', idle2: 'Idle_2', fressen: 'Eating', gehen: 'Walk', lauf: 'Gallop', tod: 'Death', treffer: 'Idle_HitReact_Left' } },
  haendler: { file: './assets/haendler.glb', name: 'Händler', autor: 'Quaternius', quelle: 'https://poly.pizza/m/7pn3R6hPvE', paket: 'Ultimate Modular Men Pack', lizenz: 'CC0 1.0', lizenzLink: 'https://creativecommons.org/publicdomain/zero/1.0/',
    hoehe: 1.8, clips: { idle: 'CharacterArmature|Idle', idle2: 'CharacterArmature|Idle_Neutral', geste: 'CharacterArmature|Interact', winken: 'CharacterArmature|Wave', gehen: 'CharacterArmature|Walk' } },
};

const loader = new GLTFLoader(); const cache = {};
/** Lädt ein Modell einmal und fasst alle Skinned-Teile mit gleichem Skelett zu einem Mesh mit Vertexfarben zusammen. */
function loadMerged(file) {
  return (cache[file] ||= loader.loadAsync(file).then((g) => {
    const root = g.scene, parts = [];
    root.updateMatrixWorld(true);
    root.traverse((o) => { if (o.isSkinnedMesh) parts.push(o); });
    // gleiche Knochen (Objekte) = gleiches Skelett, auch wenn jedes Teil ein eigenes Skeleton-Objekt hat
    const bySkel = new Map(); for (const m of parts) { const k = m.skeleton.bones[0]; (bySkel.get(k) || bySkel.set(k, []).get(k)).push(m); }
    let tris = 0;
    for (const [, list] of bySkel) {
      const ref = list[0], skel = ref.skeleton;
      const same = list.every((m) => m.bindMatrix.equals(ref.bindMatrix) && m.skeleton.bones.length === skel.bones.length && m.skeleton.bones.every((b, i) => b === skel.bones[i] && m.skeleton.boneInverses[i].equals(skel.boneInverses[i])));
      if (!same || list.length < 2) { for (const m of list) { m.material = toLambert(m.material); tris += triCount(m.geometry); } continue; }
      const geos = list.map((m) => {
        const g2 = new THREE.BufferGeometry(); const a = m.geometry.attributes;
        for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g2.setAttribute(k, a[k].clone());
        if (m.geometry.index) g2.setIndex(m.geometry.index.clone());
        // (Lage des Knotens spielt beim Skinning keine Rolle: gleiche bindMatrix + gleiche Knochen → gleiche Endposition)
        const c = (m.material && m.material.color) ? m.material.color : new THREE.Color(1, 1, 1), n = g2.attributes.position.count, col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
        g2.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g2;
      });
      const merged = mergeGeometries(geos, false); if (!merged) continue;
      const sm = new THREE.SkinnedMesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true }));
      sm.name = 'figur-' + (ref.name || 'teil'); sm.position.copy(ref.position); sm.quaternion.copy(ref.quaternion); sm.scale.copy(ref.scale);
      ref.parent.add(sm); sm.bind(skel, ref.bindMatrix);
      for (const m of list) { m.parent.remove(m); m.geometry.dispose(); }
      tris += triCount(merged);
    }
    root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; } });
    // Größe aus den gehäuteten Punkten (Knochen-Skalierung des Modells berücksichtigt)
    root.updateMatrixWorld(true); const box = new THREE.Box3(), v = new THREE.Vector3();
    root.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / 600));
      for (let i = 0; i < n; i += step) { if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(o.geometry.attributes.position, i); box.expandByPoint(v.applyMatrix4(o.matrixWorld)); } });
    return { root, clips: g.animations, tris, height: box.max.y - box.min.y || 1, minY: box.min.y };
  }));
}
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
function toLambert(m) { if (!m || m.isMeshLambertMaterial) return m; const l = new THREE.MeshLambertMaterial({ color: m.color || 0xffffff, map: m.map || null }); return l; }

let nextId = 1;
/** Gemeinsamer Aufbau: Klon, Skalierung auf Zielhöhe, Mixer, Clips, Aktualisierung über kit.onUpdate */
async function spawn(kit, kind, pos, o) {
  const A = JAGD_ASSETS[kind], M = await loadMerged(o.file || A.file);
  const group = new THREE.Group(); group.name = kind + '-' + (o.id || nextId);
  const model = SkeletonUtils.clone(M.root); const s = (o.hoehe || A.hoehe) / M.height; model.scale.multiplyScalar(s); model.position.y = -M.minY * s;
  const lite = !!(kit.Q && kit.Q.lite);
  model.traverse((m) => { if (m.isMesh) { m.castShadow = !lite; m.receiveShadow = true; } });
  group.add(model);
  const H = kit.terrain && kit.terrain.getHeightAt ? kit.terrain.getHeightAt(pos.x, pos.z) : 0;
  group.position.set(pos.x, pos.y ?? H, pos.z); group.rotation.y = pos.ry || 0;
  (o.parent || kit.scene).add(group);
  const mixer = new THREE.AnimationMixer(model), actions = {};
  for (const [k, name] of Object.entries(A.clips)) { const c = M.clips.find((x) => x.name === name) || M.clips.find((x) => x.name.endsWith('|' + name)); if (c) actions[k] = mixer.clipAction(c); }
  let cur = null, dead = false;
  function play(k, { once = false, fade = 0.25 } = {}) {
    const a = actions[k]; if (!a || cur === a) return !!a;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.enabled = true;
    if (cur) cur.crossFadeTo(a, fade, false); a.play(); cur = a; return true;
  }
  const upd = (dt) => { if (!dead) mixer.update(dt); };
  kit.onUpdate(upd);
  const lis = lite ? 1 : 2;
  return { A, M, group, model, mixer, actions, play, get current() { return cur ? Object.keys(actions).find((k) => actions[k] === cur) : null; },
    stats: () => ({ dreiecke: M.tris, drawCalls: 1, drawCallsMitSchatten: lis, clips: Object.keys(actions) }),
    stop() { dead = true; group.parent && group.parent.remove(group); mixer.stopAllAction(); } };
}

/**
 * Jagdtier (Hirsch) an pos {x, z, y?, ry?} erscheinen lassen. Zustände: 'idle' | 'fressen' | 'gehen' | 'lauf' | 'tod'.
 * Bewegung (Weg, Flucht) macht die Spielmechanik: sie setzt group.position und ruft setZustand('lauf').
 * Land: Liegt der Erscheinungsort im Wasser (See auf der Erde, Meer nach welt:wandel), erscheint das Tier am nächsten Landpunkt.
 * Danach prüft es in jedem Bild seine Lage: steht es im Wasser, läuft es mit `tempo` (m/s) zurück zu seinem Landplatz.
 * Das gilt auf der Erde-Karte, nach dem Wandel und nach dem Zurückschalten (Land/Wasser-Prüfung: istLand in antike-wandel.js).
 * @returns {Promise<{id, group, setZustand(z):boolean, treffer():void, zustand, tot:boolean, stats(), dispose()}>}
 */
export async function spawnTier(kit, pos, o = {}) {
  const id = o.id || 'hirsch-' + nextId++; const S = await spawn(kit, 'tier', pos, { ...o, id });
  let zustand = 'idle', tot = false; S.play('idle');
  const T = kit.terrain, tempo = o.tempo ?? 3.2;
  // Erscheinungsort an Land legen
  if (!istLand(kit, S.group.position.x, S.group.position.z)) {
    const L = naechstesLand(kit, S.group.position.x, S.group.position.z);
    if (L) { S.group.position.x = L.x; S.group.position.z = L.z; if (T && T.getHeightAt) S.group.position.y = T.getHeightAt(L.x, L.z); }
  }
  const platz = { x: S.group.position.x, z: S.group.position.z };
  let rueck = null;
  let weg = false;
  const landWache = (dt) => {
    if (weg || tot) return; const P = S.group.position;
    if (istLand(kit, P.x, P.z)) { rueck = null; platz.x = P.x; platz.z = P.z; return; }
    if (!rueck || !istLand(kit, rueck.x, rueck.z)) rueck = istLand(kit, platz.x, platz.z) ? { ...platz } : naechstesLand(kit, P.x, P.z);
    if (!rueck) return;
    const dx = rueck.x - P.x, dz = rueck.z - P.z, d = Math.hypot(dx, dz); if (d < 1e-3) return;
    if (d < 0.8) { P.x = rueck.x; P.z = rueck.z; if (T && T.getHeightAt) P.y = T.getHeightAt(P.x, P.z); rueck = null; return; } // letzter Schritt an Land
    const schritt = Math.min(d, tempo * Math.max(0, dt || 0));
    P.x += (dx / d) * schritt; P.z += (dz / d) * schritt;
    if (T && T.getHeightAt) P.y = T.getHeightAt(P.x, P.z);
    let want = Math.atan2(dx, dz), dr = want - S.group.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); S.group.rotation.y += dr * Math.min(1, (dt || 0) * 6);
    if (zustand !== 'lauf' && zustand !== 'gehen') { zustand = 'lauf'; S.play('lauf'); }
  };
  kit.onUpdate(landWache);
  const finished = (e) => { if (e.action === S.actions.tod && tot) kit.events && kit.events.emit('jagd:gefallen', { id, x: S.group.position.x, z: S.group.position.z }); };
  S.mixer.addEventListener('finished', finished);
  const api = {
    id, group: S.group, get zustand() { return zustand; }, get tot() { return tot; },
    setZustand(z) { if (tot) return false; if (z === 'tod') { api.treffer(); return true; } if (!S.actions[z]) return false; zustand = z; return S.play(z); },
    /** Treffer: Fallen/Tod-Animation (einmal, bleibt liegen) */
    treffer() { if (tot) return; tot = true; zustand = 'tod'; S.play('tod', { once: true, fade: 0.12 }); },
    stats: S.stats,
    /** Landplatz, zu dem das Tier aus dem Wasser zurückläuft */
    get landplatz() { return { ...platz }; },
    imWasser() { return !istLand(kit, S.group.position.x, S.group.position.z); },
    /** Land-Prüfung einmal ausführen (normalerweise pro Bild über kit.onUpdate; für Tests mit festen Zeitschritten) */
    landSchritt(dt) { landWache(dt); },
    dispose() { gone = true; kit.events && kit.events.off && kit.events.off('jagd:treffer', onHit); S.mixer.removeEventListener('finished', finished); weg = true; S.stop(); },
  };
  let gone = false; const onHit = (e) => { if (!gone && e && e.id === id) api.treffer(); };
  kit.events && kit.events.on && kit.events.on('jagd:treffer', onHit);
  return api;
}

/**
 * Händler an pos {x, z, y?, ry?}. Zustände: 'idle' | 'geste' (Handel-Geste) | 'winken' | 'gehen'.
 * 'handel:start' { id } spielt die Geste einmal, danach wieder 'idle'.
 */
export async function spawnHaendler(kit, pos, o = {}) {
  const id = o.id || 'haendler-' + nextId++; const S = await spawn(kit, 'haendler', pos, { ...o, id });
  let zustand = 'idle'; S.play('idle');
  const finished = (e) => { if (e.action === S.actions.geste || e.action === S.actions.winken) { kit.events && kit.events.emit('handel:geste', { id }); zustand = 'idle'; S.play('idle'); } };
  S.mixer.addEventListener('finished', finished);
  const api = {
    id, group: S.group, get zustand() { return zustand; },
    setZustand(z) { if (!S.actions[z]) return false; zustand = z; return S.play(z, { once: z === 'geste' || z === 'winken' }); },
    geste() { return api.setZustand('geste'); },
    stats: S.stats,
    dispose() { gone = true; kit.events && kit.events.off && kit.events.off('handel:start', onStart); S.mixer.removeEventListener('finished', finished); S.stop(); },
  };
  let gone = false; const onStart = (e) => { if (!gone && (!e || !e.id || e.id === id)) api.geste(); };
  kit.events && kit.events.on && kit.events.on('handel:start', onStart);
  return api;
}
