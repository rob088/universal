// Erde · Prototyp – Hauptprogramm: Figurwahl, Steuerung, Missionen, Händler, Stufenwechsel.
// Jede Stufe (Gegenwart → Raumstation → Zukunft 1) ist ein eigenes Modul und wird erst beim Betreten geladen.
import * as THREE from 'three';
import { latLon, northTangent, moveDir, turnAround, placeOnSphere, signedAngle, clamp } from './js/util.js';
import { buildWorld, envFromTheme } from './js/world.js';
import * as S from './js/style.js';

const params = new URLSearchParams(location.search);
const TEST = params.get('test') === '1';
const LITE = params.get('lite') === '1' || (params.get('lite') !== '0' && !!navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
S.Q.lite = LITE;
const $ = (id) => document.getElementById(id);
const TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('touch', TOUCH);

const STAGES = {
  gegenwart: () => import('./js/stages/gegenwart.js'),
  raumstation: () => import('./js/stages/raumstation.js'),
  zukunft1: () => import('./js/stages/zukunft1.js'),
};

// ---------- Daten & Spielstand ----------
async function loadAges() {
  if (window.__AGES) return window.__AGES;
  const r = await fetch('./ages.json', { cache: 'no-cache' }); return r.json();
}
const SAVE_KEY = 'erde-save-v1';
function freshState(A) {
  const o = A.outfits;
  return { v: 1, started: false, hero: 'robinhood', outfit: { style: 'jaeger', color: 'original', umhang: true, kapuze: true, fluegel: false },
    owned: { styles: o.styles.filter((x) => x.owned).map((x) => x.id), colors: o.colors.filter((x) => x.owned).map((x) => x.id), extras: o.extras.filter((x) => x.owned).map((x) => x.id) },
    sparks: 0, points: {}, missions: {}, taken: {}, parts: 0, era: 'gegenwart', outfitChanged: false, finished: false };
}
let A = null, state = null;
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* privat/voll: ignorieren */ } }
function load(A0) {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) return Object.assign(freshState(A0), s); } catch (e) { /* kaputt: neu */ }
  return freshState(A0);
}

// ---------- Renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: !LITE, powerPreference: 'high-performance' });
} catch (e) { $('nogl').style.display = 'flex'; $('loading').style.display = 'none'; throw e; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LITE ? 1 : (TOUCH ? 1.75 : 2)));
renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 66 : 56; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

// ---------- Spiel-Zustand ----------
const P = { pos: new THREE.Vector3(0, 0, 1), face: new THREE.Vector3(0, 1, 0), cam: new THREE.Vector3(0, 1, 0), h: 0, vy: 0, air: false, speed: 0, vel: 0 };
// Figur (GLB-Loader) wird erst nach dem ersten 3D-Bild nachgeladen (schneller Start auf langsamen Verbindungen)
const stub = { group: new THREE.Group(), play() {}, update() {}, async setSpec() {}, model: null, chest: null, cur: null };
let hero = stub, H = null, ENV = null, figsP = Promise.resolve(); scene.add(stub.group);
async function ensureHero() {
  if (!H) { H = await import('./js/hero.js'); H.setEnv(ENV); }
  if (hero === stub) { scene.remove(stub.group); hero = new H.Hero(); scene.add(hero.group); }
  return H;
}
let W = null, mode = 'loading', busy = false, eraDef = null, timeT = 0, shown = null, nearest = null;
const R_ = () => (W ? W.R : 28);
const keys = {}; const joy = { x: 0, y: 0, on: false }; let jumpReq = false, actReq = false, camTurn = 0;

function setMode(m) { mode = m; if (m === 'shop' && innerWidth / innerHeight > 1) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight); else camera.clearViewOffset(); document.body.classList.toggle('play', m === 'play'); $('hud').classList.toggle('on', m === 'play' || m === 'shop'); $('compass').classList.toggle('on', m === 'play'); }

