// V4 · Begleiter: Pferd als Reittier (Taste R: rufen/aufsteigen/absteigen, beritten schneller)
// und Adler, der über der Figur kreist (Taste T: Adlerblick = Kamera kurz von oben).
// Beide aus Three.js-Grundformen gebaut (keine fremden Assets). Einbau in src/main.js über „[V4-HOOK begleiter]“.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, flatShading: true, ...o });
const cast = (m, on) => { m.traverse((x) => { if (x.isMesh) { x.castShadow = on; x.receiveShadow = false; } }); return m; };
const smooth = (x) => x * x * (3 - 2 * x);


// Alle Teile einer Figur zu EINEM Netz mit Knochen verschmelzen (Eckenfarben, starre Zuordnung zum nächsten Knochen):
// ein Pferd/Adler = ein Zeichenaufruf (statt Dutzender), damit das Budget der Antike gehalten wird.
function bake(root, rootBone) {
  root.updateMatrixWorld(true);
  const bones = []; root.traverse((o) => { if (o.isBone) bones.push(o); });
  const parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    let b = o.parent; while (b && !b.isBone) b = b.parent;
    const bi = bones.indexOf(b || rootBone), c = o.material.color;
    const geo = o.geometry.clone(); geo.deleteAttribute('uv'); geo.applyMatrix4(o.matrixWorld);
    const n = geo.attributes.position.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; si[i * 4] = bi; sw[i * 4] = 1; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    parts.push({ mesh: o, geo });
  });
  const merged = mergeGeometries(parts.map((p) => p.geo), false);
  for (const p of parts) { p.mesh.parent.remove(p.mesh); p.mesh.geometry.dispose(); p.geo.dispose(); }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, flatShading: true });
  const sm = new THREE.SkinnedMesh(merged, mat); sm.frustumCulled = false; sm.name = root.name + '-netz';
  root.add(sm); sm.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
}

