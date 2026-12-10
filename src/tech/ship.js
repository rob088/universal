// Raumschiff auf der Erde: einsteigen, frei über die Karte fliegen, landen, per „Nach Antike fliegen“ reisen.
// Kein Start ins All, keine Raumstation. Die Reise ruft den globalen Einsprung window.travelToAntike() auf (liefert die Antike-Welt).
// Solange er fehlt: Hinweis „Antike kommt bald“ und Landung auf der Erde (sicherer Platzhalter).
import * as THREE from 'three';
import { TOUCH } from './perf.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SC = 1.3, OFF = 1.45 * SC;   // Rumpfmitte über dem Boden, wenn geparkt (Landebeine)
const MIN_ALT = 4, MAX_ALT = 90, TAKEOFF_ALT = 10;
const SPEED = 30, BOOST = 54, VERT = 16;

const CSS = `
.ug-ship{position:fixed;right:calc(env(safe-area-inset-right,0px) + 12px);bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:21;display:none;flex-direction:column;align-items:flex-end;gap:8px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eef0f4}
body.ug-flying .ug-ship{display:flex}
body.ug-flying .uvt-bow,body.ug-flying .uvt-int{display:none!important}
body.ug-flying.ug-warping .ug-ship,body.ug-flying.ug-warping .uvt-acts{visibility:hidden}
.ug-ship button{pointer-events:auto;touch-action:manipulation;cursor:pointer;font:inherit;color:inherit}
.ug-ship .alt{font-size:12px;padding:3px 9px;border-radius:9px;background:rgba(14,16,22,.72);border:1px solid rgba(255,255,255,.16)}
.ug-ship .go{min-width:190px;height:52px;padding:0 16px;border-radius:26px;border:1px solid #f3d98b;background:linear-gradient(90deg,#c9a24e,#f3d98b,#c9a24e);color:#1a1408;font-weight:800;font-size:15px;letter-spacing:.02em;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.ug-ship .row{display:flex;gap:8px}
.ug-ship .sm{height:46px;min-width:46px;padding:0 14px;border-radius:23px;background:rgba(14,16,22,.78);border:1px solid rgba(255,255,255,.25);font-weight:700;font-size:13px}
.ug-ship .sm:active{background:rgba(232,194,90,.9);color:#141414}
.uvt-desk .ug-ship .ud{display:none}
@media (max-height:500px){.ug-ship{bottom:calc(env(safe-area-inset-bottom,0px) + 70px)}.ug-ship .go{height:44px}}
.ug-warp{position:fixed;inset:0;z-index:62;pointer-events:auto;overflow:hidden;opacity:0;background:radial-gradient(ellipse at 50% 55%,#16244a 0,#070a16 72%)}
.ug-warp .ray{position:absolute;left:50%;top:50%;width:300vmax;height:300vmax;margin:-150vmax 0 0 -150vmax;will-change:transform;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.5) 0 .5deg,transparent .5deg 7deg);
 -webkit-mask-image:radial-gradient(circle,transparent 3%,#000 14%,transparent 62%);mask-image:radial-gradient(circle,transparent 3%,#000 14%,transparent 62%)}
.ug-warp .lb{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 14vh);text-align:center;font:600 15px system-ui;letter-spacing:.22em;text-transform:uppercase;color:#f3d98b;text-shadow:0 2px 8px #000}
`;

