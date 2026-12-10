// Realistische Spielfiguren: Kleidungsteile + Kopf + Frisur auf einem gemeinsamen Humanoid-Skelett (alle CC0, siehe THIRD-PARTY.txt),
// PBR-Materialien (Farbe, Normalen, Rauheit/AO), Motion-Capture-artige Animationen, Bogen/Stab, gefiederte Flügel mit eigenem Rig.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';
import { buildWings, animateWings } from './wings.js';

export const Q = { lite: false };
export const asset = (p) => (typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[p]) || p;
const loader = new GLTFLoader();
const gltfCache = {}, texCache = {};
const D = './models/v2/';
export const loadGltf = (n) => (gltfCache[n] ||= loader.loadAsync(asset(`${D}${n}.glb`)));
export function loadTex(n, srgb = true) {
  return (texCache[n] ||= new Promise((res, rej) => new THREE.TextureLoader().load(asset(`${D}${n}.jpg`), (t) => { t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, rej)));
}
let envTex = null; export function setEnv(t) { envTex = t; }

// Stile (Kleidung) je Geschlecht; Textur-Varianten derselben Kleidung
export const STYLES = {
  jaeger:   { m: 'male_ranger', f: 'female_ranger', tex: 'ranger_green', set: 'ranger', name: 'Grüne Kapuzen-Kutte' },
  kutte:    { m: 'male_ranger', f: 'female_ranger', tex: 'ranger_black', set: 'ranger', name: 'Schwarze Kapuzen-Kutte' },
  heilerin: { m: 'male_ranger', f: 'female_ranger', tex: 'ranger_white', set: 'ranger', name: 'Heilerinnen-Gewand', hood: false },
  ruestung: { m: 'male_ranger', f: 'female_ranger', tex: 'ranger_brown', set: 'ranger', name: 'Lederrüstung' },
  robe:     { m: 'male_peasant', f: 'female_peasant', tex: 'peasant', set: 'peasant', name: 'Wanderkleidung' },
  haendler: { m: 'male_peasant', f: 'female_peasant', tex: 'peasant_2', set: 'peasant', name: 'Händlerkleidung' },
};
// Figuren: Geschlecht des Körpers, Frisur, Ausrüstung
export const FIGURES = {
  robinhood: { sex: 'm', hair: ['hair_beard'], brows: 'eyebrows_regular', weapon: 'bow', quiver: true },
  kriegerin: { sex: 'f', hair: ['hair_buns'], brows: 'eyebrows_female', weapon: 'bow', quiver: true },
  coachin:   { sex: 'f', hair: ['hair_buns'], brows: 'eyebrows_female', weapon: 'bow' },
  haendler:  { sex: 'm', hair: ['hair_simpleparted', 'hair_beard'], brows: 'eyebrows_regular', weapon: null },
};
const HAIR = { robinhood: '#6a4a30', magiceric: '#cfcac0', christine: '#fff0c8', kriegerin: '#7a3a20', coachin: '#4a3020', haendler: '#8a8070' };
const TINT = { original: null, nacht: '#5a5a66', gold: '#ffe2a0', purpur: '#c8a8ff' };

function pbr(map, nrm, orm, o = {}) {
  if (Q.lite) { const { roughness, metalness, envMapIntensity, ...rest } = o; return new THREE.MeshLambertMaterial({ map, ...rest }); } // Lambert kennt kein roughness/metalness (V6: keine Konsolenwarnung)
  return new THREE.MeshStandardMaterial({ map, normalMap: nrm || null, roughnessMap: orm || null, aoMap: orm || null, metalnessMap: orm || null, roughness: 1, metalness: orm ? 1 : 0, envMap: envTex, envMapIntensity: 0.6, ...o });
}
function rebind(srcMesh, skel, mat) {
  const m = new THREE.SkinnedMesh(srcMesh.geometry, mat); m.name = srcMesh.name;
  m.bind(new THREE.Skeleton(skel.bones, srcMesh.skeleton.boneInverses), srcMesh.bindMatrix);
  m.castShadow = !Q.lite; m.frustumCulled = false; return m;
}
const skinned = (g) => { const a = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) a.push(o); }); return a; };