// ---------- Anzeige ----------
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
const CHECK = '<svg viewBox="0 0 12 12"><path d="M2 6.5l2.6 2.6L10 3.5"/></svg>';
function eraState() { const id = eraDef.id; return { m: (state.missions[id] ||= [false, false, false]), taken: (state.taken[id] ||= []) }; }
function eraPoints() { return state.points[eraDef.id] || 0; }
function threshold() { const u = eraDef.unlockRule; return u ? u.count : 0; }
function renderHud() {
  if (!eraDef) return; const { m, taken } = eraState();
  $('hudEra').textContent = `${eraDef.order} · ${eraDef.name}`;
  const isParts = eraDef.unlockRule && eraDef.unlockRule.type === 'parts';
  $('stPoints').textContent = isParts ? `Aufgaben ${m.filter(Boolean).length}/3` : `Punkte ${eraPoints()}/${threshold()}`;
  $('stSparks').textContent = `Funken ${state.sparks}`;
  $('stParts').hidden = !isParts; $('stParts').textContent = `Bauteile ${state.parts}/3`;
  $('bar').firstElementChild.style.width = `${Math.min(100, isParts ? (state.parts / 3) * 100 : (eraPoints() / Math.max(1, threshold())) * 100)}%`;
  $('missions').innerHTML = eraDef.missions.map((d, i) => {
    let extra = '';
    if (d.kind === 'collect' && !m[i]) extra = ` <span class="badge">${Math.min(taken.length, d.need)}/${d.need} ${eraDef.collectibles.name}</span>`;
    return `<li class="${m[i] ? 'done' : ''}"><span class="ck">${CHECK}</span><span><b>${d.title}</b>${extra}<small>${d.text}</small></span></li>`;
  }).join('');
}
$('hudToggle').addEventListener('click', () => { const c = $('hud').classList.toggle('collapsed'); $('hudToggle').setAttribute('aria-expanded', String(!c)); });
if (TOUCH || innerWidth < 700) { $('hud').classList.add('collapsed'); $('hudToggle').setAttribute('aria-expanded', 'false'); }
let collapsedTimer = null; function peekHud() { if (!$('hud').classList.contains('collapsed')) return; }

// ---------- Figur & Outfit ----------
const charDef = () => A.characters.find((c) => c.id === state.hero) || A.characters[0];
function currentSpec() { const o = state.outfit; return H.specFor(o.style, { umhang: o.umhang, kapuze: o.kapuze, fluegel: o.fluegel, farbe: o.color }); }
let specBusy = false, specQueued = false;
async function applySpec() {
  if (specBusy) { specQueued = true; return; } specBusy = true;
  try { await ensureHero(); await hero.setSpec(currentSpec()); } catch (e) { console.warn('Figur laden', e); }
  specBusy = false; if (specQueued) { specQueued = false; applySpec(); }
}
let npcs = [];
async function buildNpcs() {
  if (W.npcs.length) await ensureHero();
  npcs.forEach((n) => scene.remove(n.hero.group)); npcs = [];
  for (const d of W.npcs) {
    const h = new H.Hero(); await h.setSpec(H.specFor(d.style)); scene.add(h.group);
    const pos = latLon(d.lat, d.lon); npcs.push({ hero: h, pos, face: northTangent(pos).clone(), def: d });
    const lab = S.labelSprite(d.label, '#ffe29a', 2.2); lab.position.y = 2.7; h.group.add(lab);
  }
}