/** Eigenes Raumschiff aus einfachen Formen (keine Fremdmodelle). Rumpf zeigt nach +Z. */
function buildShipModel(lite) {
  const g = new THREE.Group();
  const hullM = new THREE.MeshStandardMaterial({ color: '#e4e8ee', metalness: 0.45, roughness: 0.4 });
  const trimM = new THREE.MeshStandardMaterial({ color: '#e0c477', metalness: 0.35, roughness: 0.45 });
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 3.4, 4, lite ? 8 : 14).rotateX(Math.PI / 2).scale(1, 0.82, 1), hullM);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, lite ? 8 : 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1.5), new THREE.MeshStandardMaterial({ color: '#8fd0ff', metalness: 0.2, roughness: 0.1, emissive: '#1d4670' }));
  dome.position.set(0, 0.6, 1.0);
  const wingGeo = new THREE.BoxGeometry(2.9, 0.13, 1.9);
  const wl = new THREE.Mesh(wingGeo, trimM), wr = new THREE.Mesh(wingGeo, trimM);
  wl.position.set(2.0, -0.12, -0.9); wl.rotation.y = -0.2; wr.position.set(-2.0, -0.12, -0.9); wr.rotation.y = 0.2;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 1.2), trimM); fin.position.set(0, 0.95, -1.9); fin.rotation.x = 0.25;
  const glowM = new THREE.MeshBasicMaterial({ color: '#ffb35a', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 10).rotateX(-Math.PI / 2).translate(0, 0, -3.5), glowM); glow.name = 'glow';
  const legM = new THREE.MeshLambertMaterial({ color: '#6b727c' }); g.add(hull, dome, wl, wr, fin, glow);
  for (const [x, z] of [[0.9, 0.9], [-0.9, 0.9], [0, -1.3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 5), legM); l.position.set(x, -0.95, z); g.add(l); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 8), legM); f.position.set(x, -1.42, z); g.add(f); }
  g.traverse((m) => { if (m.isMesh && m.name !== 'glow') m.castShadow = true; });
  g.scale.setScalar(SC); return g;
}

/**
 * @param {ReturnType<import('./index.js').createGameKit>} kit
 * @param {{x:number, z:number, yaw?:number, isUnlocked:()=>boolean, lockedHint?:string, onBoard?:()=>void, getFlyAnimation?:()=>(((done:()=>void)=>void)|null)}} o
 */