// Bogen (Holz, Griff, Sehne) – im Code gebaut
export function buildBow() {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.6 });
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16 - 0.5; pts.push(new THREE.Vector3(Math.sin(t * Math.PI) * 0.0 + (1 - Math.cos(t * 2.2)) * 0.22, t * 1.25, 0)); }
  const limb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 6), wood); limb.castShadow = !Q.lite; g.add(limb);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), new THREE.MeshStandardMaterial({ color: '#2b1d14', roughness: 0.9 })); g.add(grip);
  const top = pts[pts.length - 1], bot = pts[0];
  const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([top, bot]), new THREE.LineBasicMaterial({ color: '#e8e2d0' })); g.add(str);
  g.userData.kind = 'bow'; return g;
}
function buildStaff() {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 1.7, 8), new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.7 })); s.castShadow = !Q.lite; g.add(s);
  const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshStandardMaterial({ color: '#7a4dff', emissive: '#6a3cff', emissiveIntensity: 1.6, roughness: 0.2 })); c.position.y = 0.9; g.add(c);
  g.userData.kind = 'staff'; g.userData.crystal = c; return g;
}
function buildQuiver() {
  const g = new THREE.Group();
  const q = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.55, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.85, side: THREE.DoubleSide })); g.add(q);
  for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.7, 4), new THREE.MeshStandardMaterial({ color: '#8a6a40' })); a.position.set((i % 3 - 1) * 0.025, 0.12, ((i / 3) | 0) * 0.03 - 0.015); g.add(a);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.09), new THREE.MeshStandardMaterial({ color: '#e9e4da', side: THREE.DoubleSide })); f.position.copy(a.position).setY(0.44); g.add(f); }
  return g;
}