// ---------- Stufen ----------
const fade = $('fade');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function enterEra(id, via = 'start') {
  busy = true; fade.classList.remove('out'); await wait(via === 'start' ? 0 : 480);
  setMode('loading');
  if (W) { W.dispose(); W = null; }
  nearest = null; $('prompt').classList.remove('on'); $('hold').classList.remove('on');
  eraDef = A.eras.find((e) => e.id === id); state.era = id;
  document.documentElement.style.setProperty('--lead', eraDef.lead);
  const mod = (await STAGES[id]()).default;
  W = buildWorld({ scene, lite: LITE }, eraDef, mod);
  ENV = LITE ? null : envFromTheme(renderer, mod.theme); if (H) H.setEnv(ENV);
  const { taken, m } = eraState();
  W.items.forEach((it, i) => { if (taken.includes(i)) { it.taken = true; it.obj.visible = false; } });
  W.sites.forEach((s, i) => { if (m[i]) S.tint(s.marker, '#7dffa0'); });
  if (W.timeMachine) { W.timeMachine.setParts(state.parts); if (state.finished) W.timeMachine.assemble(); }
  if (W.setGate) W.setGate(gateOpen());
  // Startpunkt: bei Rückkehr am Tor, sonst am Spawn
  let sp = W.spawn.pos.clone(), sf = W.spawn.fwd.clone();
  if (via === 'back' && W.extra.gate) { const a = W.at(W.extra.gate, northTangent(W.extra.gate), 7, 0); sp = a.pos; sf = a.fwd; turnAround(sp, sf, Math.PI); }
  P.pos.copy(sp); P.face.copy(sf); P.cam.copy(sf); P.h = 0; P.vy = 0; P.air = false; P.speed = 0;
  renderHud(); placeHero(0);
  const figs = Promise.all([applySpec(), buildNpcs()]); figsP = figs;
  if (via !== 'start') await figs;
  fade.classList.add('out'); busy = false;
  if (via === 'start' && !state.started) openSelect(); else { setMode('play'); if (via !== 'start') toast(`${eraDef.name}`, 1800); }
  $('loading').classList.add('gone');
}
function gateOpen() { const u = eraDef.unlockRule; if (!u || u.type !== 'points') return false; return eraPoints() >= u.count; }

// ---------- Figurwahl ----------
function openSelect() {
  setMode('select'); $('select').classList.add('on'); $('hud').classList.remove('on');
  const cards = $('cards'); const playable = A.characters.filter((c) => c.status === 'spielbar');
  cards.innerHTML = playable.map((c) => `<button type="button" class="card ${c.id === state.hero ? 'sel' : ''}" data-id="${c.id}"><h3>${c.displayName}</h3>${c.text}</button>`).join('');
  $('later').innerHTML = '<span>Bald:</span>' + A.characters.filter((c) => c.status !== 'spielbar').map((c) => `<span class="badge">${c.displayName}</span>`).join('');
  cards.querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => {
    state.hero = b.dataset.id; const c = charDef(); state.outfit = { style: c.outfit, color: 'original', umhang: c.outfit !== 'heilerin', kapuze: true, fluegel: false };
    cards.querySelectorAll('.card').forEach((x) => x.classList.toggle('sel', x === b)); applySpec();
  }));
}
$('selGo').addEventListener('click', () => { state.started = true; save(); $('select').classList.remove('on'); setMode('play'); renderHud(); toast('Los geht\'s: Folge dem Kompass.'); });

// ---------- Händler ----------
function openShop() {
  if (mode !== 'play') return; setMode('shop'); $('shop').classList.add('on'); renderShop(); P.speed = 0;
}
function closeShop() { $('shop').classList.remove('on'); setMode('play'); renderHud(); }
$('shopClose').addEventListener('click', closeShop);
function renderShop() {
  $('shopSub').textContent = `Du hast ${state.sparks} Funken. Funken findest du auf der Erde und bekommst du für Aufgaben.`;
  const o = A.outfits, own = state.owned, oc = state.outfit;
  const row = (kind, d, on) => {
    const owned = own[kind].includes(d.id); const can = state.sparks >= d.cost;
    const label = owned ? (kind === 'extras' ? (on ? 'Aus' : 'An') : (on ? 'Angezogen' : 'Anziehen')) : `${d.cost} Funken`;
    return `<div class="row ${on ? 'on' : ''}"><span class="nm">${d.name}</span><button type="button" data-k="${kind}" data-id="${d.id}" ${!owned && !can ? 'disabled' : ''}>${label}</button></div>`;
  };
  $('shopList').innerHTML = '<h4>Outfit</h4>' + o.styles.map((d) => row('styles', d, oc.style === d.id)).join('') +
    '<h4>Farbe</h4>' + o.colors.map((d) => row('colors', d, oc.color === d.id)).join('') +
    '<h4>Extras</h4>' + o.extras.map((d) => row('extras', d, !!oc[d.id])).join('') +
    '<h4>Figur</h4><div class="row"><span class="nm">Andere Figur wählen</span><button type="button" data-k="hero">Wechseln</button></div>';
  $('shopList').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => shopClick(b.dataset.k, b.dataset.id)));
}
function shopClick(kind, id) {
  if (kind === 'hero') { closeShop(); openSelect(); return; }
  const list = A.outfits[kind]; const d = list.find((x) => x.id === id); const own = state.owned[kind];
  if (!own.includes(id)) { if (state.sparks < d.cost) return; state.sparks -= d.cost; own.push(id); }
  const oc = state.outfit;
  if (kind === 'styles') oc.style = id; else if (kind === 'colors') oc.color = id; else oc[id] = !oc[id];
  state.outfitChanged = true; save(); applySpec(); renderShop(); renderHud(); checkMissions();
}

