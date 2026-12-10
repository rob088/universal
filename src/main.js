// Universal V2/V3 · Offene Welt (kein Planet mehr): Landschaft mit Karte, Händler, Holz, Bogenjagd, Raumstation -> Zukunft 1.
// V3.1: zweite Welt „Antike“ (src/tech/antike.js), Reise per Raumschiff (src/tech/travel.js: travelToAntike / travelToEarth).
// Technik: src/tech/ (Kamera, Steuerung, Karte, Interaktion, Leistung). Figuren: src/js/chars.js (CC0, siehe THIRD-PARTY.txt).
import * as THREE from 'three';
import { createGameKit, Q } from './tech/index.js';
import { startGame } from './tech/game.js';
import { createDeityWorld } from './tech/deityworld.js';
import { createHowTo } from './tech/howto.js';
import { Figure, Q as CQ, setEnv } from './js/chars.js';
// V3.1: zweite Welt „Antike“ (eigenes Gelände, eigener Spielstand) und Raumschiff-Reise
import { startAntike } from './tech/antike.js';
import { createAntikeTerrain } from './tech/antike-terrain.js';
import { currentWorld, takeArrival, playArrival, travelToAntike, travelToEarth, canTravelToAntike } from './tech/travel.js';
import * as antikeHooks from './tech/antike-hooks.js';
// Gesprächs-Engine und Chakren-Daten (Modul von Shiva, src/dialog/; siehe HANDOVER-ANTIKE.md)
import { createDialog } from './dialog/dialog.js';
import { forumTree } from './dialog/forum-tree.js';
import * as chakras from './dialog/chakras.js';
import dialogCss from './dialog/dialog.css';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const FIG_KEY = 'universal-v2-figur';

const WORLD = currentWorld();
const ARRIVAL = takeArrival();
document.body.dataset.welt = WORLD;
let kit;
try {
  kit = WORLD === 'antike'
    ? createGameKit({ canvas: $('game'), terrain: createAntikeTerrain, vegetation: false, env: { horizon: '#d6e4ea', top: '#3f86c8' },
      start: { x: 3, z: 95 }, yaw: 0 })
    : createGameKit({ canvas: $('game') });
}
catch (e) { $('nogl').style.display = 'flex'; $('loading').style.display = 'none'; throw e; }
CQ.lite = Q.lite;

let envTex = null;
// Umgebungslicht für die Figuren-Materialien (Himmelsverlauf als Reflexion, einmalig)
try {
  const es = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.32,0.27,0.2), vec3(0.75,0.85,1.0), smoothstep(-0.2,0.6,h)); c += vec3(1.0,0.85,0.6) * pow(max(0.0, dot(normalize(vP), normalize(vec3(0.5,0.6,0.4)))), 24.0) * 2.0; gl_FragColor = vec4(c,1.0); }' }));
  es.add(sky);
  const pm = new THREE.PMREMGenerator(kit.renderer); envTex = pm.fromScene(es, 0.02).texture; setEnv(envTex); pm.dispose();
} catch (_) { /* ohne Reflexion */ }

// Spielfigur: Platzhalter sofort, echte Figur wird nachgeladen
const hero = new Figure();
const holder = kit.player; // Gruppe mit Platzhalter (vom Kit)
const placeholder = holder.children.slice();
let look = { figure: 'robinhood', style: 'jaeger', color: 'original' };
async function setHero(fig, style) {
  if (!style && earthUpg().includes('ruestung')) style = 'ruestung';
  look = { ...look, figure: fig, style: style || { magice: 'kutte', holyc: 'heilerin' }[fig] || 'jaeger' };
  try {
    await hero.set({ figure: look.figure, style: look.style, color: look.color, hood: true });
    if (!hero.group.parent) holder.add(hero.group);
    for (const p of placeholder) p.visible = false;
    if (kit.bowMode) setGlow(true);
  } catch (e) { console.warn('Figur nicht geladen, Platzhalter bleibt', e); }
}
holder.userData.play = (n) => hero.play(n);
kit.onUpdate((dt, speed) => hero.update(dt, speed, false));
kit.events.on('bow', () => hero.play('Shoot'));

// Bogen-Modus: Waffe der Figur leuchtet (pulsierend), Figur hält den Bogen bereit
let glowMats = [];
function weaponMats() {
  const w = hero.model && hero.model.userData.weapon; const out = [];
  if (w) w.traverse((o) => { if (o.isMesh && o.material && 'emissive' in o.material) { if (!o.userData.glowMat) { o.material = o.material.clone(); o.userData.glowMat = true; } out.push(o.material); } });
  return out;
}
function setGlow(on) {
  for (const m of glowMats) { m.emissive.set('#000000'); m.emissiveIntensity = 1; }
  glowMats = on ? weaponMats() : [];
  for (const m of glowMats) m.emissive.set('#ffbf3a');
  hero.aim = on;
}
kit.events.on('bowMode', (on) => setGlow(on));
let gt = 0;
kit.onUpdate((dt) => { if (!glowMats.length) return; gt += dt; const k = 0.9 + Math.sin(gt * 5) * 0.6; for (const m of glowMats) m.emissiveIntensity = k; });