// opts: { figure, style, color, hood, pauldron, wings }
export async function buildCharacter(opts) {
  const F = FIGURES[opts.figure] || FIGURES.robinhood; const S = STYLES[opts.style] || STYLES.jaeger; const sex = F.sex;
  const [body, head, ...hairs] = await Promise.all([loadGltf(S[sex]), loadGltf(sex === 'm' ? 'head_male' : 'head_female'), ...[...F.hair, F.brows].map(loadGltf)]);
  const lite = Q.lite;
  const [tex, nrm, orm, skin, headT, eye, hair1, hair2] = await Promise.all([loadTex(S.tex), lite ? null : loadTex(`${S.set}_n`, false), lite ? null : loadTex(`${S.set}_orm`, false),
    loadTex(sex === 'm' ? 'skin_m' : 'skin_f'), loadTex(sex === 'm' ? 'head_m' : 'head_f'), loadTex('eye'), loadTex('hair1'), loadTex('hair2')]);
  const root = SkeletonUtils.clone(body.scene); root.name = 'figure';
  if (F.scale) root.scale.setScalar(F.scale); // V6: Maya etwas kleiner
  let skel = null; root.traverse((o) => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
  const tint = TINT[opts.color] || S.tint || null;
  const cloth = pbr(tex, nrm, orm); if (tint) cloth.color.set(tint);
  const skinM = pbr(skin, null, null, { roughness: 0.62 });
  const hoodOn = opts.hood !== false && S.hood !== false;
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return; o.castShadow = !lite; o.frustumCulled = false;
    if (/Hood/.test(o.name)) o.visible = hoodOn;
    if (/Pauldron/.test(o.name)) o.visible = opts.pauldron !== false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const nm = mats.map((m) => (/Regular|Skin/i.test(m.name) ? skinM : cloth)); o.material = Array.isArray(o.material) ? nm : nm[0];
  });
  // Kopf (Gesicht, Augen, Brauen aus dem Grundkörper)
  const host = skel.bones[0].parent;
  for (const m of skinned(head)) {
    const mn = m.material.name || '';
    const mat = /Eyes/.test(mn) ? pbr(eye, null, null, { roughness: 0.15 }) : /Hair/.test(mn) ? null : pbr(headT, null, null, { roughness: 0.6 });
    if (!mat) continue; host.add(rebind(m, skel, mat));
  }
  // Frisur und Brauen; unter der Kapuze nur Bart und Brauen
  hairs.forEach((g, i) => {
    const name = [...F.hair, F.brows][i]; if (hoodOn && /long|buns|simpleparted/.test(name)) return;
    for (const m of skinned(g)) {
      const t = /beard|brows/.test(name) ? hair1 : hair2;
      host.add(rebind(m, skel, pbr(t, null, null, { roughness: 0.75, color: F.hairColor || HAIR[opts.figure] || '#5a4030' })));
    }
  });
  // Ausrüstung an Knochen: in der Ruhehaltung (Idle) ausrichten, damit Bogen und Stab senkrecht in der Hand liegen
  const bone = (n) => root.getObjectByName(n);
  const clips = await loadClips(); const tm = new THREE.AnimationMixer(root); if (clips.Idle_Loop) { tm.clipAction(clips.Idle_Loop).play(); tm.update(0.4); }
  root.updateMatrixWorld(true);
  const attach = (obj, boneName, pos, rot) => { const b = bone(boneName); if (!b) return; const inv = new THREE.Matrix4().copy(b.matrixWorld).invert(); const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)); inv.multiply(m); inv.decompose(obj.position, obj.quaternion, obj.scale); b.add(obj); };
  const hl = bone('hand_l'), hr = bone('hand_r');
  let weapon = null;
  if (F.weapon === 'bow' && hl) { weapon = buildBow(); const p = new THREE.Vector3(); hl.getWorldPosition(p); attach(weapon, 'hand_l', [p.x, p.y + 0.02, p.z + 0.03], [0, Math.PI / 2, 0.08]); }
  if (F.weapon === 'staff' && hr) { weapon = buildStaff(); const p = new THREE.Vector3(); hr.getWorldPosition(p); attach(weapon, 'hand_r', [p.x, p.y + 0.15, p.z + 0.02], [0.05, 0, 0]); }
  if (F.quiver) { const q = buildQuiver(); const b = bone('spine_03'); if (b) { const p = new THREE.Vector3(); b.getWorldPosition(p); attach(q, 'spine_03', [p.x + 0.1, p.y + 0.05, p.z - 0.17], [0, 0, -0.5]); } }
  let wings = null;
  if (opts.wings || F.wings) { wings = buildWings({ lite }); const b = bone('spine_03'); if (b) { const p = new THREE.Vector3(); b.getWorldPosition(p); attach(wings, 'spine_03', [p.x, p.y + 0.16, p.z - 0.13], [0, 0, 0]); } }
  // V4: Halte-Anker für Axt/Schwert (rechte Hand, wie der Stab) und Bogen (linke Hand), auch für Figuren ohne eigene Waffe
  const anchors = {};
  if (hr) { const a = new THREE.Object3D(); const p = new THREE.Vector3(); hr.getWorldPosition(p); attach(a, 'hand_r', [p.x, p.y + 0.15, p.z + 0.02], [0.05, 0, 0]); anchors.r = a; }
  if (hl) { const a = new THREE.Object3D(); const p = new THREE.Vector3(); hl.getWorldPosition(p); attach(a, 'hand_l', [p.x, p.y + 0.02, p.z + 0.03], [0, Math.PI / 2, 0.08]); anchors.l = a; }
  tm.stopAllAction(); tm.uncacheRoot(root);
  root.userData = { weapon, wings, figure: opts.figure, anchors };
  return root;
}

// Animationen (gemeinsamer Satz für alle Figuren)
let clipsP = null;
export const loadClips = () => (clipsP ||= loadGltf('anims_h').then((g) => Object.fromEntries(g.animations.map((a) => [a.name, a]))));
// Logische Zustände -> Clips
const MAP = { Idle: 'Idle_Loop', Walk: 'Walk_Loop', Jog: 'Jog_Fwd_Loop', Run: 'Sprint_Loop', JumpStart: 'Jump_Start', Jump: 'Jump_Loop', Land: 'Jump_Land', Interact: 'Interact', PickUp: 'PickUp_Table', Cast: 'Spell_Simple_Shoot', Aim: 'Pistol_Aim_Neutral', Shoot: 'Pistol_Shoot', Chop: 'Sword_Attack', Talk: 'Idle_Talking_Loop', Hit: 'Hit_Chest', Crouch: 'Crouch_Idle_Loop', Roll: 'Roll' };
const ONCE = new Set(['JumpStart', 'Land', 'Interact', 'PickUp', 'Cast', 'Shoot', 'Chop', 'Hit', 'Roll']);

