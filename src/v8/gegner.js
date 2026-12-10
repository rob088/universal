// V8 · Gegner zeichnen (Canvas2D, alles im Code gezeichnet, keine Bilddateien): Grundform wie die V7-Wildlinge,
// eingefärbt nach Element, mit Element-Zeichen über dem Kopf, Lebensbalken nach dem ersten Treffer und Warnzeichen beim Ausholen.
import { INK } from '../v7/zeichnen.js';
import { artVon } from './regeln8.js';

const EL_FARBE = { erde: '#e0b070', wasser: '#9fd8ff', feuer: '#ffd25a', luft: '#e8fbfb' };
const pf = (c, fill, bauen, lw = 2) => { c.beginPath(); bauen(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };

/** Kleines Element-Zeichen (Ursprung Mitte, etwa 16 groß). */
export function zeichneElementZeichen(c, el) {
  pf(c, EL_FARBE[el] || '#fff', (k) => k.arc(0, 0, 8.5, 0, 7), 2);
  c.save(); c.scale(0.5, 0.5);
  if (el === 'feuer') pf(c, '#ff8a2a', (k) => { k.moveTo(0, -10); k.bezierCurveTo(7, -2, 8, 4, 0, 9); k.bezierCurveTo(-8, 4, -7, -2, 0, -10); k.closePath(); }, 2.4);
  else if (el === 'wasser') pf(c, '#2f8fd8', (k) => { k.moveTo(0, -10); k.bezierCurveTo(6, -2, 8, 3, 0, 9); k.bezierCurveTo(-8, 3, -6, -2, 0, -10); k.closePath(); }, 2.4);
  else if (el === 'erde') pf(c, '#9a6a34', (k) => { k.moveTo(-9, 6); k.lineTo(-4, -6); k.lineTo(2, -2); k.lineTo(5, -8); k.lineTo(9, 6); k.closePath(); }, 2.4);
  else pf(c, null, (k) => { k.moveTo(-9, -3); k.lineTo(5, -3); k.arc(5, -6, 3, 1.57, -1.57, true); k.moveTo(-9, 4); k.lineTo(7, 4); k.arc(7, 7, 3, -1.57, 1.57); }, 3);
  c.restore();
}

/** Gegner m: { typ, t, trefferT, leben, maxLeben, zustand, zT } im Weltkoordinaten-Ursprung (Fußpunkt). */
export function zeichneGegner(c, m) {
  const a = artVon(m.typ) || artVon('glutling'); const boss = !!a.boss; const sk = boss ? 2.3 : 1;
  const warn = m.zustand === 'ausholen'; const t = m.t;
  c.save();
  c.fillStyle = 'rgba(20,20,30,.28)'; c.beginPath(); c.ellipse(0, 0, 15 * sk, 5 * sk, 0, 0, 7); c.fill();
  if (boss && warn) { // Stampf-Bereich wächst sichtbar (ausweichen!)
    const p = Math.min(1, m.zT0 ? 1 - m.zT / m.zT0 : 0.5);
    c.fillStyle = 'rgba(255,80,60,.18)'; c.strokeStyle = 'rgba(200,40,30,.8)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 2.4 * 32 * p, 1.0 * 32 * p, 0, 0, 7); c.fill(); c.stroke();
  }
  c.save(); c.scale(sk, sk);
  if (warn) c.translate(Math.sin(t * 60) * 1.2, 0);
  const wob = Math.sin(t * (warn ? 14 : 5)) * 0.05; c.scale(1 + wob, 1 - wob);
  const hell = m.trefferT > 0 ? '#ffffff' : warn ? mische(a.farbe, '#ff4030', 0.35 + 0.25 * Math.sin(t * 20)) : a.farbe;
  // Körper: Zacken-Kuppel (Grundform wie V7), Bosse mit Hörnern
  pf(c, hell, (k) => { k.moveTo(-15, 0); for (let i = 0; i <= 8; i++) { const w = Math.PI + (i * Math.PI) / 8; const r = i % 2 ? 15 : 17; k.lineTo(Math.cos(w) * r, -10 + Math.sin(w) * r * 1.1); } k.lineTo(15, 0); k.quadraticCurveTo(0, 4, -15, 0); k.closePath(); }, 2.4);
  pf(c, m.trefferT > 0 ? '#e8e0f0' : a.dunkel, (k) => { k.moveTo(-13, -2); k.quadraticCurveTo(0, 3, 13, -2); k.lineTo(14, 0); k.quadraticCurveTo(0, 4, -14, 0); k.closePath(); }, 0);
  if (boss) for (const s of [-1, 1]) pf(c, '#fff3d0', (k) => { k.moveTo(s * 8, -24); k.quadraticCurveTo(s * 16, -34, s * 19, -40); k.quadraticCurveTo(s * 12, -32, s * 3, -26); k.closePath(); }, 1.6);
  // Augen (böse geschwungene Brauen beim Ausholen)
  c.fillStyle = '#ffd84d'; c.strokeStyle = INK; c.lineWidth = 1.6;
  for (const x of [-5, 5]) { c.beginPath(); c.ellipse(x, -14, 3.2, 4, 0, 0, 7); c.fill(); c.stroke(); }
  c.fillStyle = INK; c.beginPath(); c.arc(-4, -13.5, 1.4, 0, 7); c.arc(6, -13.5, 1.4, 0, 7); c.fill();
  if (warn || boss) { c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -20); c.lineTo(-2, -17.5); c.moveTo(9, -20); c.lineTo(2, -17.5); c.stroke(); }
  c.restore();
  // Element-Zeichen über dem Kopf (nur normale Gegner; Bosse haben den Balken oben im Bild)
  const kopf = boss ? -96 : -40;
  if (!boss) { c.save(); c.translate(0, kopf + Math.sin(t * 3) * 1.5); zeichneElementZeichen(c, a.element); c.restore(); }
  if (warn && !boss) { c.font = '900 20px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText('!', 15, -30); c.fillStyle = '#ff4030'; c.fillText('!', 15, -30); }
  // Lebensbalken nach dem ersten Treffer
  if (!boss && m.leben < m.maxLeben) {
    const w = 30, q = Math.max(0, m.leben / m.maxLeben);
    c.fillStyle = INK; c.fillRect(-w / 2 - 1.5, -30.5, w + 3, 6); c.fillStyle = '#fff'; c.fillRect(-w / 2, -29, w, 3); c.fillStyle = q > 0.5 ? '#5cc04a' : q > 0.25 ? '#ffcf3f' : '#ff5a3a'; c.fillRect(-w / 2, -29, w * q, 3);
  }
  c.restore();
}
function mische(a, b, q) {
  const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const x = h(a), y = h(b); q = Math.max(0, Math.min(1, q));
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * q).toString(16).padStart(2, '0')).join('');
}

