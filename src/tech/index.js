// Universal V2 · Technik-Modul. Ein Aufruf baut Renderer, Landschaft, Kamera, Steuerung, Karte, Interaktion und Bogen.
// Shiva hängt Inhalte (Figuren, Händler-Menü, Holz, Jagd) über die zurückgegebenen Objekte und Rückrufe ein.
import * as THREE from 'three';
import { Q, TOUCH, createRenderer } from './perf.js';
import { createTerrain, DEFAULT_ZONES } from './terrain.js';
import { createEnvironment } from './env.js';
import { ThirdPersonCamera } from './camera.js';
import { Input } from './input.js';
import { PlayerController } from './player.js';
import { MapSystem } from './map.js';
import { InteractionSystem } from './interact.js';
import { Bow } from './bow.js';
import { createHud } from './ui.js';
import { initAssets } from './assets.js';
import { createVegetation } from './vegetation.js';

export { THREE, Q, TOUCH, createTerrain, DEFAULT_ZONES, ThirdPersonCamera, Input, PlayerController, MapSystem, InteractionSystem, Bow, createHud };

/** Platzhalter-Figur (Kapsel mit Blickrichtung), bis eine echte Figur geladen ist. */
export function placeholderFigure(color = '#c9a75a') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.0, 4, 10), new THREE.MeshLambertMaterial({ color }));
  body.position.y = 0.85; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.3), new THREE.MeshLambertMaterial({ color: '#222' }));
  nose.position.set(0, 1.4, 0.32); g.add(nose); return g;
}

const MODE_KEY = 'uvt-control-mode';

/**
 * @param {{canvas:HTMLCanvasElement, container?:HTMLElement, player?:THREE.Object3D, zones?:object, seed?:number, start?:{x:number,z:number},
 *          terrain?:(o:{lite:boolean})=>object, env?:object, vegetation?:boolean}} o
 */