// ---------- Pferd ----------
function buildHorse() {
  const coat = std('#7a5236'), dark = std('#2b1d14'), hoof = std('#1d1a18'), leather = std('#4a2e1c', { roughness: 0.6 }),
    cloth = std('#2f5a7a'), trim = std('#d8c690', { roughness: 0.5, metalness: 0.3 }), white = std('#e9e2d4');
  const g = new THREE.Group(); g.name = 'v4-pferd';
  const body = new THREE.Bone(); body.position.y = 1.22; g.add(body);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.15, 4, 10), coat); torso.rotation.x = Math.PI / 2; torso.scale.set(1, 1, 1.12); body.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.43, 10, 8), coat); chest.position.set(0, 0.06, 0.62); chest.scale.set(0.95, 1.08, 0.9); body.add(chest);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 8), coat); rump.position.set(0, 0.08, -0.62); rump.scale.set(1, 1.05, 0.95); body.add(rump);
  // Hals + Kopf (Gruppe für Nicken)
  const neckG = new THREE.Bone(); neckG.position.set(0, 0.25, 0.78); body.add(neckG);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.85, 8), coat); neck.position.set(0, 0.33, 0.16); neck.rotation.x = 0.62; neckG.add(neck);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.16), dark); mane.position.set(0, 0.42, 0.02); mane.rotation.x = 0.62; neckG.add(mane);
  const headG = new THREE.Bone(); headG.position.set(0, 0.7, 0.4); neckG.add(headG);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.34), coat); skull.position.set(0, 0, 0.02); headG.add(skull);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 8), coat); muzzle.rotation.x = Math.PI / 2 + 0.55; muzzle.position.set(0, -0.12, 0.28); headG.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), dark); nose.position.set(0, -0.24, 0.44); nose.scale.set(1, 0.8, 0.8); headG.add(nose);
  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.36), white); blaze.position.set(0, 0.0, 0.25); blaze.rotation.x = 0.55; headG.add(blaze);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 5), coat); ear.position.set(s * 0.08, 0.19, -0.06); ear.rotation.z = -s * 0.15; headG.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 4), std('#0c0a08', { roughness: 0.2, flatShading: false })); eye.position.set(s * 0.12, 0.03, 0.08); headG.add(eye);
  }
  const forelock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.05), dark); forelock.position.set(0, 0.12, 0.13); headG.add(forelock);
  // Zaumzeug
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 4, 12), leather); bridle.position.set(0, -0.1, 0.3); bridle.rotation.x = 0.55 + Math.PI / 2; headG.add(bridle);
  // Schweif
  const tailG = new THREE.Bone(); tailG.position.set(0, 0.22, -1.02); body.add(tailG);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 6), dark); tail.position.set(0, -0.38, -0.08); tail.rotation.x = Math.PI + 0.22; tailG.add(tail);
  // Sattel + Decke
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.72), cloth); blanket.position.set(0, 0.4, -0.02); body.add(blanket);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.74), trim); edge.position.set(0, 0.38, -0.02); body.add(edge);
  const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 3, 8), leather); saddle.rotation.x = Math.PI / 2; saddle.scale.set(1.15, 1, 0.42); saddle.position.set(0, 0.47, -0.02); body.add(saddle);
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6), leather); horn.position.set(0, 0.56, 0.2); body.add(horn);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 8), trim); st.position.set(s * 0.46, -0.05, 0.02); st.rotation.y = Math.PI / 2; body.add(st);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.42, 0.03), leather); strap.position.set(s * 0.45, 0.18, 0.02); body.add(strap); }
  // Beine: Hüfte -> Knie -> Huf
  const legs = [];
  for (const [x, z, front] of [[-0.22, 0.62, 1], [0.22, 0.62, 1], [-0.22, -0.62, 0], [0.22, -0.62, 0]]) {
    const hip = new THREE.Bone(); hip.position.set(x, 1.08, z); g.add(hip);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.55, 6), coat); up.position.y = -0.27; hip.add(up);
    const knee = new THREE.Bone(); knee.position.y = -0.54; hip.add(knee);
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 6), coat); lo.position.y = -0.22; knee.add(lo);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.1, 6), front ? white : coat); sock.position.y = -0.42; knee.add(sock);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.08, 6), hoof); h.position.y = -0.5; knee.add(h);
    legs.push({ hip, knee, front, ph: 0 });
  }
  legs[0].ph = 0; legs[3].ph = 0; legs[1].ph = Math.PI; legs[2].ph = Math.PI; // Trab: diagonal
  bake(g, body);
  return { group: g, body, neckG, headG, tailG, legs, saddleY: 1.22 + 0.5 };
}

// ---------- Adler ----------
function buildEagle() {
  const brown = std('#4a3220'), dark = std('#2a1c12'), white = std('#f2eee4'), beakM = std('#e7b23a', { roughness: 0.4 }), eyeM = std('#f5c400', { roughness: 0.2 });
  const g = new THREE.Group(); g.name = 'v4-adler'; const core = new THREE.Bone(); g.add(core);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), brown); body.scale.set(0.85, 0.75, 1.9); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), white); head.position.set(0, 0.06, 0.4); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), beakM); beak.rotation.x = Math.PI / 2 + 0.35; beak.position.set(0, 0.02, 0.53); g.add(beak);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), eyeM); e.position.set(s * 0.07, 0.09, 0.47); g.add(e); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 3), white); tail.rotation.x = -Math.PI / 2; tail.scale.set(1.6, 1, 0.25); tail.position.set(0, 0, -0.48); g.add(tail);
  const wings = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Bone(); sh.position.set(s * 0.12, 0.05, 0.05); g.add(sh);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.035, 0.36), brown); inner.position.set(s * 0.28, 0, -0.02); sh.add(inner);
    const el = new THREE.Bone(); el.position.set(s * 0.55, 0, 0); sh.add(el);
    const outer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.3), dark); outer.position.set(s * 0.25, 0, -0.05); outer.rotation.y = s * 0.12; el.add(outer);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.06), dark); f.position.set(s * (0.56 + i * 0.012), 0, 0.04 - i * 0.075); f.rotation.y = -s * (0.15 + i * 0.12); el.add(f); }
    wings.push({ sh, el, s });
  }
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.12, 5), beakM); t.position.set(s * 0.06, -0.14, -0.12); t.rotation.x = 0.9; g.add(t); }
  bake(g, core);
  g.scale.setScalar(1.35);
  return { group: g, wings };
}

