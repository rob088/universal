// Universal V2 · Offene Welt (kein Planet mehr): Landschaft mit Karte, Händler, Holz, Bogenjagd, Raumstation -> Zukunft 1.
// Technik: src/tech/ (Kamera, Steuerung, Karte, Interaktion, Leistung). Figuren: src/js/chars.js (CC0, siehe THIRD-PARTY.txt).
import * as THREE from 'three';
import { createGameKit, Q } from './tech/index.js';
import { startGame } from './tech/game.js';
import { Figure, Q as CQ } from './js/chars.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const FIG_KEY = 'universal-v2-figur';

let kit;
try { kit = createGameKit({ canvas: $('game') }); }
catch (e) { $('nogl').style.display = 'flex'; $('loading').style.display = 'none'; throw e; }
CQ.lite = Q.lite;

// Spielfigur: Platzhalter sofort, echte Figur wird nachgeladen
const hero = new Figure();
const holder = kit.player; // Gruppe mit Platzhalter (vom Kit)
const placeholder = holder.children.slice();
let look = { figure: 'robinhood', style: 'jaeger', color: 'original' };
async function setHero(fig, style) {
  if (!style && game.state().upg.includes('ruestung')) style = 'ruestung';
  look = { ...look, figure: fig, style: style || { magice: 'kutte', holyc: 'heilerin' }[fig] || 'jaeger' };
  try {
    await hero.set({ figure: look.figure, style: look.style, color: look.color, hood: true });
    if (!hero.group.parent) holder.add(hero.group);
    for (const p of placeholder) p.visible = false;
  } catch (e) { console.warn('Figur nicht geladen, Platzhalter bleibt', e); }
}
holder.userData.play = (n) => hero.play(n);
kit.onUpdate((dt, speed) => hero.update(dt, speed, false));
kit.events.on('bow', () => hero.play('Shoot'));

// Händler-Figur
function npc(kind) {
  const f = new Figure(); const g = new THREE.Group(); g.add(f.group);
  f.set({ figure: 'haendler', style: 'haendler', hood: false }).catch(() => {});
  return { group: g, update: (dt) => f.update(dt, 0, false), play: (n, h) => f.play(n, h) };
}
const game = startGame(kit, {
  npc,
  onUpgrade: (id) => { if (id === 'ruestung') setHero(look.figure, 'ruestung'); },
});

// Figurwahl
const sel = $('select');
function choose(fig) {
  try { localStorage.setItem(FIG_KEY, fig); } catch (_) { /* privat */ }
  sel.hidden = true; kit.input.enabled = true; setHero(fig);
}
sel.addEventListener('click', (e) => { const b = e.target.closest('[data-fig]'); if (b) choose(b.dataset.fig); });
const saved = (() => { try { return localStorage.getItem(FIG_KEY); } catch (_) { return null; } })();
if (saved && !params.has('select')) { sel.hidden = true; setHero(saved); }
else { kit.input.enabled = false; }

// Ladeanzeige weg, sobald das erste Bild steht
(function waitFirst() { if (kit.stats().frames > 1) { $('loading').classList.add('gone'); setTimeout(() => $('loading').remove(), 500); } else requestAnimationFrame(waitFirst); })();

// Service Worker (nur über https/localhost, nicht im Test)
if ('serviceWorker' in navigator && !params.has('test') && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
