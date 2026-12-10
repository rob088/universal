// Welten und Raumschiff-Reise (V3.1): Erde <-> Antike.
// Schnittstelle für das Raumschiff: travelToAntike(), travelToEarth(). Jede Welt hat ihren eigenen Spielstand;
// gemerkt wird nur, welche Welt aktiv ist (localStorage 'universal-welt'). Nach dem Neuladen startet die aktive Welt.
// Die Flug-Animation ist reines HTML/CSS (kein zweiter WebGL-Kontext): Sterne ziehen vorbei, das Raumschiff fliegt
// auf den Zielplaneten zu. Leichtmodus: kürzer und weniger Sterne; „Bewegung reduzieren“: nur Abblenden.

export const WORLD_KEY = 'universal-welt';
export const ARRIVE_KEY = 'universal-ankunft';
const EARTH_SAVE = 'universal-v2-save-2';
const params = new URLSearchParams(location.search);
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

/** Aktive Welt: 'erde' (Standard) oder 'antike'. Im Testmodus darf ?welt=antike|erde sie vorgeben. */
export function currentWorld() {
  if (params.has('test') && params.get('welt')) return params.get('welt') === 'antike' ? 'antike' : 'erde';
  try { return localStorage.getItem(WORLD_KEY) === 'antike' ? 'antike' : 'erde'; } catch (_) { return 'erde'; }
}
/** Darf das Raumschiff schon fliegen? (Erde: Raumschiff freigeschaltet – liest den Erde-Spielstand nur, ändert ihn nie.) */
export function canTravelToAntike() {
  try { const s = JSON.parse(localStorage.getItem(EARTH_SAVE) || 'null'); return !!(s && s.unlocked && s.unlocked.station); } catch (_) { return false; }
}
/** Gibt einmalig zurück, woher man gerade kommt ('erde' | 'antike' | null). */
export function takeArrival() {
  try { const v = sessionStorage.getItem(ARRIVE_KEY); sessionStorage.removeItem(ARRIVE_KEY); return v; } catch (_) { return null; }
}

const PLANET = {
  antike: 'radial-gradient(circle at 35% 30%,#fff3cf 0,#e6cf8e 18%,#a9b25c 40%,#5f8f9f 62%,#2c5d7c 80%,#14304a 100%)',
  erde: 'radial-gradient(circle at 35% 30%,#e6f4ff 0,#8fc6e8 16%,#4f8f4a 38%,#2f6aa0 60%,#1a3f72 82%,#0c1d3a 100%)',
};
const CSS = `.ug-fly{position:fixed;inset:0;z-index:70;overflow:hidden;background:radial-gradient(ellipse at 50% 60%,#14203c 0,#070a14 70%);opacity:0;transition:opacity .35s;pointer-events:auto;font-family:system-ui,-apple-system,sans-serif;color:#eef0f4}
.ug-fly.on{opacity:1}
.ug-fly .st{position:absolute;left:50%;top:50%;width:2px;height:2px;border-radius:50%;background:transparent;will-change:transform}
.ug-fly .pl{position:absolute;left:50%;top:44%;width:38vmin;height:38vmin;margin:-19vmin 0 0 -19vmin;border-radius:50%;box-shadow:0 0 60px rgba(160,200,255,.35);will-change:transform}
.ug-fly .sh{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;will-change:transform}
.ug-fly .sh svg{width:100%;height:100%}
.ug-fly .lb{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 12vh);text-align:center;font-size:15px;letter-spacing:.2em;text-transform:uppercase;color:#f3d98b;text-shadow:0 2px 8px #000}
@media (max-width:600px){.ug-fly .sh{width:56px;height:56px;margin:-28px 0 0 -28px}}`;
// eigenes, schlichtes Raumschiff-Symbol (Rumpf, Fenster, Flügel, Flamme)
const SHIP = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c8 8 11 20 10 34H22C21 24 24 12 32 4z" fill="#e8ecf2" stroke="#5a6472" stroke-width="2"/><circle cx="32" cy="22" r="5" fill="#7fc4ff" stroke="#3a4a5a" stroke-width="2"/><path d="M22 30l-9 12v6l9-4zM42 30l9 12v6l-9-4z" fill="#c9a75a" stroke="#5a4a2a" stroke-width="2"/><path class="fl" d="M25 40c2 10 5 16 7 20 2-4 5-10 7-20z" fill="#ffb24a"/></svg>';