/**
 * @param {object} kit Spiel-Kit (createGameKit)
 * @param {{hero:{group:THREE.Object3D, model:THREE.Object3D|null}, prefs?:{pferd:boolean,adler:boolean}, toast?:Function}} o
 */
export function createCompanions(kit, o) {
  const { scene, terrain, controller: ctl, cam, camera, player } = kit; const T = kit.THREE || THREE;
  const shadows = () => !kit.Q.lite;
  const horse = buildHorse(); cast(horse.group, shadows()); scene.add(horse.group);
  const eagle = buildEagle(); cast(eagle.group, shadows()); scene.add(eagle.group);
  const toast = o.toast || ((m) => kit.toast(m, 2200));
  let prefs = { pferd: true, adler: true, ...(o.prefs || {}) };
  // Pferd startet seitlich hinter der Figur
  const fwd = new T.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y));
  horse.group.position.set(player.position.x + fwd.x * 3.5 + fwd.z * 3, 0, player.position.z + fwd.z * 3.5 - fwd.x * 3);
  horse.group.position.y = terrain.getHeightAt(horse.group.position.x, horse.group.position.z); horse.group.rotation.y = player.rotation.y;
  // Kollision des Pferds (Laufstrecke): feste Hindernisse und gesperrte Kreise der Steuerung (jedes Bild frisch gelesen, die Listen werden beim Weltaufbau ersetzt),
  // dazu die Figur (Abstand), und kein Betreten von Wasser. Beritten bekommt die Figur einen größeren Hindernis-Radius (Pferdekörper).
  const HORSE_R = 0.85, RIDE_R = 0.9, GAP = 1.7;
  const isWater = o.isWater || ((x, z) => terrain.getHeightAt(x, z) < -0.15);
  function pushCircle(p, c, extra) {
    const ddx = p.x - c.x, ddz = p.z - c.z, dd = Math.hypot(ddx, ddz), R = c.r + extra;
    if (dd < R) { const k = (R + 0.01) / (dd || 1); p.x = c.x + (dd ? ddx * k : R); p.z = c.z + (dd ? ddz * k : 0); }
  }
  function resolveHorse(hp) {
    for (let i = 0; i < 2; i++) { // zwei Durchläufe: Ausweichen an einem Hindernis darf nicht in das nächste führen
      for (const c of ctl.colliders) pushCircle(hp, c, HORSE_R);
      for (const c of ctl.blocked) pushCircle(hp, c, HORSE_R);
      pushCircle(hp, { x: player.position.x, z: player.position.z, r: GAP }, 0);
    }
  }
  resolveHorse(horse.group.position); horse.group.position.y = terrain.getHeightAt(horse.group.position.x, horse.group.position.z);
  const pushOut0 = ctl.pushOut;
  function ridePush(p, c, notify) {
    const ddx = p.x - c.x, ddz = p.z - c.z, dd = Math.hypot(ddx, ddz), R = c.r + RIDE_R;
    if (dd < R) { const k = (R + 0.01) / (dd || 1); p.x = c.x + ddx * k; p.z = c.z + ddz * k; if (notify && ctl.onBlocked) ctl.onBlocked(c); }
  }
  let summoned = false; // Leichtmodus: Pferd wurde gerufen
  let riding = false, called = false, gait = 0, hSpeed = 0, t = 0, hint = false;
  const base = { walk: ctl.walk, run: ctl.run }; const RIDE = { walk: 7.4, run: 14.5 };
  let camAdd = 0;

  function setSpeeds(on) { ctl.walk = on ? RIDE.walk : base.walk; ctl.run = on ? RIDE.run : base.run; }
  function mount() {
    if (riding || !prefs.pferd) return; riding = true; called = false;
    ctl.stop(); ctl.teleport(horse.group.position.x, horse.group.position.z); ctl.heading = horse.group.rotation.y; player.rotation.y = ctl.heading;
    player.add(horse.group); horse.group.position.set(0, 0, 0); horse.group.rotation.set(0, 0, 0);
    ctl.pushOut = ridePush; setSpeeds(true); cam.height += 0.9; camAdd = 1.6; cam.distance += camAdd; document.body.classList.add('v4-riding'); syncBtns();
    toast('Aufgestiegen · R zum Absteigen');
  }
  function dismount(silent) {
    if (!riding) return; riding = false;
    const hx = player.position.x, hz = player.position.z, hy = player.rotation.y;
    scene.add(horse.group); horse.group.position.set(hx, terrain.getHeightAt(hx, hz), hz); horse.group.rotation.set(0, hy, 0);
    // Figur steigt links ab
    const sx = Math.cos(hy), sz = -Math.sin(hy); ctl.stop(); ctl.teleport(hx + sx * 1.2, hz + sz * 1.2);
    ctl.pushOut = pushOut0; setSpeeds(false); cam.height -= 0.9; cam.distance = Math.max(2.5, cam.distance - camAdd); camAdd = 0;
    const hg = o.hero.group; hg.position.set(0, 0, 0); document.body.classList.remove('v4-riding'); syncBtns();
    if (!silent) toast('Abgestiegen');
  }
  function toggleRide() {
    if (riding) { dismount(); return; }
    if (kit.v5RossRiding) return; // V5: auf dem weißen Ross; erst dort mit E absteigen
    if (!prefs.pferd) { toast('Pferd ist in der Figurwahl (C) ausgeschaltet'); return; }
    const d = Math.hypot(horse.group.position.x - player.position.x, horse.group.position.z - player.position.z);
    if (d < 4.5 && (!kit.Q.lite || summoned)) mount(); else { called = true; if (!summoned) { summoned = true; const a = player.rotation.y + Math.PI; horse.group.position.set(player.position.x + Math.sin(a) * 9, 0, player.position.z + Math.cos(a) * 9); resolveHorse(horse.group.position); horse.group.position.y = terrain.getHeightAt(horse.group.position.x, horse.group.position.z); } toast('Dein Pferd kommt …'); }
  }

  // Adlerblick
  let scout = 0, scoutT = 0; const SCOUT = 3.6;
  function startScout() {
    if (!prefs.adler) { toast('Adler ist in der Figurwahl (C) ausgeschaltet'); return; }
    if (scoutT > 0) return; scoutT = SCOUT; document.body.classList.add('v4-scout'); syncBtns();
  }

  // Bedienung: Tasten + Knöpfe in der Aktionsleiste
  const blockedTarget = (e) => /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '');
  addEventListener('keydown', (e) => {
    if (e.repeat || blockedTarget(e) || !kit.input.enabled || kit.map.isOpen) return;
    if (e.code === 'KeyR') toggleRide(); else if (e.code === 'KeyT') startScout();
  });
  const acts = document.querySelector('.uvt-acts'); let btnRide = null, btnScout = null;
  if (acts) {
    const row = document.createElement('div'); row.className = 'uvt-row v4-acts';
    row.innerHTML = '<button type="button" class="uvt-glass v4-btn" data-v4="figur" aria-label="Figur wechseln (C)">Figur</button>'
      + '<button type="button" class="uvt-glass v4-btn" data-v4="reiten" aria-label="Pferd (R)">Reiten</button>'
      + '<button type="button" class="uvt-glass v4-btn" data-v4="adler" aria-label="Adlerblick (T)">Adler</button>';
    acts.insertBefore(row, acts.firstChild);
    btnRide = row.querySelector('[data-v4="reiten"]'); btnScout = row.querySelector('[data-v4="adler"]');
    row.addEventListener('click', (e) => { const b = e.target.closest('[data-v4]'); if (!b || !kit.input.enabled) return;
      if (b.dataset.v4 === 'reiten') toggleRide(); else if (b.dataset.v4 === 'adler') startScout(); else if (o.openMenu) o.openMenu(); });
  }
  const keys = document.querySelector('.uvt-keys'); if (keys && !/R Pferd/.test(keys.textContent)) keys.textContent += ' · R Pferd · T Adlerblick · C Figur';
  function syncBtns() {
    if (btnRide) { btnRide.classList.toggle('on', riding); btnRide.textContent = riding ? 'Absteigen' : 'Reiten'; btnRide.hidden = !prefs.pferd; }
    if (btnScout) { btnScout.classList.toggle('on', scoutT > 0); btnScout.hidden = !prefs.adler; }
  }
  syncBtns();

  // Sitzhaltung auf dem Pferd: Oberschenkel nach vorn und leicht gespreizt, Unterschenkel hängen (Drehung im Raum der Figur)
  const qA = new T.Quaternion(), qP = new T.Quaternion(), qPi = new T.Quaternion(), axis = new T.Vector3(), qH = new T.Quaternion();
  function rotWorld(bone, ax, ang) {
    if (!bone || !bone.parent) return;
    axis.copy(ax).applyQuaternion(qH).normalize(); qA.setFromAxisAngle(axis, ang);
    bone.parent.getWorldQuaternion(qP); qPi.copy(qP).invert();
    bone.quaternion.premultiply(qP).premultiply(qA).premultiply(qPi); bone.updateMatrixWorld(true);
  }
  const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1);
  const SEAT = { thigh: -1.3, spread: 0.38, calf: 1.45, y: 0.82, z: -0.16 };
  function seat() {
    const m = o.hero.model; if (!m) return;
    player.getWorldQuaternion(qH); m.updateMatrixWorld(true);
    const b = (n) => m.getObjectByName(n);
    for (const [side, s] of [['l', 1], ['r', -1]]) {
      rotWorld(b('thigh_' + side), X, SEAT.thigh); rotWorld(b('thigh_' + side), Z, s * SEAT.spread);
      rotWorld(b('calf_' + side), X, SEAT.calf);
    }
    o.hero.group.position.set(0, horse.saddleY - SEAT.y, SEAT.z);
  }

  function animateHorse(dt, spd) {
    hSpeed += (spd - hSpeed) * (1 - Math.exp(-8 * dt));
    const k = Math.min(1, hSpeed / 6); gait += dt * (2.2 + hSpeed * 0.9);
    for (const L of horse.legs) {
      const p = gait + L.ph; const sw = Math.sin(p) * (0.15 + 0.55 * k);
      L.hip.rotation.x = sw; L.knee.rotation.x = (L.front ? 1 : -1) * Math.max(0, -Math.cos(p)) * (0.1 + 0.9 * k);
    }
    horse.body.position.y = 1.22 + Math.abs(Math.sin(gait)) * 0.06 * k;
    horse.neckG.rotation.x = Math.sin(gait * 2) * 0.05 * k + Math.sin(t * 0.7) * 0.04 * (1 - k) + (1 - k) * 0.08;
    horse.tailG.rotation.z = Math.sin(t * 1.6) * 0.25 * (1 - k * 0.6); horse.tailG.rotation.x = -0.25 * k;
  }

  const tmp = new T.Vector3(), look0 = new T.Vector3(), dir = new T.Vector3(), eaglePos = new T.Vector3(), prevE = new T.Vector3();
  let ea = Math.random() * 6.28, flap = 0, flapT = 2, eInit = false;
  function update(dt, speed) {
    t += dt;
    // Leichtmodus (Handy): Pferd erst nach „R“ sichtbar, Adler nur beim Adlerblick (spart Zeichenaufrufe, Budget der Antike)
    const lite = kit.Q.lite;
    horse.group.visible = (prefs.pferd && (!lite || summoned)) || riding; eagle.group.visible = prefs.adler && (!lite || scoutT > 0);
    // Pferd
    if (riding) { animateHorse(dt, speed); seat(); }
    else if (prefs.pferd) {
      const hp = horse.group.position, dx = player.position.x - hp.x, dz = player.position.z - hp.z, d = Math.hypot(dx, dz);
      let v = 0;
      if (called) { v = d > 2.2 ? Math.min(11, 3 + d) : 0; if (d <= 2.4) mount(); }
      else if (d > 10) v = Math.min(9, (d - 6) * 1.2); else if (d > 7) v = 2.2;
      if (d > 120) { hp.x = player.position.x - dx / d * 8; hp.z = player.position.z - dz / d * 8; }
      if (!riding && v > 0 && d > 0.01) {
        const nx = hp.x + (dx / d) * v * dt, nz = hp.z + (dz / d) * v * dt;
        if (!isWater(nx, nz)) { hp.x = nx; hp.z = nz; } else v = 0; // nicht ins Wasser
        const want = Math.atan2(dx, dz); let a = want - horse.group.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); horse.group.rotation.y += a * (1 - Math.exp(-5 * dt));
      }
      if (!riding) { resolveHorse(hp); } // Kollision: Hindernisse, gesperrte Gebiete und die Figur selbst
      if (!riding) { hp.y = terrain.getHeightAt(hp.x, hp.z); animateHorse(dt, v);
        if (!hint && d < 4 && kit.input.enabled && horse.group.visible) { hint = true; toast('R: aufs Pferd steigen', 2600); } }
    }
    // Adler: Kreis über der Figur, Gleiten mit gelegentlichem Flügelschlag, Neigung in die Kurve
    if (prefs.adler) {
      ea += dt * 0.42; const r = 9 + Math.sin(t * 0.3) * 2;
      const gy = terrain.getHeightAt(player.position.x, player.position.z);
      eaglePos.set(player.position.x + Math.cos(ea) * r, gy + 12 + Math.sin(t * 0.5) * 1.5, player.position.z + Math.sin(ea) * r);
      if (!eInit) { eagle.group.position.copy(eaglePos); prevE.copy(eaglePos); eInit = true; }
      prevE.copy(eagle.group.position); eagle.group.position.lerp(eaglePos, 1 - Math.exp(-2.5 * dt));
      dir.subVectors(eagle.group.position, prevE);
      if (dir.lengthSq() > 1e-6) { eagle.group.rotation.order = 'YXZ'; eagle.group.rotation.y = Math.atan2(dir.x, dir.z); eagle.group.rotation.x = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) * 0.6; }
      eagle.group.rotation.z = 0.38;
      flapT -= dt; if (flapT < 0) { flap = 1.4; flapT = 3 + Math.random() * 3; }
      flap = Math.max(0, flap - dt);
      const f = flap > 0 ? Math.sin((1.4 - flap) * 9) * 0.55 : Math.sin(t * 1.3) * 0.04;
      for (const w of eagle.wings) { w.sh.rotation.z = w.s * (f + 0.08); w.el.rotation.z = w.s * (f * 0.6 - 0.05); }
    }
    // Adlerblick: Kamera weich hoch über die Figur, nach SCOUT Sekunden zurück
    if (scoutT > 0) {
      scoutT = Math.max(0, scoutT - dt); const el = SCOUT - scoutT;
      scout = smooth(Math.min(1, el / 0.7, scoutT / 0.7));
      camera.getWorldDirection(dir); look0.copy(camera.position).addScaledVector(dir, 10);
      tmp.set(player.position.x + 0.01, player.position.y + 58, player.position.z + 6);
      camera.position.lerp(tmp, scout); look0.lerp(player.position, scout); camera.lookAt(look0);
      if (scoutT === 0) { document.body.classList.remove('v4-scout'); syncBtns(); }
    }
  }
  kit.onUpdate(update, 'alle'); // V5: Pferd und Adler in beiden Welten
  return {
    get riding() { return riding; }, get scouting() { return scoutT > 0; }, horse, eagle,
    toggleRide, mount, dismount, startScout, SEAT,
    setPrefs(p) { prefs = { ...prefs, ...p }; if (!prefs.pferd && riding) dismount(true); syncBtns(); },
  };
}
