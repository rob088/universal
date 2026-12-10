// V8 · Kurze Klänge, im Code erzeugt (WebAudio-Oszillatoren, keine Audiodateien, keine Lizenzfrage, keine Anfrage).
// Startet erst nach einer Nutzeraktion (Tippen/Taste), wie es Browser verlangen. Aus-Schalter wird lokal gemerkt.
const NOTEN = {
  treffer: [[520, 0.06, 'square', 0.08]], stark: [[700, 0.05, 'square', 0.1], [1050, 0.08, 'square', 0.08, 0.05]],
  zaeh: [[260, 0.07, 'triangle', 0.08]], aua: [[220, 0.12, 'sawtooth', 0.08], [160, 0.14, 'sawtooth', 0.06, 0.06]],
  puff: [[300, 0.08, 'triangle', 0.1], [180, 0.12, 'triangle', 0.08, 0.05]], fund: [[880, 0.08, 'sine', 0.12], [1320, 0.12, 'sine', 0.1, 0.07]],
  auftrag: [[523, 0.1, 'triangle', 0.12], [659, 0.1, 'triangle', 0.12, 0.1], [784, 0.18, 'triangle', 0.12, 0.2]],
  stufe: [[523, 0.09, 'square', 0.08], [659, 0.09, 'square', 0.08, 0.09], [784, 0.09, 'square', 0.08, 0.18], [1047, 0.25, 'square', 0.08, 0.27]],
  boss: [[110, 0.4, 'sawtooth', 0.1], [82, 0.5, 'sawtooth', 0.08, 0.2]], stampf: [[70, 0.25, 'square', 0.12]],
  sieg: [[523, 0.12, 'triangle', 0.12], [659, 0.12, 'triangle', 0.12, 0.12], [784, 0.12, 'triangle', 0.12, 0.24], [1047, 0.4, 'triangle', 0.14, 0.36]],
  // V9
  sammeln: [[660, 0.05, 'triangle', 0.08], [990, 0.06, 'triangle', 0.06, 0.04]], bauen: [[196, 0.08, 'square', 0.08], [262, 0.08, 'square', 0.08, 0.1], [330, 0.14, 'triangle', 0.1, 0.2]],
  epoche: [[392, 0.14, 'triangle', 0.12], [523, 0.14, 'triangle', 0.12, 0.14], [659, 0.14, 'triangle', 0.12, 0.28], [784, 0.14, 'triangle', 0.12, 0.42], [1047, 0.5, 'triangle', 0.14, 0.56]],
  welle: [[147, 0.3, 'sawtooth', 0.08], [147, 0.3, 'sawtooth', 0.08, 0.4]], kombo: [[880, 0.06, 'square', 0.08], [1175, 0.06, 'square', 0.08, 0.05], [1568, 0.12, 'square', 0.08, 0.1]],
  rolle: [[300, 0.08, 'sine', 0.08], [500, 0.06, 'sine', 0.06, 0.04]], wurf: [[400, 0.06, 'triangle', 0.05]], rekrut: [[523, 0.08, 'sine', 0.1], [784, 0.12, 'sine', 0.1, 0.08]],
};
export function createTon(speicher, schluessel) {
  let ctx = null; let an = true;
  try { an = (speicher && speicher.getItem(schluessel)) !== 'aus'; } catch (_) { /* */ }
  const entsperren = () => {
    if (ctx || typeof window === 'undefined') return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); if (ctx.state === 'suspended') ctx.resume(); } catch (_) { ctx = null; }
  };
  if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, entsperren, { passive: true });
  const api = {
    get an() { return an; }, get bereit() { return !!ctx; },
    umschalten() { an = !an; try { speicher && speicher.setItem(schluessel, an ? 'an' : 'aus'); } catch (_) { /* */ } return an; },
    spiele(name) {
      if (!an || !ctx || !NOTEN[name]) return false;
      const t0 = ctx.currentTime;
      for (const [f, d, typ, vol, ab = 0] of NOTEN[name]) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t0 + ab);
        g.gain.setValueAtTime(0.0001, t0 + ab); g.gain.exponentialRampToValueAtTime(vol, t0 + ab + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ab + d);
        o.connect(g); g.connect(ctx.destination); o.start(t0 + ab); o.stop(t0 + ab + d + 0.02);
      }
      return true;
    },
  };
  return api;
}