/** Schwebende Schadenszahlen und kurze Wörter (Weltkoordinaten). */
export function zeichneZahl(c, z) {
  const p = z.t / z.dauer; const a = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
  c.save(); c.globalAlpha = Math.max(0, a); c.translate(z.x, z.y - p * 34); const s = (z.gross ? 1.25 : 1) * (p < 0.12 ? 0.6 + p * 3.4 : 1); c.scale(s, s);
  c.font = `900 ${z.gross ? 20 : 16}px "Philosopher", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = 5; c.strokeStyle = INK; c.strokeText(z.text, 0, 0); c.fillStyle = z.farbe; c.fillText(z.text, 0, 0); c.restore();
}

/** Zielpfeil rund um die Spielfigur (Weltkoordinaten) und Markierung am Ziel. */
export function zeichneZielpfeil(c, sx, sy, zx, zy, zeit, imBild, farbe = '#ffe14a') {
  const dx = zx - sx, dy = zy - sy, d = Math.hypot(dx, dy); if (d < 1) return;
  if (d > 3 * 32) {
    const nx = dx / d, ny = dy / d; const r = 54 + Math.sin(zeit * 5) * 3;
    c.save(); c.translate(sx + nx * r, sy - 26 + ny * r * 0.8); c.rotate(Math.atan2(ny, nx));
    pf(c, farbe, (k) => { k.moveTo(12, 0); k.lineTo(-6, -9); k.lineTo(-2, 0); k.lineTo(-6, 9); k.closePath(); }, 2.4); c.restore();
  }
  if (imBild) { c.save(); c.translate(zx, zy); c.globalAlpha = 0.55 + 0.3 * Math.sin(zeit * 4); c.strokeStyle = farbe; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 22 + Math.sin(zeit * 4) * 3, 9, 0, 0, 7); c.stroke();
    c.globalAlpha = 1; c.translate(0, -70 + Math.sin(zeit * 4) * 4); pf(c, farbe, (k) => { k.moveTo(0, 12); k.lineTo(-9, 0); k.lineTo(-4, 0); k.lineTo(-4, -10); k.lineTo(4, -10); k.lineTo(4, 0); k.lineTo(9, 0); k.closePath(); }, 2.4); c.restore(); }
}