// Händler-Figur
function npc(kind) {
  const f = new Figure(); const g = new THREE.Group(); g.add(f.group);
  f.set({ figure: 'haendler', style: 'haendler', hood: false }).catch(() => {});
  return { group: g, update: (dt) => f.update(dt, 0, false), play: (n, h) => f.play(n, h) };
}
// Lederrüstung der Erde auch in der Antike zeigen (Erde-Spielstand wird dafür nur gelesen)
function earthUpg() {
  if (WORLD === 'erde') return game.state().upg;
  try { const v = JSON.parse(localStorage.getItem('universal-v2-save-2') || 'null'); return (v && v.upg) || []; } catch (_) { return []; }
}
const game = WORLD === 'antike' ? startAntike(kit, { npc }) : startGame(kit, {
  npc,
  onUpgrade: (id) => { if (id === 'ruestung') setHero(look.figure, 'ruestung'); },
  // Vorschau der Lederrüstung im Händler-Bildschirm: die eigene Figur in neuer Kleidung
  preview: (id) => id === 'ruestung' ? (async () => { const f = new Figure(); await f.set({ figure: look.figure, style: 'ruestung', color: look.color, hood: true }); f.group.userData.update = (dt) => f.update(dt, 0, false); return f.group; })() : null,
});

// Gottheiten: 13 Nichtspielerfiguren, nur in der Nähe geladen
const deities = WORLD === 'erde' ? createDeityWorld(kit, { env: envTex, keepOut: game.keepOut }) : null;
if (params.has('test')) window.__udeities = deities;

// Spielhilfe (englisch): beim ersten Start sichtbar, danach über „?“
const howto = createHowTo(kit, WORLD === 'antike' ? { items: [
  '<b>Antike:</b> a city with forum, temples and columns by the sea.',
  '<b>Gather:</b> pick olives in the grove and break marble in the quarry.',
  '<b>Trade:</b> sell olives and marble at the market stall on the forum.',
  '<b>Shrines:</b> two shrines wait in the round temple — walk up and press E.',
  '<b>Fly home:</b> the spaceship on the landing field takes you back to Earth.'] } : {});
if (params.has('test')) window.__uhowto = howto;
// Figurwahl
const sel = $('select');
function showHowto() { if (howto.seen() || (params.has('test') && !params.has('howto'))) return; howto.open(); }
function choose(fig) {
  try { localStorage.setItem(FIG_KEY, fig); } catch (_) { /* privat */ }
  sel.hidden = true; kit.input.enabled = true; setHero(fig); showHowto();
}
sel.addEventListener('click', (e) => { const b = e.target.closest('[data-fig]'); if (b) choose(b.dataset.fig); });
const saved = (() => { try { return localStorage.getItem(FIG_KEY); } catch (_) { return null; } })();
if (saved && !params.has('select')) { sel.hidden = true; setHero(saved); setTimeout(showHowto, 600); }
else { kit.input.enabled = false; }

// Antike: Forum-Händler spricht über den Gesprächsbaum, Schreine melden sich bei chakras.js
// Figur-Kennung für chakras.js: die Auswahl „magice“ ist Magic Eric (siehe HANDOVER-ANTIKE.md, offen)
const chakraFigure = () => ({ magice: 'magiceric' }[look.figure] || look.figure);
let dialog = null;
if (WORLD === 'antike') {
  if (!document.getElementById('udlg-css')) { const st = document.createElement('style'); st.id = 'udlg-css'; st.textContent = dialogCss; document.head.appendChild(st); }
  let tctx = null;
  dialog = createDialog({
    tree: forumTree, chakras, showWallet: false, storage: localStorage, storageKey: 'universal-dialog',
    state: () => ({ ...game.state(), figure: chakraFigure() }),
    hooks: {
      trade: () => { if (tctx) tctx.openMarket(); },
      hint: (e) => kit.toast(e.text, 3000),
    },
    onOpen: () => { kit.input.enabled = false; kit.controller.stop(); },
    onClose: () => { kit.input.enabled = game.market.el.hidden; },
  });
  antikeHooks.setTraderDialog((ctx) => { tctx = ctx; if (!dialog.isOpen) { dialog.setTree(forumTree); dialog.open(); } return true; });
  antikeHooks.setChakraApi({
    unlockAtShrine: (shrineId) => {
      const r = chakras.unlockAtShrine(chakraFigure(), shrineId, 'antike');
      kit.toast(r.ok ? `${r.chakra ? r.chakra.name : 'Ein'}-Chakra geöffnet` : `Der Schrein schweigt (${r.reason}).`, 3000);
      return r;
    },
    getChakraBonus: (stat) => chakras.getChakraBonus(chakraFigure(), stat),
  });
}

// Raumschiff-Reise: Landung nach dem Weltwechsel, Testzugriff
if (ARRIVAL) playArrival(WORLD, { lite: Q.lite });
if (params.has('test')) window.__uworld = { current: WORLD, arrival: ARRIVAL, travelToAntike, travelToEarth, canTravelToAntike, hooks: antikeHooks, dialog, chakras, chakraFigure };

// Ladeanzeige weg, sobald das erste Bild steht
(function waitFirst() { if (kit.stats().frames > 1) { $('loading').classList.add('gone'); setTimeout(() => $('loading').remove(), 500); } else requestAnimationFrame(waitFirst); })();

// Service Worker (nur über https/localhost, nicht im Test)
if ('serviceWorker' in navigator && !params.has('test') && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
