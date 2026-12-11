// Universal V12 · Eingabe (Tastatur + Touch-Tasten) und gemeinsame Geh-/Kamera-Steuerung.
import * as THREE from './three.js';
import { physikSchritt, animZustand, kollidiert } from './logik.js';

export function erstelleEingabe() {
  const unten = new Set(), einmal = new Set();
  const norm = (k) => (k.length === 1 ? k.toLowerCase() : k);
  addEventListener('keydown', (e) => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = norm(e.key); if (!unten.has(k)) einmal.add(k); unten.add(k); if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault(); });
  addEventListener('keyup', (e) => unten.delete(norm(e.key)));
  addEventListener('blur', () => unten.clear());
  const e = {
    halten: (...ks) => ks.some((k) => unten.has(k)),
    gedrueckt: (...ks) => { const t = ks.some((k) => einmal.has(k)); return t; },
    rahmenEnde: () => einmal.clear(),
    druecke: (k) => { einmal.add(k); unten.add(k); }, loese: (k) => unten.delete(k),
    achse() {
      return { vor: (e.halten('w', 'ArrowUp') ? 1 : 0) - (e.halten('s', 'ArrowDown') ? 1 : 0), dreh: (e.halten('a', 'ArrowLeft') ? 1 : 0) - (e.halten('d', 'ArrowRight') ? 1 : 0) };
    },
  };
  // Touch-Tasten: data-taste="w" usw.
  for (const b of document.querySelectorAll('[data-taste]')) {
    const k = b.dataset.taste;
    const an = (ev) => { ev.preventDefault(); e.druecke(k); }, aus = (ev) => { ev.preventDefault(); e.loese(k); };
    b.addEventListener('pointerdown', an); b.addEventListener('pointerup', aus); b.addEventListener('pointerleave', aus); b.addEventListener('pointercancel', aus);
  }
  return e;
}

// Panzer-Steuerung: A/D drehen, W/S gehen, Umschalt rennen, Leertaste springen.
export function gehen(k, eingabe, dt, plattformen, { grenze = Infinity, waende = [], radius = 0.35 } = {}) {
  const a = eingabe.achse();
  k.blick = (k.blick || 0) + a.dreh * 2.6 * dt;
  const rennen = eingabe.halten('Shift');
  const dx = Math.sin(k.blick) * a.vor, dz = Math.cos(k.blick) * a.vor;
  const alt = { x: k.x, z: k.z };
  physikSchritt(k, { dx, dz, rennen, springen: eingabe.halten(' ') }, Math.min(dt, 0.05), plattformen, grenze);
  if (waende.length && kollidiert(k.x, k.z, radius, waende)) {
    // an der Wand entlang gleiten
    if (!kollidiert(k.x, alt.z, radius, waende)) k.z = alt.z; else if (!kollidiert(alt.x, k.z, radius, waende)) k.x = alt.x; else { k.x = alt.x; k.z = alt.z; }
  }
  const tempo = Math.abs(a.vor) * (rennen ? 6.4 : 3.2);
  k.zustand = animZustand(k, tempo);
  return k;
}

// Verfolger-Kamera hinter einem Objekt
const _ziel = new THREE.Vector3(), _blick = new THREE.Vector3();
export function folgeKamera(kamera, pos, winkel, dt, { abstand = 6, hoehe = 3.2, blickHoehe = 1.4, weich = 5 } = {}) {
  _ziel.set(pos.x - Math.sin(winkel) * abstand, pos.y + hoehe, pos.z - Math.cos(winkel) * abstand);
  const f = dt > 0 ? 1 - Math.exp(-weich * dt) : 1;
  kamera.position.lerp(_ziel, f);
  _blick.set(pos.x, pos.y + blickHoehe, pos.z);
  kamera.lookAt(_blick);
}

// Nächste Interaktion in Reichweite
export function naechsteAktion(aktionen, pos) {
  let best = null, bd = Infinity;
  for (const a of aktionen) {
    if (a.aktiv === false) continue;
    const d = Math.hypot(pos.x - a.x, pos.z - a.z);
    if (d <= (a.r || 2) && d < bd) { best = a; bd = d; }
  }
  return best;
}