function overlay(world, label, lite) {
  if (!document.getElementById('ug-fly-css')) { const st = document.createElement('style'); st.id = 'ug-fly-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'ug-fly'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  const n = lite ? 70 : 160; let sh = '';
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 20 + Math.random() * 60; sh += `${i ? ',' : ''}${(Math.cos(a) * r).toFixed(1)}vmax ${(Math.sin(a) * r).toFixed(1)}vmax 0 ${Math.random() < 0.2 ? 1 : 0}px rgba(255,255,255,${(0.4 + Math.random() * 0.6).toFixed(2)})`; }
  el.innerHTML = `<div class="st" style="box-shadow:${sh}"></div><div class="pl" style="background:${PLANET[world]}"></div><div class="sh">${SHIP}</div><div class="lb">${label}</div>`;
  document.body.appendChild(el); return el;
}
const anim = (node, frames, ms) => (node.animate ? node.animate(frames, { duration: ms, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' }) : null);

/**
 * Flug-Animation spielen (ohne Weltwechsel). Gibt ein Promise zurück, das am Ende der Animation erfüllt ist.
 * @param {'antike'|'erde'} world Zielplanet  @param {{lite?:boolean, label?:string}} o
 */
export function playFlight(world, o = {}) {
  const lite = !!o.lite, ms = reduced() ? 450 : lite ? 1500 : 2400;
  const el = overlay(world, o.label || (world === 'antike' ? 'Flug zur Antike …' : 'Rückflug zur Erde …'), lite);
  requestAnimationFrame(() => el.classList.add('on'));
  if (!reduced()) {
    anim(el.querySelector('.st'), [{ transform: 'scale(.6)' }, { transform: 'scale(2.6)' }], ms);
    anim(el.querySelector('.pl'), [{ transform: 'scale(.12)' }, { transform: 'scale(.5)', offset: 0.6 }, { transform: 'scale(4.5)' }], ms);
    anim(el.querySelector('.sh'), [{ transform: 'translate(-28vw,30vh) rotate(40deg) scale(1.2)' }, { transform: 'translate(0,6vh) rotate(0deg) scale(1)', offset: 0.55 }, { transform: 'translate(0,-6vh) rotate(0deg) scale(.15)' }], ms);
  }
  return new Promise((res) => setTimeout(() => res(el), ms + 50));
}

/** Landung nach dem Neuladen: Planet füllt das Bild und gibt die Welt frei. */
export function playArrival(world, o = {}) {
  const lite = !!o.lite, ms = reduced() ? 300 : lite ? 800 : 1200;
  const el = overlay(world, world === 'antike' ? 'Landung in der Antike' : 'Landung auf der Erde', lite); el.classList.add('on');
  el.querySelector('.sh').style.display = 'none';
  if (!reduced()) anim(el.querySelector('.pl'), [{ transform: 'scale(4.5)' }, { transform: 'scale(9)' }], ms);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 400); }, ms * 0.6);
  return el;
}

let busy = false;
/** Welt wechseln: Flug-Animation, dann Neustart in der Zielwelt. Spielstände bleiben getrennt und unverändert. */
export function travelTo(world, o = {}) {
  world = world === 'antike' ? 'antike' : 'erde';
  if (busy) return Promise.resolve(false); busy = true;
  // o.skipFlight: die Flug-Animation lief schon (z. B. Warp des Raumschiffs auf der Erde), nur noch Weltwechsel
  return (o.skipFlight ? Promise.resolve() : playFlight(world, o)).then(() => {
    try { localStorage.setItem(WORLD_KEY, world); sessionStorage.setItem(ARRIVE_KEY, world); } catch (_) { /* privat */ }
    if (o.reload === false) { busy = false; return true; }
    const u = new URL(location.href); u.searchParams.delete('welt'); location.replace(u.toString());
    return true;
  });
}
/** Für das Raumschiff auf der Erde (Prime hängt das an). */
export const travelToAntike = (o) => travelTo('antike', o);
/** Für das Raumschiff in der Antike (Startpunkt am Landeplatz). */
export const travelToEarth = (o) => travelTo('erde', o);
