// V7 · Steuerung: Tastatur (WASD/Pfeile, 1–4 Elemente, E reden) und Touch (Joystick links, Element-Knöpfe rechts).
import { elementZuTaste } from './regeln.js';

export function createEingabe(ziel = window) {
  const tasten = new Set();
  const stick = { aktiv: false, id: null, x0: 0, y0: 0, dx: 0, dy: 0, el: null, knopf: null };
  const api = {
    an: true, touch: false,
    onElement: null, onReden: null, onEsc: null, onZahl: null, onKarte: null, // Rückrufe vom Spiel
    /** Bewegungsrichtung (-1..1), Länge ≤ 1. */
    richtung() {
      let x = 0, y = 0;
      if (tasten.has('KeyA') || tasten.has('ArrowLeft')) x -= 1;
      if (tasten.has('KeyD') || tasten.has('ArrowRight')) x += 1;
      if (tasten.has('KeyW') || tasten.has('ArrowUp')) y -= 1;
      if (tasten.has('KeyS') || tasten.has('ArrowDown')) y += 1;
      if (stick.aktiv) { x += stick.dx; y += stick.dy; }
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      return api.an ? { x, y } : { x: 0, y: 0 };
    },
    loslassen() { tasten.clear(); stick.aktiv = false; stick.dx = stick.dy = 0; zeigeStick(); },
    stickEinbauen(el) { stick.el = el; stick.knopf = el.querySelector('.v7-stick-knopf'); },
  };
  const zahl = (code) => { const m = /^(Digit|Numpad)([1-4])$/.exec(code); return m ? m[2] : null; };
  ziel.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.code === 'Escape') { api.onEsc && api.onEsc(); return; }
    const z = zahl(e.code);
    if (api.onZahl && api.onZahl(z, e)) { e.preventDefault(); return; } // Dialog offen: Zahl wählt Antwort
    if (e.code === 'KeyM' && !e.repeat && api.onKarte && !api.an) { api.onKarte(); return; } // Karte offen: M schließt
    if (!api.an) return;
    if (/^(Arrow|Key[WASD])/.test(e.code)) { tasten.add(e.code); e.preventDefault(); }
    if (z && !e.repeat) { const el = elementZuTaste(z); if (el && api.onElement) api.onElement(el); }
    if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat && api.onReden) api.onReden();
    if (e.code === 'KeyM' && !e.repeat && api.onKarte) api.onKarte();
  });
  ziel.addEventListener('keyup', (e) => tasten.delete(e.code));
  ziel.addEventListener('blur', () => api.loslassen());

  // Joystick: erscheint dort, wo der Daumen in der linken Bildschirmhälfte aufsetzt.
  const R = 52;
  function zeigeStick() {
    if (!stick.el) return;
    stick.el.classList.toggle('aktiv', stick.aktiv);
    if (stick.aktiv) { stick.el.style.left = stick.x0 + 'px'; stick.el.style.top = stick.y0 + 'px'; }
    if (stick.knopf) stick.knopf.style.transform = `translate(${stick.dx * R}px, ${stick.dy * R}px)`;
  }
  function start(e, flaeche) {
    api.touch = true; document.body.classList.add('v7-touch');
    if (!api.an || stick.aktiv) return;
    const r = flaeche.getBoundingClientRect();
    if (e.clientX - r.left > r.width * 0.5) return;
    stick.aktiv = true; stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = stick.dy = 0; zeigeStick();
    try { flaeche.setPointerCapture(e.pointerId); } catch (_) { /* */ }
  }
  function bewegen(e) {
    if (!stick.aktiv || e.pointerId !== stick.id) return;
    let dx = (e.clientX - stick.x0) / R, dy = (e.clientY - stick.y0) / R; const l = Math.hypot(dx, dy);
    // V7-Ausbau: Der Ring wandert mit, wenn der Daumen weit hinausgleitet (kein „Festkleben“ am Rand)
    if (l > 1.35) { const k = (l - 1.35) / l; stick.x0 += (e.clientX - stick.x0) * k; stick.y0 += (e.clientY - stick.y0) * k; }
    if (l > 1) { dx /= l; dy /= l; }
    // weiche Totzone: sanfter Anlauf statt hartem Sprung
    const m = Math.min(1, l); const f = m < 0.14 ? 0 : (m - 0.14) / 0.86; const lr = Math.hypot(dx, dy) || 1; dx = (dx / lr) * f; dy = (dy / lr) * f;
    stick.dx = dx; stick.dy = dy; zeigeStick();
  }
  function ende(e) { if (e.pointerId !== stick.id) return; stick.aktiv = false; stick.dx = stick.dy = 0; zeigeStick(); }
  api.flaeche = (el) => {
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; start(e, el); });
    el.addEventListener('pointermove', bewegen); el.addEventListener('pointerup', ende); el.addEventListener('pointercancel', ende);
  };
  api._stick = stick;
  return api;
}
