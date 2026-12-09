// Eingabe für Handy und PC.
// Handy (Standard "tippen"): Tippen = hinlaufen (bzw. hinlaufen + interagieren), Halten = Figur folgt dem Finger, Loslassen = Stopp.
//   Kamera drehen: zwei Finger ziehen ODER ein Finger am Bildschirmrand ziehen; zwei Finger spreizen = Zoom.
// Handy (Modus "joystick", optional): virtueller Joystick links unten + Ziehen auf dem Bild = Kamera.
// PC: WASD/Pfeile, Shift rennen, E interagieren, M Karte, F Bogen, Maus ziehen = Kamera, Klick = hinlaufen, Doppelklick = Maus fangen (optional).
// Idee Joystick + "Klick = hinlaufen" übernommen und erweitert aus Toolbots Kreta-App (Universal App, js/main.js + js/kreta.js).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAP_MS = 260, TAP_PX = 12, EDGE = 0.13; // Rand-Anteil links/rechts, in dem ein Finger die Kamera dreht

export class Input {
  /**
   * @param {{canvas: HTMLElement, joy?: HTMLElement, knob?: HTMLElement, look:(dx:number,dy:number)=>void, zoom?:(f:number)=>void,
   *          mode?: 'tap'|'joystick', pointerLock?: boolean}} o
   * Ereignisse (input.on): 'interact','map','bow','escape','tap'(x,y,pointerType),'holdStart'(x,y),'holdMove'(x,y),'holdEnd'(), 'manual'()
   */
  constructor(o) {
    this.o = o; this.keys = new Set(); this.joy = { x: 0, y: 0, id: null, cx: 0, cy: 0, rad: 60 };
    this.handlers = {}; this.enabled = true; this.ptr = new Map(); this.mode = o.mode || 'tap';
    this.move = { x: 0, y: 0 }; this.sprint = false; this.holding = null; this.pinch = 0;
    const KEYMAP = { KeyE: 'interact', KeyM: 'map', KeyF: 'bow', Escape: 'escape' };
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (/^Arrow/.test(e.code) || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (/^(Arrow|Key[WASD])/.test(e.code)) this.emit('manual');
      if (KEYMAP[e.code]) { this.emit(KEYMAP[e.code]); e.preventDefault(); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.resetJoy(); this.endHold(); });
    // iOS: Doppeltipp-/Gesten-Zoom der Seite verhindern
    for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(ev, (e) => { if (e.pointerType !== 'mouse') e.preventDefault(); }, { passive: false });
    document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || e.target === o.canvas) e.preventDefault(); }, { passive: false });

    // Joystick (nur im Modus "joystick" sichtbar)
    const joy = o.joy;
    if (joy) {
      joy.addEventListener('pointerdown', (e) => {
        if (this.joy.id !== null) return; e.preventDefault(); e.stopPropagation(); try { joy.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
        const r = joy.getBoundingClientRect(); this.joy.id = e.pointerId; this.joy.cx = r.left + r.width / 2; this.joy.cy = r.top + r.height / 2; this.joy.rad = r.width / 2;
        this.emit('manual'); this.joyMove(e);
      });
      joy.addEventListener('pointermove', (e) => { if (e.pointerId === this.joy.id) this.joyMove(e); });
      const end = (e) => { if (e.pointerId === this.joy.id) this.resetJoy(); };
      joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); joy.addEventListener('lostpointercapture', end);
    }

    // Leinwand: Tippen / Halten / Ziehen / zwei Finger
    const cv = o.canvas;
    cv.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* egal */ }
      const edge = e.clientX < innerWidth * EDGE || e.clientX > innerWidth * (1 - EDGE);
      const p = { id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false,
        role: e.pointerType === 'mouse' ? (e.button === 2 ? 'look' : 'pending') : (this.mode === 'joystick' || edge ? 'look' : 'pending') };
      this.ptr.set(e.pointerId, p);
      if (this.touches().length >= 2) { // zweiter Finger: Kamera-Geste statt Laufen
        this.endHold(); for (const q of this.touches()) q.role = 'multi';
        this.pinch = this.pinchDist();
      }
      if (p.role === 'pending' && p.type !== 'mouse' && this.mode === 'tap') p.timer = setTimeout(() => { if (this.ptr.get(p.id) === p && p.role === 'pending') this.startHold(p); }, TAP_MS);
    });
    cv.addEventListener('pointermove', (e) => {
      if (document.pointerLockElement === cv) { if (this.enabled) o.look(e.movementX, e.movementY); return; }
      const p = this.ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (!p.moved && Math.hypot(p.x - p.x0, p.y - p.y0) > TAP_PX) {
        p.moved = true;
        if (p.role === 'pending') { clearTimeout(p.timer); if (p.type === 'mouse') p.role = 'look'; else this.startHold(p); }
      }
      if (!this.enabled) return;
      if (p.role === 'look') o.look(dx * (p.type === 'touch' ? 1.3 : 1), dy * (p.type === 'touch' ? 1.3 : 1));
      else if (p.role === 'hold') this.emit('holdMove', p.x, p.y);
      else if (p.role === 'multi') {
        const ts = this.touches(); if (ts.length < 2) return;
        o.look(dx * 0.65, dy * 0.65); // Mittelwert beider Finger ≈ halbe Bewegung je Finger
        const d = this.pinchDist(); if (this.pinch > 0 && o.zoom) o.zoom(this.pinch / d); this.pinch = d;
      }
    });
    const up = (e) => {
      const p = this.ptr.get(e.pointerId); if (!p) return; clearTimeout(p.timer); this.ptr.delete(e.pointerId);
      if (p.role === 'hold') this.endHold();
      else if (e.type === 'pointerup' && p.role === 'pending' && !p.moved && this.enabled) this.emit('tap', p.x, p.y, p.type);
      if (this.touches().length < 2) this.pinch = 0;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    if (o.pointerLock !== false) cv.addEventListener('dblclick', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (matchMedia('(pointer: coarse)').matches) return;
      if (cv.requestPointerLock && document.pointerLockElement !== cv) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) { /* nicht unterstützt: Ziehen bleibt */ } }
    });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  touches() { return [...this.ptr.values()].filter((q) => q.type !== 'mouse'); }
  pinchDist() { const [a, b] = this.touches(); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) || 1 : 0; }
  startHold(p) { p.role = 'hold'; this.holding = p; this.emit('holdStart', p.x, p.y); }
  endHold() { if (this.holding) { this.holding.role = 'done'; this.holding = null; this.emit('holdEnd'); } }
  setMode(m) { this.mode = m === 'joystick' ? 'joystick' : 'tap'; this.resetJoy(); this.endHold(); }
  joyMove(e) {
    const dx = e.clientX - this.joy.cx, dy = e.clientY - this.joy.cy, R = this.joy.rad * 0.72, len = Math.hypot(dx, dy) || 1, k = Math.min(1, R / len);
    const x = dx * k, y = dy * k; this.joy.x = x / R; this.joy.y = y / R;
    if (this.o.knob) this.o.knob.style.transform = `translate(${x}px, ${y}px)`;
  }
  resetJoy() { this.joy.id = null; this.joy.x = this.joy.y = 0; if (this.o.knob) this.o.knob.style.transform = ''; }
  on(name, fn) { (this.handlers[name] ||= []).push(fn); return () => { this.handlers[name] = this.handlers[name].filter((f) => f !== fn); }; }
  emit(name, ...a) { for (const f of this.handlers[name] || []) f(...a); }
  /** Bewegungsvektor aus Tasten/Joystick: x = rechts, y = vorwärts, Betrag 0..1. (Tippen/Halten laufen über PlayerController.goTo) */
  update() {
    const k = this.keys; let x = 0, y = 0;
    if (this.enabled) {
      if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      if (this.joy.id !== null) { const m = Math.hypot(this.joy.x, this.joy.y); if (m > 0.12) { x = this.joy.x; y = -this.joy.y; } }
    }
    this.move.x = clamp(x, -1, 1); this.move.y = clamp(y, -1, 1);
    this.sprint = this.enabled && (k.has('ShiftLeft') || k.has('ShiftRight') || (this.joy.id !== null && Math.hypot(this.joy.x, this.joy.y) > 0.95));
    return this.move;
  }
}
