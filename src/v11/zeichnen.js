// Universal V11 · im Code gezeichnete Grafik (Canvas2D, Comic-Konturen): Figuren, Schiff, Planeten, Cockpit-Rahmen.
const INK = '#14121c';
function linie(ctx, w = 2.5) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
function form(ctx, fill, pfad, w) { ctx.beginPath(); pfad(); ctx.fillStyle = fill; ctx.fill(); linie(ctx, w); ctx.stroke(); }
import { FIGUR_VORLAGEN, istKleid } from './regeln.js';
const VORLAGE_ALT = { anzug: FIGUR_VORLAGEN.user_male, kleid: FIGUR_VORLAGEN.girlfriend_female };

/** Spielerfigur. x,y = Füße, s = Maßstab (1 ≈ 125 px), phase = Laufphase, dir = 1 rechts / -1 links. */
export function figur(ctx, f, x, y, s = 1, phase = 0, dir = 1, extras = {}) {
  if (typeof f === 'string') f = VORLAGE_ALT[f] || VORLAGE_ALT.anzug;
  const HAUT = f.haut, HAAR = f.haare.farbe, AUGE = f.augen.farbe, OBEN = f.farben.oben, UNTEN = f.farben.unten, AKZENT = f.farben.akzent, SCHUH = f.farben.schuhe;
  const locken = f.haare.stil !== 'zopf', krawatte = f.outfit.accessoire === 'krawatte';
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  const sw = Math.sin(phase) * 7, w = 2.5;
  const kleid = istKleid(f);
  // Beine
  const beinFarbe = kleid ? HAUT : UNTEN;
  form(ctx, beinFarbe, () => { ctx.rect(-11 + sw * 0.3, -42, 9, 40); }, w);
  form(ctx, beinFarbe, () => { ctx.rect(2 - sw * 0.3, -42, 9, 40); }, w);
  form(ctx, SCHUH, () => { ctx.ellipse(-6 + sw * 0.3, -2, 8, 4, 0, 0, Math.PI * 2); }, w);
  form(ctx, SCHUH, () => { ctx.ellipse(7 - sw * 0.3, -2, 8, 4, 0, 0, Math.PI * 2); }, w);
  // hinterer Arm
  arm(ctx, kleid, -sw, w, HAUT, OBEN);
  if (kleid) {
    form(ctx, OBEN, () => { ctx.moveTo(-14, -96); ctx.lineTo(14, -96); ctx.lineTo(24, -34); ctx.quadraticCurveTo(0, -28, -24, -34); ctx.closePath(); }, w);
    form(ctx, HAUT, () => { ctx.moveTo(-8, -96); ctx.lineTo(8, -96); ctx.lineTo(0, -80); ctx.closePath(); }, 1.5); // V-Ausschnitt
    ctx.strokeStyle = 'rgba(20,18,28,.25)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, -60); ctx.lineTo(-10, -36); ctx.moveTo(6, -60); ctx.lineTo(10, -36); ctx.stroke();
  } else {
    form(ctx, OBEN, () => { ctx.moveTo(-15, -97); ctx.lineTo(15, -97); ctx.lineTo(14, -44); ctx.lineTo(-14, -44); ctx.closePath(); }, w);
    form(ctx, '#ffffff', () => { ctx.moveTo(-7, -97); ctx.lineTo(7, -97); ctx.lineTo(0, -72); ctx.closePath(); }, 1.5); // Hemd
    if (krawatte) form(ctx, AKZENT, () => { ctx.moveTo(-2.5, -95); ctx.lineTo(2.5, -95); ctx.lineTo(3.5, -74); ctx.lineTo(0, -69); ctx.lineTo(-3.5, -74); ctx.closePath(); }, 1.2); // Krawatte
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-7, -97); ctx.lineTo(-3, -62); ctx.moveTo(7, -97); ctx.lineTo(3, -62); ctx.stroke();
  }
  if (extras.blaster) form(ctx, '#555c6b', () => { ctx.rect(10, -50, 8, 12); }, 1.5);
  arm(ctx, kleid, sw, w, HAUT, OBEN);
  // Hals + Kopf
  form(ctx, HAUT, () => { ctx.rect(-4, -104, 8, 9); }, 2);
  if (!locken) form(ctx, HAAR, () => { ctx.ellipse(-17, -112, 6, 10, 0.5, 0, Math.PI * 2); }, w); // Zopf hinten
  if (locken) { ctx.fillStyle = HAAR; linie(ctx, 2); for (const [cx, cy, r] of [[-16, -104, 7], [-17, -94, 6], [15, -104, 7], [16, -94, 6], [-14, -116, 8], [14, -116, 8]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  form(ctx, HAUT, () => { ctx.arc(0, -116, 15, 0, Math.PI * 2); }, w);
  if (locken) { ctx.fillStyle = HAAR; linie(ctx, 2); for (const [cx, cy, r] of [[-10, -128, 7], [0, -131, 7], [10, -128, 7], [-14, -121, 5], [14, -121, 5]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  else { form(ctx, HAAR, () => { ctx.moveTo(-16, -114); ctx.quadraticCurveTo(-15, -134, 0, -133); ctx.quadraticCurveTo(15, -134, 16, -116); ctx.quadraticCurveTo(6, -124, -6, -122); ctx.quadraticCurveTo(-12, -120, -16, -114); ctx.closePath(); }, w);
    if (!locken) form(ctx, AKZENT, () => { ctx.rect(-17, -118, 4, 6); }, 1); }
  // Augen blau
  for (const ex of [-5, 6]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, -116, 3.4, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = AUGE; ctx.beginPath(); ctx.arc(ex + 0.8, -116, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + 1, -116, 1, 0, Math.PI * 2); ctx.fill(); }
  linie(ctx, 1.8); ctx.beginPath(); ctx.arc(1, -108, 4, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}
function arm(ctx, kleid, sw, w, HAUT, OBEN) {
  ctx.save(); ctx.translate(0, -94); ctx.rotate(sw * 0.03);
  if (kleid) { form(ctx, HAUT, () => { ctx.rect(-4, 0, 8, 44); }, 2); form(ctx, 'rgba(255,255,255,.55)', () => { ctx.rect(-6, 0, 12, 42); }, 1.5); }
  else form(ctx, OBEN, () => { ctx.rect(-5, 0, 10, 42); }, w);
  if (!kleid) form(ctx, '#fff', () => { ctx.rect(-4, 40, 8, 3); }, 1);
  form(ctx, HAUT, () => { ctx.arc(0, 47, 5, 0, Math.PI * 2); }, 2);
  ctx.restore();
}

/** Siva als Holo-Begleiterin (Kugel mit Namensschild). */
export function sivaHolo(ctx, x, y, t, s = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 4); ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22); g.addColorStop(0, '#e9fbff'); g.addColorStop(1, 'rgba(90,200,255,.25)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); linie(ctx, 2); ctx.strokeStyle = '#3aa8e0'; ctx.stroke();
  ctx.fillStyle = '#14121c'; ctx.beginPath(); ctx.arc(-6, -2, 2.4, 0, 7); ctx.arc(6, -2, 2.4, 0, 7); ctx.fill();
  ctx.font = '700 12px Philosopher, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#bfefff'; ctx.fillText('Siva', 0, 36);
  ctx.restore();
}

/** Raumschiff von oben. w = Winkel, schub = Flamme. */
export function schiff(ctx, x, y, w, schub, t, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(w + Math.PI / 2); ctx.scale(s, s);
  if (schub) { ctx.fillStyle = Math.sin(t * 40) > 0 ? '#ffd54a' : '#ff8a3d'; ctx.beginPath(); ctx.moveTo(-8, 22); ctx.lineTo(0, 40 + Math.random() * 10); ctx.lineTo(8, 22); ctx.fill(); }
  form(ctx, '#c9cfdb', () => { ctx.moveTo(0, -30); ctx.lineTo(12, 0); ctx.lineTo(26, 16); ctx.lineTo(10, 22); ctx.lineTo(-10, 22); ctx.lineTo(-26, 16); ctx.lineTo(-12, 0); ctx.closePath(); }, 2.5);
  form(ctx, '#d9534f', () => { ctx.moveTo(-26, 16); ctx.lineTo(-12, 4); ctx.lineTo(-12, 20); ctx.closePath(); }, 2);
  form(ctx, '#d9534f', () => { ctx.moveTo(26, 16); ctx.lineTo(12, 4); ctx.lineTo(12, 20); ctx.closePath(); }, 2);
  form(ctx, '#7fe0ff', () => { ctx.ellipse(0, -8, 5, 10, 0, 0, Math.PI * 2); }, 2);
  ctx.restore();
}

export function planetMalen(ctx, p, x, y, t, s = 1) {
  const r = p.r * s;
  if (p.ring) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 10 * s; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.45, 0, Math.PI, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, p.farbe); g.addColorStop(1, p.farbe2);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.12)';
  for (let i = 0; i < 4; i++) { ctx.fillRect(x - r, y - r * 0.6 + i * r * 0.4 + Math.sin(t * 0.3 + i) * 4 * s, r * 2, r * 0.12); }
  ctx.restore(); linie(ctx, 4 * s); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  if (p.ring) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 10 * s; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.45, 0, 0, Math.PI); ctx.stroke(); ctx.restore(); }
}

/** Cockpit-Rahmen: der Bildschirm ist immer das Fenster des Raumschiffs. Gibt das innere Fenster zurück. */
export function cockpitRahmen(ctx, W, H, t, nacht) {
  const k = Math.max(10, Math.min(W, H) * 0.03), oben = k + 26, unten = Math.max(k * 2.2, 34), rad = k * 2.2;
  const inner = { x: k, y: oben, w: W - 2 * k, h: H - oben - unten };
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.roundRect(inner.x, inner.y, inner.w, inner.h, rad); ctx.fillStyle = nacht ? '#262a3a' : '#3b4152'; ctx.fill('evenodd');
  linie(ctx, 4); ctx.beginPath(); ctx.roundRect(inner.x, inner.y, inner.w, inner.h, rad); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(inner.x - 4, inner.y - 4, inner.w + 8, inner.h + 8, rad + 4); ctx.stroke();
  // Streben in den Ecken
  ctx.fillStyle = nacht ? '#1d2030' : '#2c3140'; linie(ctx, 2.5);
  for (const [sx, sy] of [[inner.x, inner.y], [inner.x + inner.w, inner.y]]) { ctx.beginPath(); ctx.moveTo(sx, sy + rad * 2.4); ctx.lineTo(sx + (sx < W / 2 ? 1 : -1) * rad * 1.6, sy); ctx.lineTo(sx, sy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // Nieten
  ctx.fillStyle = '#8a91a3'; for (let x = k * 3; x < W - k * 2; x += Math.max(60, W / 14)) { ctx.beginPath(); ctx.arc(x, oben - k * 0.45, 2.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, H - unten * 0.5, 2.2, 0, 7); ctx.fill(); }
  // Konsole unten mit Lämpchen
  const lamp = ['#53e07a', '#ffd54a', '#ff6b6b', '#6bc8ff'];
  for (let i = 0; i < 8; i++) { ctx.fillStyle = lamp[i % 4]; ctx.globalAlpha = 0.5 + 0.5 * Math.max(0, Math.sin(t * 2 + i * 1.7)); ctx.fillRect(W / 2 - 100 + i * 25, H - unten * 0.5 - 3, 12, 6); }
  ctx.globalAlpha = 1; ctx.restore();
  return inner;
}