export class Figure {
  constructor() { this.group = new THREE.Group(); this.model = null; this.mixer = null; this.act = {}; this.cur = null; this.t = Math.random() * 5; this.oneShot = null; this.air = false; this.aim = false; }
  async set(opts) {
    const [clips, model] = await Promise.all([loadClips(), buildCharacter(opts)]);
    if (this.model) { this.group.remove(this.model); this.mixer && this.mixer.stopAllAction(); }
    this.model = model; this.group.add(model); this.opts = opts;
    this.mixer = new THREE.AnimationMixer(model); this.act = {};
    for (const [k, c] of Object.entries(MAP)) { if (!clips[c]) continue; const a = this.mixer.clipAction(clips[c]); if (ONCE.has(k)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } this.act[k] = a; }
    this.chest = model.getObjectByName('spine_03'); this.cur = null; this.oneShot = null; this._to('Idle', 0);
    return this;
  }
  _to(name, fade = 0.2) {
    const a = this.act[name]; if (!a || this.cur === name) return;
    const p = this.cur && this.act[this.cur]; a.reset().play(); a.setEffectiveWeight(1); a.timeScale = 1;
    if (p) p.crossFadeTo(a, fade, false); this.cur = name;
  }
  play(name, hold = 0) { const a = this.act[name]; if (!a) return; this.oneShot = name; this._to(name, 0.12); this.oneShotUntil = this.t + (hold || Math.min(a.getClip().duration, 1.6)); }
  update(dt, speed, air) {
    this.t += dt; if (!this.mixer) return;
    if (air && !this.air) { this.air = true; this.oneShot = null; this._to('JumpStart', 0.08); this.airT = 0; }
    if (!air && this.air) { this.air = false; this.oneShot = 'Land'; this.oneShotUntil = this.t + 0.3; this._to('Land', 0.08); }
    if (this.air) { this.airT += dt; if (this.airT > 0.3 && this.cur === 'JumpStart') this._to('Jump', 0.15); }
    else if (this.oneShot && this.t < this.oneShotUntil && speed < 1.2) { /* läuft */ }
    else if (this.aim && speed < 0.5) { this.oneShot = null; this._to('Aim', 0.15); }
    else {
      this.oneShot = null;
      if (speed < 0.3) this._to('Idle', 0.25);
      else if (speed < 2.6) { this._to('Walk', 0.2); this.act.Walk.timeScale = Math.max(0.6, speed / 1.5); }
      else if (speed < 5.2) { this._to('Jog', 0.2); this.act.Jog.timeScale = Math.max(0.75, speed / 3.6); }
      else { this._to('Run', 0.2); this.act.Run.timeScale = Math.max(0.8, speed / 6.2); }
    }
    // V6: im Angriff (kit.v6kampf) laufen Nebenfiguren mit halber Bildrate (billigere Animation)
    if (!this.istHeld && globalThis.__v6kampf) { this._acc = (this._acc || 0) + dt; if ((this._n = (this._n || 0) + 1) % 2) return; dt = this._acc; this._acc = 0; }
    this.mixer.update(dt);
    // Atmen: Brustkorb hebt und senkt sich zusätzlich zur Idle-Animation
    const k = Math.sin(this.t * 1.9); const amp = speed < 0.3 && !air ? 1 : 0.3;
    if (this.chest) this.chest.scale.set(1 + 0.018 * k * amp, 1 + 0.012 * k * amp, 1 + 0.024 * k * amp);
    const w = this.model && this.model.userData.wings; if (w) animateWings(w, this.t, dt, { air, speed, cast: this.oneShot === 'Cast' });
    const wp = this.model && this.model.userData.weapon; if (wp && wp.userData.crystal) wp.userData.crystal.rotation.y += dt * 2;
  }
}
