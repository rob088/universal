// Spielfigur: geriggte 3D-Modelle (GLB, CC0, siehe CREDITS.md) + Animationen (Idle, Gehen, Rennen, Springen) + Outfits
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';
import { Q, addOutline, smoothNormals, glowSprite } from './style.js';

export const asset = (p) => (typeof window !== 'undefined' && window.__ASSETS && window.__ASSETS[p]) || p;
const loader = new GLTFLoader();
const srcCache = {};
export function loadSource(name) { return (srcCache[name] ||= loader.loadAsync(asset(`./models/${name}.glb`))); }
const texCache = {};
export function loadTex(name) {
  return (texCache[name] ||= new Promise((res, rej) => {
    new THREE.TextureLoader().load(asset(`./models/tex_${name}.png`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; res(t); }, undefined, rej);
  }));
}
let clipsP = null;
export function loadClips() { return (clipsP ||= loadSource('anims').then((g) => Object.fromEntries(g.animations.map((a) => [a.name, a])))); }

const PFX = { rogue_hooded: 'Rogue', rogue: 'Rogue', mage: 'Mage', knight: 'Knight' };
const HEAD = { rogue_hooded: 'Rogue_Head_Hooded', rogue: 'Rogue_Head', mage: 'Mage_Head', knight: 'Knight_Head' };
const HAT = { mage: 'Mage_Hat', knight: 'Knight_Helmet' };
const BODY = ['Body', 'ArmLeft', 'ArmRight', 'LegLeft', 'LegRight'];
export const SCALE = 1.7;

let envTex = null; export function setEnv(t) { envTex = t; }

function findMesh(scene, name) { let r = null; scene.traverse((o) => { if (!r && o.name === name && o.isMesh) r = o; }); return r; }

function makeMat(src, tex, o = {}) {
  const map = tex || src.map;
  if (Q.lite) return new THREE.MeshLambertMaterial({ map, ...o });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.0, envMap: envTex, envMapIntensity: 0.85, ...o });
}

function buildWings() {
  // Große weiße Federflügel (zwei Federreihen + goldene Kante), Modell-Koordinaten: x rechts, y oben, z vorn
  const g = new THREE.Group(); const wings = [];
  const mw = new THREE.MeshStandardMaterial({ color: '#fff1c2', roughness: 0.55, emissive: '#ffd36a', emissiveIntensity: 0.22, side: THREE.DoubleSide });
  const mw2 = new THREE.MeshStandardMaterial({ color: '#ffd978', roughness: 0.55, emissive: '#ffb23a', emissiveIntensity: 0.2, side: THREE.DoubleSide });
  const mg = new THREE.MeshStandardMaterial({ color: '#f0a21e', roughness: 0.35, metalness: 0.3, emissive: '#a05a00', emissiveIntensity: 0.3 });
  const feather = (len, wid, mat) => { const gg = new THREE.SphereGeometry(1, 12, 8); gg.scale(wid, len / 2, 0.022); gg.translate(0, len / 2, 0); const m = new THREE.Mesh(gg, mat); m.castShadow = !Q.lite; const h = new THREE.Group(); h.add(m); return h; };
  [-1, 1].forEach((s) => {
    const w = new THREE.Group(); w.position.set(s * 0.1, 0, 0); w.userData.wing = true; g.add(w);
    const n = 7;
    for (let i = 0; i < n; i++) { // hintere, lange Reihe
      const f = feather(0.95 - i * 0.075, 0.075, i === 0 ? mg : mw); f.rotation.z = -s * (0.25 + i * 0.2); f.rotation.x = -0.12 - i * 0.01; w.add(f);
    }
    for (let i = 0; i < n - 1; i++) { // vordere, kürzere Reihe
      const f = feather(0.55 - i * 0.05, 0.07, mw2); f.rotation.z = -s * (0.4 + i * 0.2); f.rotation.x = 0.06; f.position.z = 0.025; w.add(f);
    }
    wings.push(w);
  });
  g.userData.wings = wings; return g;
}