// ---------- Missionen ----------
function completeMission(i) {
  const { m } = eraState(); if (m[i]) return; m[i] = true;
  const d = eraDef.missions[i]; const pts = eraDef.pointsPerMission || 0;
  state.points[eraDef.id] = eraPoints() + pts; state.sparks += 10;
  if (eraDef.id === 'zukunft1') { state.parts = Math.min(3, state.parts + 1); W.timeMachine.setParts(state.parts); }
  S.tint(W.sites[i].marker, '#7dffa0'); hero.play('Cheer');
  toast(eraDef.id === 'zukunft1' ? `Geschafft: ${d.title}. Bauteil ${state.parts}/3` : `Geschafft: ${d.title} · +${pts} Punkte`, 3200);
  if (W.setGate && !W.gate_was && gateOpen()) { W.setGate(true); W.gate_was = true; setTimeout(() => toast('Das Tor ist offen. Du kannst weiterreisen.', 3600), 3300); }
  if (eraDef.id === 'zukunft1' && state.parts === 3) setTimeout(() => toast('Alle Bauteile da. Geh zur Zeitmaschine.', 3600), 3300);
  save(); renderHud();
}
function checkMissions() {
  if (!W || mode === 'loading') return; const { m } = eraState();
  eraDef.missions.forEach((d, i) => { if (!m[i] && d.kind === 'outfit' && state.outfitChanged) completeMission(i); });
}
function updateMissions(dt) {
  const { m } = eraState(); const R = W.R; let holdInfo = null;
  W.sites.forEach((s, i) => {
    if (m[i]) return; const d = s.def; const dist = P.pos.angleTo(s.pos) * R;
    if (d.kind === 'platform') { if (dist < 2.9 && !P.air && P.h > 1.6) completeMission(i); }
    else if (d.kind === 'stay') {
      if (dist < 5.0 && !P.air) { s.hold += dt; holdInfo = { t: d.title, f: s.hold / d.seconds }; if (s.hold >= d.seconds) completeMission(i); } else s.hold = Math.max(0, s.hold - dt * 2);
    }
  });
  const hb = $('hold'); if (holdInfo) { hb.classList.add('on'); $('holdT').textContent = holdInfo.t; hb.querySelector('i').style.width = `${Math.min(100, holdInfo.f * 100)}%`; } else hb.classList.remove('on');
}
function updateItems() {
  const { taken } = eraState(); const R = W.R;
  W.items.forEach((it, i) => {
    if (it.taken) return; if (P.pos.angleTo(it.pos) * R < 2.0 && P.h < 3.2) {
      it.taken = true; it.pop = 0.35; taken.push(i); state.points[eraDef.id] = eraPoints() + (eraDef.collectibles.points || 10); state.sparks += 1;
      hero.play('Interact'); save(); renderHud();
      if (W.setGate && !W.gate_was && gateOpen()) { W.setGate(true); W.gate_was = true; toast('Das Tor ist offen. Du kannst weiterreisen.', 3600); }
      else if (taken.length === 1) toast(`${eraDef.collectibles.name} sammeln: Punkte und Funken für den Händler.`, 2800);
    }
  });
}