export function createGameKit(o) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);
  const perf = createRenderer(o.canvas, { camera });
  const renderer = perf.renderer;
  initAssets(renderer);
  // Eigene Welt (z. B. Antike): fertiges Gelände mit gleicher Schnittstelle wie createTerrain()
  const terrain0 = o.terrain ? o.terrain({ lite: Q.lite }) : createTerrain({ lite: Q.lite, zones: o.zones, seed: o.seed, clearings: o.clearings });
  scene.add(terrain0.group);
  // V5 (Weltwechsel ohne Neuladen): kit.terrain ist ein Stellvertreter, der an das gerade aktive Gelände weiterreicht.
  // Kamera, Steuerung, Karte, Bogen und alle Module, die kit.terrain lesen, folgen so automatisch der aktiven Welt.
  const terrains = [terrain0]; let curT = terrain0; const fnCache = {};
  const terrain = new Proxy({}, {
    get(_, k) { const v = curT[k]; if (typeof v === 'function') return (fnCache[k] ||= (...a) => curT[k](...a)); return v; },
    set(_, k, v) { curT[k] = v; return true; },
    has(_, k) { return k in curT; },
  });
  const env = createEnvironment(scene, { lite: Q.lite, ...(o.env || {}) });
  perf.onLite((on) => { env.setLite(on); for (const t of terrains) t.setDetail(on); if (kit && kit.vegetation) kit.vegetation.setLite(on); });
  // V5: Bild-Rückrufe und Leicht-Umschaltung gehören zu einer Welt ('erde' | 'antike') oder zu allen ('alle').
  // Ohne Angabe gilt 'erde' (alle bisherigen Module); die Antike-Welt meldet sich über ein eigenes Teil-Kit mit 'antike' an. Pausierte Welten holen eine verpasste Leicht-Umschaltung beim Betreten nach.
  let welt = 'erde';
  const liteSubs = [];
  const liteRaw = perf.onLite;
  liteRaw((on) => { for (const s of liteSubs) if (s.scope === 'alle' || s.scope === welt) { s.seen = on; s.f(on); } });
  perf.onLite = (f, scope) => { liteSubs.push({ f, scope: scope || 'erde', seen: Q.lite }); };

  const player = o.player || placeholderFigure();
  const start = o.start || { x: terrain.zones.village.x, z: terrain.zones.village.z + 8 };
  player.position.set(start.x, terrain.getHeightAt(start.x, start.z), start.z); player.rotation.y = Math.PI + (o.yaw ?? 0); scene.add(player);

  const hud = createHud(o.container || document.body, { touch: TOUCH });
  const cam = new ThirdPersonCamera(camera, { getHeightAt: terrain.getHeightAt, yaw: o.yaw ?? 0 });
  const savedMode = (() => { try { return localStorage.getItem(MODE_KEY); } catch (_) { return null; } })();
  const params = new URLSearchParams(location.search);
  // V4: am Handy ist der Joystick (links) die Standardsteuerung, Ziehen rechts dreht die Kamera; „Tippen & Halten“ bleibt in der Karte wählbar
  let mode = params.get('joy') === '1' ? 'joystick' : savedMode === 'joystick' ? 'joystick' : savedMode === 'tap' ? 'tap' : TOUCH ? 'joystick' : 'tap';
  const input = new Input({ canvas: o.canvas, joy: hud.joy, knob: hud.knob, look: (dx, dy) => cam.addLook(dx, dy), zoom: (f) => { cam.distance = Math.max(2.5, Math.min(cam.maxDist, cam.distance * f)); }, mode });
  const ctl = new PlayerController(player, terrain, cam);
  const map = new MapSystem({ terrain, scene, hud, lite: Q.lite });
  const interact = new InteractionSystem({ prompt: hud.prompt, button: hud.btnInteract, touch: TOUCH });
  const bow = new Bow(scene, terrain.getHeightAt);

  // Steuerungsmodus (Handy): Tippen & Halten (Standard) oder Joystick. Im Flug (Raumschiff) ist immer der Joystick aktiv.
  let flightPad = false;
  function applyMode() { const m = flightPad ? 'joystick' : mode; input.setMode(m); hud.joy.hidden = !(TOUCH && m === 'joystick'); }
  function setControlMode(m) {
    mode = m === 'joystick' ? 'joystick' : 'tap'; applyMode();
    for (const b of hud.opts.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    try { localStorage.setItem(MODE_KEY, mode); } catch (_) { /* privat */ }
  }
  hud.opts.addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { setControlMode(b.dataset.mode); hud.toast(mode === 'joystick' ? 'Steuerung: Joystick' : 'Steuerung: Tippen & Halten'); } });
  // Fahrzeug (Raumschiff): übernimmt Bewegung und Kamerabezug von der Spielfigur. v = { update(dt, move, sprint) => speed, camTarget }
  let vehicle = null;
  function setVehicle(v) { vehicle = v || null; interact.suspended = !!vehicle; flightPad = !!vehicle; ctl.stop(); applyMode(); }
  setControlMode(mode);

  // Tipp-Markierung am Boden
  const tapMark = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.55, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
  tapMark.renderOrder = 2; tapMark.userData.weltUebergreifend = true; scene.add(tapMark); let tapT = 0;
  function showTap(x, z) { tapMark.position.set(x, terrain.getHeightAt(x, z) + 0.08, z); tapT = 1; }

  // Bildschirmpunkt -> Boden (Strahl entlang, gegen getHeightAt)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function screenToGround(cx, cy) {
    const r = o.canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const og = ray.ray.origin, d = ray.ray.direction;
    let prev = 0;
    for (let s = 0.5; s < 260; s += s < 30 ? 0.5 : 2) {
      const x = og.x + d.x * s, y = og.y + d.y * s, z = og.z + d.z * s;
      if (y < terrain.getHeightAt(x, z)) { // fein nachsuchen
        let a = prev, b = s; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; const yy = og.y + d.y * m; if (yy < terrain.getHeightAt(og.x + d.x * m, og.z + d.z * m)) b = m; else a = m; }
        return new THREE.Vector3(og.x + d.x * b, 0, og.z + d.z * b).setY(terrain.getHeightAt(og.x + d.x * b, og.z + d.z * b));
      }
      prev = s;
    }
    return null;
  }
  /** Hinlaufen und (optional) interagieren. */
  function walkToItem(item) {
    const p = interact.pos(item); showTap(p.x, p.z);
    ctl.goTo(p.x, p.z, { stop: Math.max(0.8, item.radius * 0.75), onArrive: () => interact.interact(item), onStuck: () => hud.toast('Weg versperrt') });
  }
  input.on('tap', (x, y) => {
    if (map.isOpen || vehicle || kit.suppressTap) return;
    if (bowMode && kit.animals) { const a = kit.animals.pickScreen(x, y, camera); if (a) { shootAt(a); return; } }
    const g = screenToGround(x, y); const it = interact.pick(g, { x, y }, camera);
    if (it) { walkToItem(it); events.emit('tapItem', it); return; }
    if (!g) return; showTap(g.x, g.z);
    ctl.goTo(g.x, g.z, { onStuck: () => hud.toast('Weg versperrt') }); events.emit('tapGround', g);
  });
  let holdPt = null;
  input.on('holdStart', (x, y) => { holdPt = { x, y }; });
  input.on('holdMove', (x, y) => { if (holdPt) { holdPt.x = x; holdPt.y = y; } });
  input.on('holdEnd', () => { holdPt = null; ctl.stop(); });
  input.on('manual', () => ctl.stop());

  // Aktionen
  const events = { h: {}, on(n, f) { (this.h[n] ||= []).push(f); }, emit(n, ...a) { for (const f of this.h[n] || []) f(...a); } };
  const doInteract = () => { if (map.isOpen) return; if (!interact.interact()) events.emit('interactNone'); };
  // Bogen-Modus: Knopf/F wählt den Bogen (leuchtet), Tippen/Klicken auf ein Tier schießt mit Zielhilfe
  let bowMode = false;
  function setBowMode(on, silent) {
    bowMode = !!on; hud.btnBow.classList.toggle('active', bowMode); hud.btnBow.setAttribute('aria-pressed', String(bowMode));
    document.body.classList.toggle('uvt-bow-on', bowMode); events.emit('bowMode', bowMode);
    if (!silent) hud.toast(bowMode ? 'Bogen bereit – tippe ein Tier an' : 'Bogen weggesteckt', 1600);
  }
  function shootAt(a, silent) {
    const from = player.position.clone(); from.y += 1.45;
    const d = a.g.position.distanceTo(player.position);
    if (d > 75) { if (!silent) hud.toast('Zu weit weg – geh näher heran'); return false; }
    ctl.stop(); const dx = a.g.position.x - player.position.x, dz = a.g.position.z - player.position.z;
    player.rotation.y = ctl.heading = Math.atan2(dx, dz);
    const ok = bow.fireAt(from, { object: a.g, offsetY: a.K.y * a.K.scale }, () => kit.animals.kill(a));
    if (ok) events.emit('bow', from, null, a); return ok;
  }
  const doBow = () => {
    if (map.isOpen) return;
    // Ziel = Bildmitte; Pfeil startet an der Figur
    const a = cam.aimRay(); let aim = null;
    for (let s = 2; s < 120; s += 1) { const x = a.origin.x + a.dir.x * s, y = a.origin.y + a.dir.y * s, z = a.origin.z + a.dir.z * s; if (y < terrain.getHeightAt(x, z)) { aim = new THREE.Vector3(x, y, z); break; } }
    if (!aim) aim = a.origin.clone().addScaledVector(a.dir, 120);
    const from = player.position.clone(); from.y += 1.45; const dir = aim.sub(from).normalize();
    player.rotation.y = ctl.heading = Math.atan2(dir.x, dir.z);
    if (bow.fire(from, dir)) events.emit('bow', from, dir);
  };
  const bowKey = () => { if (map.isOpen) return; if (kit.onBowKey) { kit.onBowKey(); return; } if (!bowMode) { setBowMode(true); return; }
    const f = cam.forward(new THREE.Vector3()); const a = kit.animals && kit.animals.nearestAlive(player.position, 60, f);
    if (a) shootAt(a); else doBow(); };
  input.on('interact', doInteract); input.on('bow', bowKey);
  input.on('map', () => map.toggle()); input.on('escape', () => map.close());
  hud.btnInteract.addEventListener('click', doInteract); hud.btnBow.addEventListener('click', () => setBowMode(!bowMode)); hud.btnMap.addEventListener('click', () => map.toggle());
  map.on('open', () => { input.enabled = false; ctl.stop(); document.body.classList.add('uvt-map-open'); });
  map.on('close', () => { input.enabled = true; document.body.classList.remove('uvt-map-open'); });
  map.on('reached', (w) => hud.toast(`Ziel erreicht: ${w.label}`));

  // Spielschleife
  const updaters = []; let last = performance.now(), frame = 0, running = true;
  const FPS_CAP = Q.test ? 0 : Math.max(0, +(new URLSearchParams(location.search).get('fps') || 30) || 0);
  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    // V6: Bildraten-Begrenzung 30 fps (Pitch V6, Leistung); ?fps=60 hebt sie auf, im Test (?test) aus
    if (FPS_CAP && now - last < 1000 / FPS_CAP - 2) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; frame++;
    const mv = input.update();
    if (holdPt && !map.isOpen && !vehicle && !kit.suppressTap) { const g = screenToGround(holdPt.x, holdPt.y); if (g) ctl.goTo(g.x, g.z, { follow: true, stop: 0.6 }); }
    const speed = vehicle ? vehicle.update(dt, mv, input.sprint) : ctl.update(dt, mv, input.sprint);
    cam.update(dt, vehicle ? vehicle.camTarget : player.position);
    env.update(player.position, camera);
    interact.update(player.position);
    bow.update(dt);
    map.update(player.position, ctl.heading, cam.yaw, dt, !Q.lite || frame % 2 === 0);
    if (tapT > 0) { tapT = Math.max(0, tapT - dt * 1.2); tapMark.material.opacity = tapT; const s = 1 + (1 - tapT) * 0.8; tapMark.scale.set(s, 1, s); }
    for (const u of updaters) if (u.s === 'alle' || u.s === welt) u.f(dt, speed);
    renderer.render(scene, camera);
    perf.tick();
  }
  requestAnimationFrame(loop);

  const kit = {
    THREE, Q, scene, camera, renderer, perf, terrain, env, player, controller: ctl, cam, input, map, interact, bow, hud, events, animals: null, vegetation: null,
    setBowMode, get bowMode() { return bowMode; }, shootAt, setVehicle, get vehicle() { return vehicle; },
    addMarker: (m) => map.addMarker(m), unlockMarker: (id) => map.unlockMarker(id), setWaypoint: (id) => map.setWaypoint(id),
    toast: (m, ms) => hud.toast(m, ms), screenToGround, walkToItem, setControlMode, get controlMode() { return mode; },
    /** Funktion pro Bild: f(dt, speed). V5: scope 'erde' | 'antike' | 'alle' (Standard: 'erde'). */
    onUpdate: (f, scope) => updaters.push({ f, s: scope || 'erde' }),
    /** V5: aktive Welt ('erde' | 'antike'); Wechsel nur über src/world/welten-v5.js */
    get welt() { return welt; },
    setWelt(w) {
      welt = w;
      for (const s of liteSubs) if (s.scope === w && s.seen !== Q.lite) { s.seen = Q.lite; s.f(Q.lite); }
    },
    /** V5: aktives Gelände tauschen (gleiche Schnittstelle wie createTerrain). Liefert das bisherige. */
    setTerrain(t) { const prev = curT; if (!terrains.includes(t)) { terrains.push(t); if (t.setDetail) t.setDetail(Q.lite); } curT = t; return prev; },
    get activeTerrain() { return curT; },
    tapMark,
    stats: () => perf.stats(),
    stop() { running = false; },
  };
  if (o.vegetation !== false) kit.vegetation = createVegetation(kit, { lite: Q.lite });
  if (Q.test) window.__uvt = kit; // Testzugriff nur mit ?test
  return kit;
}