// spec: { body, head, hat, cape, tex, tint, wings }
export async function buildModel(spec) {
  const srcBody = await loadSource(spec.body); const srcHead = await loadSource(spec.head);
  const hatSrc = spec.hat ? await loadSource(spec.hat) : null; const capeSrc = spec.cape ? await loadSource(spec.cape) : null;
  const tex = spec.tex ? await loadTex(spec.tex) : null;
  const root = SkeletonUtils.clone(srcBody.scene);
  const pfx = PFX[spec.body];
  const bodyNames = new Set(BODY.map((n) => `${pfx}_${n}`));
  const rm = []; let skel = null, hostParent = null, bindM = null;
  root.traverse((o) => {
    if (o.isSkinnedMesh) { if (!skel) { skel = o.skeleton; hostParent = o.parent; } if (!bodyNames.has(o.name)) rm.push(o); }
    else if (o.isMesh && /_(Hat|Helmet|Cape)$/.test(o.name)) rm.push(o);
  });
  rm.forEach((o) => o.parent.remove(o));
  const tinted = [];
  const fixMat = (o, isBodyish) => { const m = makeMat(o.material, tex || (o.material && o.material.map)); if (spec.tint && isBodyish) m.color.set(spec.tint); o.material = m; o.castShadow = !Q.lite; o.receiveShadow = false; o.frustumCulled = false; };
  root.traverse((o) => { if (o.isSkinnedMesh) fixMat(o, true); });
  // Kopf
  const hs = findMesh(srcHead.scene, HEAD[spec.head]);
  if (hs) {
    const m = new THREE.SkinnedMesh(hs.geometry, makeMat(hs.material, tex)); m.name = hs.name; m.bind(skel, hs.bindMatrix); m.castShadow = !Q.lite; m.frustumCulled = false; hostParent.add(m);
  }
  const attach = (srcG, name, tintIt) => {
    const sm = findMesh(srcG.scene, name); if (!sm) return;
    const bone = root.getObjectByName(sm.parent.name); if (!bone) return;
    const c = sm.clone(); c.material = makeMat(sm.material, tex || sm.material.map); if (spec.tint && tintIt) c.material.color.set(spec.tint); c.castShadow = !Q.lite; c.frustumCulled = false; bone.add(c);
  };
  if (hatSrc) attach(hatSrc, HAT[spec.hat], false);
  if (capeSrc) attach(capeSrc, `${PFX[spec.cape]}_Cape`, true);
  let wings = null;
  if (spec.wings) {
    const ch = root.getObjectByName('chest');
    if (ch) { // an den Brustkorb hängen, Ausrichtung im Modellraum erhalten (folgt dem Atmen und der Bewegung)
      root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ch.matrixWorld).invert();
      const want = new THREE.Matrix4().makeTranslation(0, 1.08, -0.15); const loc = inv.multiply(want);
      wings = buildWings(); loc.decompose(wings.position, wings.quaternion, wings.scale); ch.add(wings);
    }
  }
  if (!Q.lite) root.traverse((o) => { if (o.isMesh && !o.userData.noOutline && o.name !== 'outline') { if (o.geometry) addOutline(o, o.geometry.attributes.position.count < 700 && o.parent && o.parent.parent && o.parent.parent.userData.wing ? 0.02 : 0.012, '#171028'); } });
  root.userData.wings = wings ? wings.userData.wings : null;
  return root;
}