// ---------- Interaktion ----------
function nearestInteract() {
  let best = null, bd = 1e9; const R = W.R;
  for (const it of W.interacts) {
    const d = P.pos.angleTo(it.pos) * R; if (d > it.range || d >= bd) continue;
    if (it.kind === 'site') { const k = it.site.def.kind; if (it.site.done || eraState().m[it.site.i] || (k !== 'collect' && k !== 'interact')) continue; }
    best = it; bd = d;
  }
  return best;
}
function promptFor(it) {
  const { m, taken } = eraState();
  if (it.kind === 'site') { const d = it.site.def; if (d.kind === 'collect') return { t: taken.length >= d.need ? `${eraDef.collectibles.name} abgeben` : `${eraDef.collectibles.name} fehlen noch (${taken.length}/${d.need})`, lock: taken.length < d.need }; return { t: d.title }; }
  if (it.kind === 'merchant') return { t: 'Mit dem Händler sprechen' };
  if (it.kind === 'gate') { if (!it.forward) return { t: it.label }; return gateOpen() ? { t: `Zum Ziel reisen: ${it.label}` } : { t: `Tor gesperrt: noch ${Math.max(0, threshold() - eraPoints())} Punkte`, lock: true }; }
  if (it.kind === 'timemachine') return state.parts >= 3 ? { t: state.finished ? 'Zeitmaschine ansehen' : 'Zeitmaschine starten' } : { t: `Bauteile fehlen (${state.parts}/3)`, lock: true };
  return { t: it.label };
}
function doAct() {
  if (busy || mode !== 'play' || !nearest) return; const it = nearest; const pr = promptFor(it);
  if (it.kind === 'merchant') return openShop();
  if (it.kind === 'site') {
    const d = it.site.def, i = it.site.i;
    if (d.kind === 'collect') { if (pr.lock) return toast(pr.t); completeMission(i); }
    else if (d.kind === 'interact') { hero.play('Interact'); completeMission(i); }
    return;
  }
  if (it.kind === 'gate') { if (pr.lock) return toast(pr.t); const t = it.forward ? it.target : it.target; const via = it.forward ? 'start2' : 'back'; return enterEra(t, via).then(() => {}); }
  if (it.kind === 'timemachine') {
    if (pr.lock) return toast(pr.t);
    if (!state.finished) { state.finished = true; W.timeMachine.assemble(); hero.play('Cheer'); save(); setTimeout(showFinale, 2400); } else showFinale();
  }
}
function showFinale() { $('finale').classList.add('on'); setMode('fin'); }
$('finStay').addEventListener('click', () => { $('finale').classList.remove('on'); setMode('play'); });
$('finReset').addEventListener('click', async () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ } state = freshState(A); $('finale').classList.remove('on'); await enterEra('gegenwart', 'start'); });