export function createShip(kit, o) {
  const { terrain, cam, camera, player, controller: ctl, input, hud, interact, map } = kit; const H = terrain.getHeightAt;
  if (!document.getElementById('ug-ship-css')) { const st = document.createElement('style'); st.id = 'ug-ship-css'; st.textContent = CSS; document.head.appendChild(st); }
  const model = buildShipModel(kit.Q.lite); kit.scene.add(model);
  const p = new THREE.Vector3(o.x, H(o.x, o.z) + OFF, o.z), vel = new THREE.Vector3();
  let t0 = 0, heading = o.yaw ?? 0.6, bank = 0, pitchV = 0, state = 'parked', upHeld = false, downHeld = false, boarded0 = false;
  const place = () => { model.position.copy(p); model.rotation.set(pitchV, heading, bank, 'YXZ'); };
  place();
  const collider = { x: p.x, z: p.z, r: 3.8 }; ctl.colliders.push(collider);
  const tmpF = new THREE.Vector3(), tmpR = new THREE.Vector3();

  // ---------- Karte und Interaktion ----------
  const marker = map.addMarker({ id: 'raumschiff', type: 'station', label: 'Raumschiff', x: p.x, z: p.z, locked: !o.isUnlocked() });
  const reg = interact.register({ id: 'raumschiff', type: 'station', x: p.x, z: p.z, radius: 7, pickHeight: 1.5, enabled: () => state === 'parked',
    label: () => (o.isUnlocked() ? 'Ins Raumschiff einsteigen' : 'Raumschiff (gesperrt)'),
    onInteract: () => { if (!o.isUnlocked()) { hud.toast(o.lockedHint || 'Das Raumschiff ist noch gesperrt.', 3000); return; } board(); } });
  const parkAt = (x, z) => { p.set(x, H(x, z) + OFF, z); collider.x = x; collider.z = z; collider.r = 3.8; reg.item.x = x; reg.item.z = z; marker.x = x; marker.z = z; if (map.isOpen) map.layout(); };

  // ---------- Bedienfeld ----------
  const panel = document.createElement('div'); panel.className = 'ug-ship'; panel.setAttribute('aria-label', 'Raumschiff-Steuerung');
  panel.innerHTML = `<div class="alt" data-alt>Höhe 0 m</div>
    <button type="button" class="go" data-act="antike">Nach Antike fliegen</button>
    <div class="row"><button type="button" class="sm ud" data-hold="down" aria-label="Runter">Runter ▼</button><button type="button" class="sm ud" data-hold="up" aria-label="Hoch">Hoch ▲</button></div>
    <button type="button" class="sm" data-act="land">Landen (E)</button>`;
  document.body.appendChild(panel);
  const altEl = panel.querySelector('[data-alt]');
  panel.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'land') land(); else flyToAntike(); });
  for (const b of panel.querySelectorAll('[data-hold]')) {
    const up = b.dataset.hold === 'up'; const set = (v) => { if (up) upHeld = v; else downHeld = v; };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); set(true); try { b.setPointerCapture(e.pointerId); } catch (_) { /* egal */ } });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(false));
  }
  const keysEl = hud.keys, keysOld = keysEl ? keysEl.textContent : '';
  addEventListener('keydown', (e) => {
    if (e.repeat || state !== 'flying' || !input.enabled || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
    if (e.code === 'KeyN') { e.preventDefault(); flyToAntike(); }
  });
  input.on('interact', () => { if (state === 'flying' && input.enabled) land(); });

  // ---------- Ein- und Aussteigen ----------
  const vehicle = { update, get camTarget() { return p; } };
  const camSave = { distance: cam.distance, height: cam.height, maxDist: cam.maxDist };
  function enterFlightMode() {
    document.body.classList.add('ug-flying'); kit.setVehicle(vehicle);
    camSave.distance = cam.distance; camSave.height = cam.height; camSave.maxDist = cam.maxDist;
    cam.maxDist = 30; cam.distance = 15; cam.height = 2.6;
    if (keysEl) keysEl.textContent = 'WASD fliegen · Maus ziehen = Kamera (Blick nach oben = steigen) · Leertaste hoch · C runter · Shift schneller · E landen · N nach Antike';
  }
  function leaveFlightMode() {
    document.body.classList.remove('ug-flying', 'ug-warping'); kit.setVehicle(null);
    cam.distance = camSave.distance; cam.height = camSave.height; cam.maxDist = camSave.maxDist || 11; cam.curDist = cam.distance;
    if (keysEl) keysEl.textContent = keysOld;
  }
  function board() {
    if (state !== 'parked') return;
    state = 'takeoff'; t0 = performance.now(); vel.set(0, 0, 0); collider.r = 0; ctl.stop(); if (kit.bowMode) kit.setBowMode(false);
    player.visible = false; enterFlightMode();
    if (!boarded0) { boarded0 = true; hud.toast(TOUCH ? 'Joystick = fliegen · Hoch/Runter · Landen' : 'WASD fliegen · Leertaste hoch · C runter · E landen', 5000); }
    o.onBoard && o.onBoard(); kit.events.emit('shipBoard');
  }
  // freien Landeplatz suchen (Spirale um den Wunschort): keine Bäume, Felsen, Gebäude, gesperrten Gebiete
  function free(x, z) {
    const lim = terrain.half - ctl.margin - 6; if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
    for (const t of terrain.trees.list) if (t.alive && Math.hypot(x - t.x, z - t.z) < 3.4) return false;
    for (const r of terrain.trees.rocks) if (Math.hypot(x - r.x, z - r.z) < 2.6 + r.s) return false;
    for (const c of ctl.colliders) if (c !== collider && Math.hypot(x - c.x, z - c.z) < c.r + 5.2) return false;
    for (const b of ctl.blocked) if (Math.hypot(x - b.x, z - b.z) < b.r + 4) return false;
    return true;
  }
  let landTo = null;
  function land() {
    if (state !== 'flying') return;
    let best = { x: p.x, z: p.z };
    if (!free(p.x, p.z)) { outer: for (let r = 2; r < 60; r += 2) for (let i = 0; i < Math.round(r * 1.6); i++) { const a = (i / Math.round(r * 1.6)) * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (free(x, z)) { best = { x, z }; break outer; } } }
    landTo = best; state = 'landing'; kit.events.emit('shipLanding');
  }
  function finishLanding() {
    parkAt(landTo.x, landTo.z); vel.set(0, 0, 0); bank = 0; pitchV = 0; state = 'parked';
    // Spieler steigt seitlich neben dem Schiff aus
    const sx = landTo.x + -Math.cos(heading) * 5.2, sz = landTo.z + Math.sin(heading) * 5.2;
    ctl.teleport(sx, sz); ctl.heading = player.rotation.y = heading + 2.4; player.visible = true; leaveFlightMode(); cam.first = true; cam.yaw = heading + Math.PI;
    kit.events.emit('shipLanded');
  }

  // ---------- Flug ----------
  function ctrl(dt, mv, sprint) {
    const f = cam.forward(tmpF), r = cam.right(tmpR), spd = sprint ? BOOST : SPEED;
    const tx = (f.x * mv.y + r.x * mv.x) * spd, tz = (f.z * mv.y + r.z * mv.x) * spd;
    let vy = 0; const k = input.keys;
    if (input.enabled) {
      if (upHeld || k.has('Space') || k.has('PageUp')) vy += VERT;
      if (downHeld || k.has('KeyC') || k.has('ControlLeft') || k.has('PageDown')) vy -= VERT;
      // Maus/Blick: Kamera nach oben geneigt (Blick steigt) = steigen, nach unten = sinken, nur beim Vorwärtsfliegen
      const mag = Math.min(1, Math.hypot(mv.x, mv.y)), dz = 0.3 - cam.pitch;
      if (mag > 0.1 && Math.abs(dz) > 0.07) vy += clamp(dz * 45, -VERT, VERT) * mag;
    }
    const kk = damp(2.2, dt); vel.x += (tx - vel.x) * kk; vel.z += (tz - vel.z) * kk; vel.y += (clamp(vy, -VERT * 1.2, VERT * 1.2) - vel.y) * damp(3, dt);
    p.addScaledVector(vel, dt);
    const lim = terrain.half - ctl.margin; p.x = clamp(p.x, -lim, lim); p.z = clamp(p.z, -lim, lim);
    for (const b of ctl.blocked) { const dx = p.x - b.x, dz2 = p.z - b.z, d = Math.hypot(dx, dz2); if (d < b.r) { const q = (b.r + 0.01) / (d || 1); p.x = b.x + dx * q; p.z = b.z + dz2 * q; } }
    const g = H(p.x, p.z); if (p.y < g + MIN_ALT) { p.y = g + MIN_ALT; if (vel.y < 0) vel.y = 0; } if (p.y > MAX_ALT) { p.y = MAX_ALT; if (vel.y > 0) vel.y = 0; }
  }
  function orient(dt, sp) {
    let d = 0; if (sp > 1.5) { d = wrap(Math.atan2(vel.x, vel.z) - heading); heading += d * damp(3.5, dt); }
    bank += (clamp(-d * 0.9, -0.55, 0.55) * Math.min(1, sp / 12) - bank) * damp(4, dt);
    pitchV += (-clamp(vel.y / 40, -0.45, 0.45) - pitchV) * damp(4, dt);
  }
  let altT = 0;
  function update(dt, mv, sprint) {
    if (state === 'takeoff') {
      const k = clamp((performance.now() - t0) / 1700, 0, 1), e = k * k * (3 - 2 * k), g = H(p.x, p.z);
      p.y = g + OFF + (TAKEOFF_ALT - OFF) * e; vel.set(0, 0, 0); pitchV *= 0.9; bank *= 0.9; if (k >= 1) { state = 'flying'; vel.set(0, 0, 0); }
    } else if (state === 'flying') {
      ctrl(dt, mv, sprint); orient(dt, Math.hypot(vel.x, vel.z));
    } else if (state === 'landing') {
      vel.multiplyScalar(Math.exp(-2.5 * dt)); p.x += (landTo.x - p.x) * damp(2.2, dt); p.z += (landTo.z - p.z) * damp(2.2, dt);
      const gnd = H(p.x, p.z) + OFF, dy = clamp((p.y - gnd) * 1.6, 4, 24); p.y = Math.max(gnd, p.y - dy * dt);
      pitchV *= Math.exp(-3 * dt); bank *= Math.exp(-3 * dt);
      if (p.y - gnd < 0.08 && Math.hypot(landTo.x - p.x, landTo.z - p.z) < 0.5) finishLanding();
    } else if (state === 'warp') { warpStep(); }
    place();
    const glow = model.getObjectByName('glow'); if (glow) { const on = state === 'flying' || state === 'takeoff' || state === 'warp'; glow.visible = on; if (on) { const s = 0.8 + Math.sin(performance.now() / 55) * 0.18 + Math.min(1, Math.hypot(vel.x, vel.z) / 40) * 0.5 + (state === 'warp' ? 1.2 : 0); glow.scale.set(1, 1, s); } }
    altT += dt; if (altT > 0.2) { altT = 0; altEl.textContent = `Höhe ${Math.max(0, Math.round(p.y - H(p.x, p.z) - OFF))} m`; }
    ctl.heading = heading; // Pfeil auf der Minikarte
    if (state !== 'parked') player.position.set(p.x, H(p.x, p.z), p.z);
    return Math.hypot(vel.x, vel.z);
  }

  // ---------- „Nach Antike fliegen“ ----------
  // Flug-Animation: Schiff beschleunigt, steigt, Sternenstrahlen, abblenden. Danach window.travelToAntike() (falls vorhanden).
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  let warp = null;
  function defaultAnimation(done) {
    const ms = warp.ms, el = document.createElement('div'); el.className = 'ug-warp'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="ray"></div><div class="lb">Flug nach Antike …</div>'; document.body.appendChild(el); warp.el = el;
    if (el.animate) {
      el.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1, offset: 0.9 }, { opacity: 1 }], { duration: ms, fill: 'forwards' });
      el.firstChild.animate([{ transform: 'scale(.5) rotate(0deg)' }, { transform: 'scale(2.4) rotate(40deg)' }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
    } else el.style.opacity = '1';
    setTimeout(done, ms);
  }
  function flyToAntike() {
    if (state !== 'flying') return;
    state = 'warp'; document.body.classList.add('ug-warping'); upHeld = downHeld = false;
    const ms = reduced() ? 600 : kit.Q.lite ? 1800 : 2600;
    warp = { t0: performance.now(), ms, p0: p.clone(), h0: heading, fov0: camera.fov, dist0: cam.distance, el: null };
    kit.events.emit('shipWarp');
    ((o.getFlyAnimation && o.getFlyAnimation()) || defaultAnimation)(() => { if (warp) arrive(); });
  }
  function warpStep() {
    const k = clamp((performance.now() - warp.t0) / warp.ms, 0, 1);
    const run = 260 * (0.2 * k + 0.8 * k * k * k);      // zurückgelegte Strecke
    p.set(warp.p0.x + Math.sin(warp.h0) * run, warp.p0.y + 90 * k * k, warp.p0.z + Math.cos(warp.h0) * run); heading = warp.h0;
    vel.set(Math.sin(heading) * 120 * k, 40 * k, Math.cos(heading) * 120 * k); pitchV = -0.55 * k; bank = 0;
    camera.fov = warp.fov0 + 34 * k; camera.updateProjectionMatrix(); cam.distance = warp.dist0 * (1 + 0.7 * k);
  }
  function endWarpVisuals() {
    camera.fov = warp.fov0; camera.updateProjectionMatrix(); cam.distance = warp.dist0; cam.curDist = cam.distance;
    p.copy(warp.p0); vel.set(0, 0, 0); pitchV = 0; bank = 0; heading = warp.h0; cam.first = true; document.body.classList.remove('ug-warping');
    const el = warp.el; if (el) { if (el.animate) { const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }); a.onfinish = () => el.remove(); } else el.remove(); }
  }
  function arrive() {
    const hook = typeof window !== 'undefined' ? window.travelToAntike : undefined;
    if (typeof hook === 'function') {
      state = 'warpwait'; kit.events.emit('shipTravel', 'antike');
      const back = () => { if (state === 'warpwait' && warp) { endWarpVisuals(); state = 'flying'; warp = null; } };
      Promise.resolve().then(() => hook()).then((ok) => { if (ok === false) back(); }).catch((e) => { console.warn('travelToAntike', e); back(); });
      return;
    }
    // Platzhalter: Antike gibt es noch nicht -> Hinweis und Landung auf der Erde
    endWarpVisuals(); hud.toast('Antike kommt bald', 4500); kit.events.emit('antikeSoon'); warp = null; state = 'flying'; land();
  }

  return {
    board, land, flyToAntike, get state() { return state; }, get pos() { return p; }, get heading() { return heading; }, model, panel, parkAt, collider,
    /** Test: Warp/Wartezustand abbrechen, Flug fortsetzen. */
    _reset() { if (warp) { endWarpVisuals(); warp = null; } state = 'flying'; },
    /** Test: sofort fliegen (ohne Startanimation). */
    _fly(y = 14) { if (state === 'parked') board(); state = 'flying'; p.y = H(p.x, p.z) + y; place(); },
  };
}