// Figur im Spiel: Modell + Animator
export class Hero {
  constructor() { this.group = new THREE.Group(); this.model = null; this.mixer = null; this.act = {}; this.cur = null; this.t = Math.random() * 6; this.oneShot = null; this.air = false; this.clips = null; }
  async setSpec(spec) {
    const clips = this.clips || (this.clips = await loadClips());
    const model = await buildModel(spec);
    if (this.model) { this.group.remove(this.model); this.mixer && this.mixer.stopAllAction(); }
    this.model = model; model.scale.setScalar(SCALE); this.group.add(model);
    this.mixer = new THREE.AnimationMixer(model); this.act = {};
    for (const n of ['Idle', 'Walking_A', 'Running_A', 'Jump_Start', 'Jump_Idle', 'Jump_Land', 'Interact', 'Cheer', 'Spellcast_Raise', 'Use_Item']) {
      if (!clips[n]) continue; const a = this.mixer.clipAction(clips[n]); a.enabled = true; this.act[n] = a;
    }
    ['Jump_Start', 'Jump_Land', 'Interact', 'Cheer', 'Spellcast_Raise', 'Use_Item'].forEach((n) => { if (this.act[n]) { this.act[n].setLoop(THREE.LoopOnce, 1); this.act[n].clampWhenFinished = true; } });
    this.chest = model.getObjectByName('chest'); this.spine = model.getObjectByName('spine');
    this.cur = null; this.oneShot = null; this._to('Idle', 0);
    return this;
  }
  _to(name, fade = 0.18) {
    const a = this.act[name]; if (!a || this.cur === name) return;
    const p = this.cur && this.act[this.cur];
    a.reset().play(); a.enabled = true; a.setEffectiveWeight(1);
    if (p) p.crossFadeTo(a, fade, false);
    this.cur = name;
  }
  play(name) { // Einmal-Animation (Jubeln, Benutzen), danach zurück zur Bewegung
    const a = this.act[name]; if (!a) return; this.oneShot = name; this._to(name, 0.12); const t = a.getClip().duration; this.oneShotUntil = this.t + Math.min(t, 1.8);
  }
  // speed: Einheiten/s am Boden; air: in der Luft; vy: vertikale Geschwindigkeit
  update(dt, speed, air, vy, lock) {
    this.t += dt;
    if (!this.mixer) return;
    if (air && !this.air) { this.air = true; this.oneShot = null; this._to(this.act.Jump_Start ? 'Jump_Start' : 'Jump_Idle', 0.08); this.airT = 0; }
    if (!air && this.air) { this.air = false; if (this.act.Jump_Land) { this.oneShot = 'Jump_Land'; this.oneShotUntil = this.t + 0.25; this._to('Jump_Land', 0.06); } }
    if (this.air) { this.airT += dt; if (this.airT > 0.22 && this.cur === 'Jump_Start' && this.act.Jump_Idle) this._to('Jump_Idle', 0.15); }
    else if (this.oneShot && this.t < this.oneShotUntil && speed < 1.2) { /* läuft noch */ }
    else {
      this.oneShot = null;
      if (speed < 0.35) this._to('Idle', 0.22);
      else if (speed < 5.2) { this._to('Walking_A', 0.18); this.act.Walking_A.timeScale = Math.max(0.6, speed / 3.3); }
      else { this._to('Running_A', 0.18); this.act.Running_A.timeScale = Math.max(0.8, speed / 7.4); }
    }
    this.mixer.update(dt);
    // sichtbares Atmen: Brustkorb hebt und senkt sich (zusätzlich zur Idle-Animation)
    const k = Math.sin(this.t * 2.1); const amp = speed < 0.35 && !air ? 1 : 0.35;
    if (this.chest) this.chest.scale.set(1 + 0.045 * k * amp, 1 + 0.03 * k * amp, 1 + 0.05 * k * amp);
    if (this.spine) this.spine.scale.setScalar(1 + 0.012 * k * amp);
    if (this.model) this.model.position.y = 0.012 * k * amp - 0.012 * amp;
    const w = this.model && this.model.userData.wings;
    if (w) { const f = Math.sin(this.t * (air ? 9 : 2.2)) * (air ? 0.45 : 0.07); w[0].rotation.y = 0.5 + f; w[1].rotation.y = -0.5 - f; }
  }
  dispose() { this.mixer && this.mixer.stopAllAction(); }
}

// Spec aus Figur + Outfit-Wahl
export function specFor(style, opts = {}) {
  const { umhang = true, kapuze = true, fluegel = false, farbe = 'original' } = opts;
  const tintMap = { original: null, nacht: '#4a4a5c', gold: '#ffd476', purpur: '#b88aff' };
  const tint = tintMap[farbe] || null;
  let s;
  switch (style) {
    case 'kutte': s = { body: 'mage', head: 'mage', hat: kapuze ? 'mage' : null, cape: umhang ? 'mage' : null, tex: 'magic' }; break;
    case 'heilerin': s = { body: 'mage', head: 'mage', hat: null, cape: umhang ? 'mage' : null, tex: 'holy', wings: true }; break;
    case 'ruestung': s = { body: 'knight', head: 'knight', hat: kapuze ? 'knight' : null, cape: umhang ? 'knight' : null }; break;
    case 'robe': s = { body: 'mage', head: 'mage', hat: kapuze ? 'mage' : null, cape: umhang ? 'mage' : null }; break;
    case 'haendler': s = { body: 'rogue', head: 'rogue', hat: null, cape: 'rogue' }; break;
    default: s = { body: 'rogue_hooded', head: kapuze ? 'rogue_hooded' : 'rogue', hat: null, cape: umhang ? 'rogue' : null };
  }
  if (fluegel) s.wings = true;
  s.tint = tint; return s;
}