// ---------- Eingabe ----------
const KEYMAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', (e) => {
  if (e.repeat && (e.code === 'Space' || e.code === 'KeyE')) return;
  if (mode === 'shop' && e.code === 'Escape') return closeShop();
  if (e.code === 'Space') { jumpReq = true; if (mode === 'play') e.preventDefault(); }
  else if (e.code === 'KeyE') actReq = true;
  else if (e.code === 'KeyQ') camTurn = -1; else if (e.code === 'KeyR') camTurn = 1;
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; if (mode === 'play') e.preventDefault(); }
  if (e.key === 'Shift') keys.run = true;
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; if (e.key === 'Shift') keys.run = false; if (e.code === 'KeyQ' || e.code === 'KeyR') camTurn = 0; });
addEventListener('blur', () => { Object.keys(keys).forEach((k) => (keys[k] = false)); joy.on = false; joy.x = joy.y = 0; });
$('bJump').addEventListener('pointerdown', (e) => { e.preventDefault(); jumpReq = true; });
$('bAct').addEventListener('pointerdown', (e) => { e.preventDefault(); actReq = true; });
const joyEl = $('joy'), knob = $('joyKnob'); let joyId = null;
function joyMove(e) { const r = joyEl.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const L = Math.hypot(dx, dy), M = r.width / 2 - 8; if (L > M) { dx *= M / L; dy *= M / L; } knob.style.transform = `translate(${dx}px, ${dy}px)`; joy.x = dx / M; joy.y = -dy / M; joy.on = true; }
joyEl.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyEl.setPointerCapture(joyId); joyMove(e); e.preventDefault(); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId === joyId) { joyId = null; joy.x = joy.y = 0; joy.on = false; knob.style.transform = ''; } };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
// Kamera drehen: Maus ziehen / Touch auf freier Fläche
let drag = null;
$('game').addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, x: e.clientX }; $('game').setPointerCapture(e.pointerId); });
$('game').addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id && W && (mode === 'play')) { turnAround(P.pos, P.cam, -(e.clientX - drag.x) * 0.0065); drag.x = e.clientX; } });
const dragEnd = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
$('game').addEventListener('pointerup', dragEnd); $('game').addEventListener('pointercancel', dragEnd);
$('game').addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Bewegung ----------
const _right = new THREE.Vector3(), _dir = new THREE.Vector3(), _tmp = new THREE.Vector3(), _st = { pos: P.pos };
const WALK = 3.7, RUN = 7.6, G = 24, JUMPV = 9.6;
function pushOut(o, rad, lowOnly) {
  const R = W.R; const d = P.pos.angleTo(o) * R; if (d >= rad) return;
  _tmp.copy(P.pos).addScaledVector(o, -P.pos.dot(o) / (o.dot(o) || 1)); // von o weg (grob)
  _tmp.copy(P.pos).sub(o.clone().multiplyScalar(P.pos.dot(o))); _tmp.addScaledVector(P.pos, -_tmp.dot(P.pos));
  if (_tmp.lengthSq() < 1e-8) return; _tmp.normalize(); moveDir(_st, _tmp, (rad - d) / R, [P.cam, P.face]);
}
function movePlayer(dt) {
  const R = W.R; let ix = 0, iy = 0, run = false;
  if (mode === 'play' && !busy) {
    ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); iy = (keys.f ? 1 : 0) - (keys.b ? 1 : 0); run = !!keys.run;
    if (joy.on) { ix = joy.x; iy = joy.y; run = Math.hypot(ix, iy) > 0.72; }
    const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    if (camTurn) turnAround(P.pos, P.cam, camTurn * 1.9 * dt);
  }
  _right.crossVectors(P.cam, P.pos).normalize(); // vorwärts × oben = rechts
  _dir.set(0, 0, 0).addScaledVector(P.cam, iy).addScaledVector(_right, ix);
  const mag = Math.min(1, _dir.length()); let target = 0;
  if (mag > 0.08) { _dir.normalize(); target = (run ? RUN : WALK) * (run ? 1 : Math.max(0.55, mag)); }
  P.vel += (target - P.vel) * Math.min(1, dt * (target > P.vel ? 9 : 12)); if (P.vel < 0.05) P.vel = 0;
  if (mag > 0.08) {
    const a = signedAngle(P.pos, P.face, _dir); turnAround(P.pos, P.face, clamp(a, -16 * dt, 16 * dt));
  }
  if (P.vel > 0) { const dirMove = mag > 0.08 ? _dir : P.face; _tmp.copy(dirMove); moveDir(_st, _tmp, (P.vel * dt) / (R + P.h * 0.5), [P.cam, P.face]); }
  // Sprung & Boden
  const wantJump = jumpReq && mode === 'play' && !P.air; jumpReq = false;
  if (wantJump) { P.vy = JUMPV; P.air = true; }
  const ground = W.groundAt(P.pos, P.h);
  if (P.air || P.h > ground + 0.001) {
    P.vy -= G * dt; P.h += P.vy * dt; P.air = true;
    if (P.h <= ground && P.vy <= 0) { P.h = ground; P.vy = 0; P.air = false; }
  } else { P.h = ground; }
  // Hindernisse
  for (const o of W.obstacles) if (P.h < 2.6) pushOut(o.pos, o.r + 0.5);
  for (const t of W.tiers) if (P.h < t.h - 0.55) pushOut(t.pos, t.r * R + 0.45);
  P.speed = P.vel;
}
function placeHero(dt) {
  placeOnSphere(hero.group, P.pos, P.face, W.R, P.h);
  hero.update(dt, P.speed, P.air, P.vy);
  // Sonnenlicht folgt der Figur (Schatten bleiben scharf)
  const up = P.pos; const sunDir = _tmp.set(0.55, 0.65, 0.45).normalize();
  W.sun.position.copy(up).multiplyScalar(W.R + 4).addScaledVector(sunDir, 55); W.sun.target.position.copy(up).multiplyScalar(W.R);
  W.fill.position.copy(up).multiplyScalar(W.R).addScaledVector(sunDir, -40); W.fill.target.position.copy(up).multiplyScalar(W.R);
  W.sun.updateMatrixWorld(); W.sun.target.updateMatrixWorld();
}
const _cp = new THREE.Vector3(), _ct = new THREE.Vector3(), _fw = new THREE.Vector3(); let camInit = false; const camUp = new THREE.Vector3(0, 1, 0);
function updateCamera(dt) {
  const R = W.R; const portrait = innerWidth / innerHeight < 0.8; let dist = portrait ? 11 : 9, ht = portrait ? 5.8 : 5.0, look = 1.2;
  const base = _ct.copy(P.pos).multiplyScalar(R + P.h);
  if (mode === 'select' || mode === 'loading' || mode === 'shop') { // Vorstellung: Kamera umkreist die Figur
    const a = mode === 'shop' ? 1.45 + Math.sin(timeT * 0.35) * 0.3 : timeT * 0.45; _fw.copy(P.face); turnAround(P.pos, _fw, a); _right.crossVectors(_fw, P.pos);
    _cp.copy(base).addScaledVector(_fw, innerWidth / innerHeight < 0.8 ? 8.5 : 6.6).addScaledVector(P.pos, 2.0).addScaledVector(_right, 0.8); look = innerWidth / innerHeight < 0.8 ? 0.2 : 0.55; dist = 0;
  } else { _cp.copy(base).addScaledVector(P.cam, -dist).addScaledVector(P.pos, ht + P.h * 0.15); }
  const k = camInit ? 1 - Math.exp(-(mode === 'play' ? 14 : 4) * dt) : 1; camInit = true;
  camera.position.lerp(_cp, k); camUp.lerp(P.pos, k).normalize(); camera.up.copy(camUp);
  if (mode === 'play') base.addScaledVector(P.cam, 3.2); camera.lookAt(base.addScaledVector(P.pos, look));
}
const _qa = new THREE.Vector3();
function updateUi(dt) {
  nearest = nearestInteract();
  const pr = $('prompt');
  if (nearest && mode === 'play') { const p = promptFor(nearest); const html = `<span class="kbd only-desk">E</span>${p.t}`; if (shown !== html) { pr.innerHTML = html; shown = html; } pr.classList.add('on'); pr.classList.toggle('lock', !!p.lock); } else { pr.classList.remove('on'); shown = null; }
  $('bAct').classList.toggle('hot', !!nearest && !(promptFor(nearest).lock));
  // Kompass: nächstes offenes Ziel
  const { m } = eraState(); let tgt = null; const R = W.R;
  let bd = 1e9; W.sites.forEach((s, i) => { if (!m[i]) { const d = P.pos.angleTo(s.pos); if (d < bd) { bd = d; tgt = s.pos; } } });
  if (!tgt) { const tm = W.interacts.find((x) => x.kind === 'timemachine'); const g = W.interacts.find((x) => x.kind === 'gate' && x.forward); tgt = (tm && !state.finished) ? tm.pos : (g && gateOpen() ? g.pos : (W.interacts.find((x) => x.kind === 'merchant') || {}).pos); }
  if (tgt) { _qa.copy(tgt).addScaledVector(P.pos, -tgt.dot(P.pos)); if (_qa.lengthSq() > 1e-8) { _qa.normalize(); const a = signedAngle(P.pos, P.cam, _qa); $('cArrow').style.transform = `rotate(${(-a * 180) / Math.PI}deg)`; } }
}

// ---------- Schleife ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; timeT += dt;
  if (W && eraDef) {
    if (mode === 'play' && actReq) doAct(); actReq = false;
    movePlayer(dt);
    W.update(dt, timeT, P.pos);
    npcs.forEach((n) => { _qa.copy(P.pos).sub(n.pos.clone().multiplyScalar(P.pos.dot(n.pos))); _qa.addScaledVector(n.pos, -_qa.dot(n.pos)); if (_qa.lengthSq() > 1e-6 && P.pos.angleTo(n.pos) * W.R < 14) { _qa.normalize(); turnAround(n.pos, n.face, clamp(signedAngle(n.pos, n.face, _qa), -4 * dt, 4 * dt)); } placeOnSphere(n.hero.group, n.pos, n.face, W.R, 0); n.hero.update(dt, 0, false, 0); });
    if (mode === 'play' && !busy) { updateItems(); updateMissions(dt); checkMissions(); }
    placeHero(dt); updateUi(dt); updateCamera(dt);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------- Start ----------
async function boot() {
  A = await loadAges(); state = load(A);
  if (state.era && !A.eras.find((e) => e.id === state.era)) state.era = 'gegenwart';
  requestAnimationFrame(frame);
  await enterEra('gegenwart', 'start');
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) { addEventListener('load', () => { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => { /* optional */ }); }); }
}
boot().catch((e) => { console.error(e); $('loading').textContent = 'Fehler beim Laden. Bitte Seite neu laden.'; });

// Nur mit ?test=1: Testzugriff (lokal)
if (TEST) window.__universal = {
  get state() { return state; }, get mode() { return mode; }, get lite() { return LITE; }, get era() { return eraDef && eraDef.id; },
  info() { return { mode, era: eraDef && eraDef.id, h: P.h, speed: P.speed, air: P.air, cur: hero.cur, points: eraPoints(), sparks: state.sparks, parts: state.parts, missions: eraState().m.slice(), taken: eraState().taken.length, nearest: nearest && nearest.id, gate: gateOpen(), finished: state.finished, hero: state.hero, outfit: state.outfit, tris: renderer.info.render.triangles, calls: renderer.info.render.calls }; },
  tp(lat, lon, face) { P.pos.copy(latLon(lat, lon)); P.face.copy(northTangent(P.pos)); if (face) turnAround(P.pos, P.face, face); P.cam.copy(P.face); P.h = 0; P.vy = 0; P.air = false; },
  tpTo(id, dist = 3) { const it = W.interacts.find((x) => x.id === id); const a = W.at(it.pos, northTangent(it.pos), dist, 0); P.pos.copy(a.pos); P.face.copy(a.fwd); turnAround(P.pos, P.face, Math.PI); P.cam.copy(P.face); P.h = 0; P.air = false; return !!it; },
  tpItem(i) { const it = W.items[i]; P.pos.copy(it.pos); P.face.copy(northTangent(P.pos)); P.cam.copy(P.face); },
  itemCount() { return W.items.length; },
  act() { actReq = true; }, jump() { jumpReq = true; },
  key(k, v) { keys[k] = v; },
  addPoints(n) { state.points[eraDef.id] = eraPoints() + n; if (W.setGate && gateOpen()) W.setGate(true); renderHud(); },
  addSparks(n) { state.sparks += n; renderHud(); if (mode === 'shop') renderShop(); },
  go(id, via) { return enterEra(id, via || 'start2'); },
  begin() { $('selGo').click(); },
  camOrbit(a) { turnAround(P.pos, P.cam, a); },
  tmAssemble() { W.timeMachine && W.timeMachine.assemble(); },
  shopClick, openShop, closeShop, showFinale, S, get hero() { return hero; },
};
