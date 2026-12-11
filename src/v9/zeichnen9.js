// V9 · Zeichnungen im Code (Canvas2D, Comic-Stil wie V7): Rohstoffquellen, Reisesteine, Siedlungsherz, Gebäude je Epoche,
// Helfer (Sammler, Wächter, Bogenschützen), Händler und Bauplatz-Markierungen. Keine Bilddateien.
import { INK } from '../v7/zeichnen.js';

const pf = (c, fill, bauen, lw = 2.2) => { c.beginPath(); bauen(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
const rr = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const schatten = (c, rx, ry = rx * 0.38) => { c.fillStyle = 'rgba(20,30,20,.22)'; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill(); };

export const ARTEN9 = new Set(['beerenbusch', 'steinhaufen', 'kristall', 'reisestein']);
/** Rahmen [breite, höhe, fußX, fußY] in Welt-Einheiten. */
export function rahmen9(o) {
  if (o.art === 'reisestein') return [64, 96, 32, 86];
  if (o.art === 'kristall') return [56, 70, 28, 62];
  return [60, 52, 30, 44];
}
/** Objekt zeichnen (Fußpunkt 0,0). o.zustand 'leer' = abgeerntet. */
export function zeichneObjekt9(c, o) {
  const leer = o.zustand === 'leer';
  switch (o.art) {
    case 'beerenbusch': schatten(c, 15); pf(c, leer ? '#7a9a5a' : '#4f9c3e', (k) => { for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; const r = i % 2 ? 13 : 16; k.lineTo(Math.cos(a) * r * 1.1, -10 + Math.sin(a) * r); } k.closePath(); });
      if (!leer) for (const [x, y] of [[-8, -14], [-1, -20], [6, -12], [9, -19], [-5, -6], [2, -9]]) pf(c, '#d8324a', (k) => k.arc(x, y, 3.2, 0, 7), 1.4); break;
    case 'steinhaufen': schatten(c, 18);
      for (const [x, y, r, f] of (leer ? [[-6, -5, 6, '#9a9aa2'], [6, -4, 5, '#8a8a92']] : [[-10, -6, 8, '#a8a8b0'], [8, -6, 8, '#9a9aa2'], [0, -15, 8, '#b8b8c0'], [-2, -4, 6, '#8a8a92']])) pf(c, f, (k) => { k.moveTo(x - r, y + r * 0.6); k.lineTo(x - r * 0.8, y - r * 0.5); k.lineTo(x, y - r); k.lineTo(x + r, y - r * 0.4); k.lineTo(x + r, y + r * 0.6); k.closePath(); }, 2); break;
    case 'kristall': schatten(c, 14);
      for (const [x, h, w, f] of (leer ? [[0, 14, 6, '#8ab8d8']] : [[-9, 26, 7, '#6ad0ff'], [7, 32, 8, '#9ae4ff'], [0, 44, 9, '#4ab8f0'], [13, 18, 5, '#bdf0ff']])) {
        pf(c, f, (k) => { k.moveTo(x - w, 0); k.lineTo(x - w, -h * 0.7); k.lineTo(x, -h); k.lineTo(x + w, -h * 0.7); k.lineTo(x + w, 0); k.closePath(); }, 2);
        c.save(); c.globalAlpha = 0.6; pf(c, '#ffffff', (k) => { k.moveTo(x - w * 0.5, -h * 0.65); k.lineTo(x, -h * 0.9); k.lineTo(x - w * 0.1, -h * 0.4); k.closePath(); }, 0); c.restore();
      } break;
    case 'reisestein': schatten(c, 22, 8);
      pf(c, '#8a8a9a', (k) => { k.ellipse(0, -4, 22, 8, 0, 0, 7); });
      pf(c, o.aktiv ? '#cfe8ff' : '#b8b8c4', (k) => { k.moveTo(-12, -4); k.lineTo(-14, -52); k.quadraticCurveTo(0, -78, 14, -52); k.lineTo(12, -4); k.closePath(); });
      pf(c, o.aktiv ? '#4ab8f0' : '#8a8aa0', (k) => { k.moveTo(0, -56); k.lineTo(6, -42); k.lineTo(0, -28); k.lineTo(-6, -42); k.closePath(); }, 1.8);
      break;
  }
}

// ---------- Gebäude ----------
/** Stil je Epoche: Wand, Dach, Holz, Akzent. */
const STIL = {
  urzeit: { wand: '#b98a5a', dach: '#d8b860', holz: '#7a4e2a', akzent: '#e8d8a0', form: 'rund' },
  antike: { wand: '#f5f1e7', dach: '#c8603a', holz: '#a08060', akzent: '#ece4d2', form: 'saeulen' },
  mittelalter: { wand: '#efe0c0', dach: '#4a5a7a', holz: '#6a4428', akzent: '#c8402e', form: 'fachwerk' },
  moderne: { wand: '#d8e4ec', dach: '#5a6a78', holz: '#3a4a58', akzent: '#4ab8f0', form: 'flach' },
};
export const GEB_GROESSE = 3 * 32; // ein Bauplatz = 3×3 Kacheln
const cache = new Map();
/** Vorgerendertes Gebäude-Bild (Canvas) je Typ/Epoche/Stufe/Skala; Fußpunkt unten Mitte. */
export function gebaeudeBild(typ, epoche, stufe, skala) {
  const key = typ + epoche + stufe + skala; let e = cache.get(key); if (e) return e;
  const W = 130, H = typ === 'turm' ? 210 : 170, fx = W / 2, fy = H - 8;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W * skala); cv.height = Math.ceil(H * skala);
  const c = cv.getContext('2d'); c.scale(skala, skala); c.translate(fx, fy); c.lineJoin = 'round'; c.lineCap = 'round';
  zeichneGebaeude(c, typ, epoche, stufe); e = { c: cv, ox: fx * skala, oy: fy * skala }; cache.set(key, e); if (cache.size > 80) cache.delete(cache.keys().next().value); return e;
}
export function zeichneGebaeude(c, typ, epoche, stufe = 1) {
  const s = STIL[epoche] || STIL.urzeit; const b = 76, hh = 46 + stufe * 6;
  schatten(c, 52, 14);
  if (typ === 'herz') {
    pf(c, '#cfc6b4', (k) => k.ellipse(0, -8, 44, 16, 0, 0, 7)); pf(c, s.akzent, (k) => rr(k, -20, -70, 40, 62, 6)); pf(c, '#ffcf3f', (k) => { k.moveTo(0, -112); k.lineTo(14, -84); k.lineTo(0, -70); k.lineTo(-14, -84); k.closePath(); });
    pf(c, s.holz, (k) => rr(k, -3, -132, 6, 64, 2)); pf(c, '#e8432e', (k) => { k.moveTo(3, -130); k.lineTo(34, -122); k.lineTo(3, -112); k.closePath(); }, 2); return;
  }
  if (typ === 'turm') {
    const th = 120 + stufe * 14;
    pf(c, s.wand, (k) => { k.moveTo(-24, 0); k.lineTo(-20, -th); k.lineTo(20, -th); k.lineTo(24, 0); k.closePath(); });
    if (s.form === 'fachwerk' || s.form === 'rund') { c.save(); c.globalAlpha = 0.5; pf(c, null, (k) => { for (let y = -20; y > -th; y -= 22) { k.moveTo(-22, y); k.lineTo(22, y); } }, 1.6); c.restore(); }
    pf(c, s.akzent, (k) => rr(k, -28, -th - 14, 56, 16, 3)); for (const x of [-26, -12, 2, 16]) pf(c, s.wand, (k) => rr(k, x, -th - 26, 10, 12, 1.5), 1.8);
    pf(c, '#2a2430', (k) => rr(k, -6, -th + 20, 12, 18, 5)); pf(c, s.holz, (k) => rr(k, -9, -26, 18, 26, 4));
    pf(c, s.holz, (k) => rr(k, -2, -th - 60, 4, 36, 1)); pf(c, '#4ad07a', (k) => { k.moveTo(2, -th - 58); k.lineTo(26, -th - 50); k.lineTo(2, -th - 42); k.closePath(); }, 1.8);
    sterne(c, stufe, -th - 72); return;
  }
  // Grundkörper
  if (s.form === 'rund') { pf(c, s.wand, (k) => { k.moveTo(-b / 2, 0); k.lineTo(-b / 2, -hh + 10); k.quadraticCurveTo(0, -hh - 4, b / 2, -hh + 10); k.lineTo(b / 2, 0); k.closePath(); });
    pf(c, s.dach, (k) => { k.moveTo(-b / 2 - 10, -hh + 12); k.quadraticCurveTo(0, -hh - 70, b / 2 + 10, -hh + 12); k.closePath(); }); c.save(); c.globalAlpha = 0.35; pf(c, null, (k) => { for (let i = -3; i <= 3; i++) { k.moveTo(i * 9, -hh - 20); k.lineTo(i * 13, -hh + 10); } }, 1.4); c.restore(); }
  else if (s.form === 'saeulen') { pf(c, s.wand, (k) => rr(k, -b / 2, -hh, b, hh, 2)); for (const x of [-b / 2 + 4, -b / 2 + 22, b / 2 - 30, b / 2 - 12]) pf(c, '#fbf8f0', (k) => rr(k, x, -hh + 4, 8, hh - 4, 1.5), 1.6);
    pf(c, s.akzent, (k) => rr(k, -b / 2 - 6, -hh - 8, b + 12, 10, 2)); pf(c, s.dach, (k) => { k.moveTo(-b / 2 - 8, -hh - 8); k.lineTo(0, -hh - 38); k.lineTo(b / 2 + 8, -hh - 8); k.closePath(); }); }
  else if (s.form === 'fachwerk') { pf(c, s.wand, (k) => rr(k, -b / 2, -hh, b, hh, 2)); pf(c, null, (k) => { k.moveTo(-b / 2, -hh / 2); k.lineTo(b / 2, -hh / 2); k.moveTo(-b / 2 + 8, -hh); k.lineTo(-b / 2 + 26, -hh / 2); k.moveTo(b / 2 - 8, -hh); k.lineTo(b / 2 - 26, -hh / 2); k.moveTo(-14, -hh); k.lineTo(-14, 0); k.moveTo(14, -hh); k.lineTo(14, 0); }, 2.6);
    pf(c, s.dach, (k) => { k.moveTo(-b / 2 - 10, -hh); k.lineTo(-b / 2 + 14, -hh - 52); k.lineTo(b / 2 - 14, -hh - 52); k.lineTo(b / 2 + 10, -hh); k.closePath(); }); }
  else { pf(c, s.wand, (k) => rr(k, -b / 2, -hh - 10, b, hh + 10, 3)); pf(c, s.dach, (k) => rr(k, -b / 2 - 4, -hh - 18, b + 8, 10, 2));
    for (const x of [-b / 2 + 8, -b / 2 + 30, b / 2 - 26]) pf(c, '#9fd8ff', (k) => rr(k, x, -hh + 2, 18, 18, 2), 1.6);
    pf(c, '#2a3a58', (k) => { k.moveTo(-b / 2 + 4, -hh - 18); k.lineTo(-b / 2 + 14, -hh - 32); k.lineTo(-2, -hh - 32); k.lineTo(-12, -hh - 18); k.closePath(); }, 1.6); }
  // Typ-Zeichen
  if (typ === 'haus') { pf(c, s.holz, (k) => rr(k, -9, -28, 18, 28, 4)); pf(c, '#9fd8ff', (k) => rr(k, 14, -hh + 14, 14, 12, 2), 1.6); if (s.form !== 'flach') pf(c, '#7a7a84', (k) => rr(k, 16, -hh - 40, 8, 22, 1)); }
  if (typ === 'lager') { for (const [x, y] of [[-30, -16], [-16, -16], [-23, -30]]) { pf(c, '#c89a5a', (k) => rr(k, x, y, 14, 14, 1.5), 1.8); pf(c, null, (k) => { k.moveTo(x, y); k.lineTo(x + 14, y + 14); }, 1.2); } pf(c, s.holz, (k) => rr(k, 4, -34, 26, 34, 3)); }
  if (typ === 'werkstatt') { pf(c, s.holz, (k) => rr(k, -10, -30, 20, 30, 3)); c.save(); c.translate(26, -hh + 18); pf(c, '#9a9aa2', (k) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); k.lineTo(Math.cos(a + 0.4) * 7, Math.sin(a + 0.4) * 7); } k.closePath(); }, 1.6); pf(c, s.wand, (k) => k.arc(0, 0, 3, 0, 7), 1.2); c.restore(); }
  if (typ === 'tempel') { pf(c, '#ffcf3f', (k) => k.arc(0, -hh - 22, 9, 0, 7), 2); pf(c, s.holz, (k) => { k.moveTo(-10, 0); k.lineTo(-10, -20); k.quadraticCurveTo(0, -32, 10, -20); k.lineTo(10, 0); k.closePath(); }); }
  sterne(c, stufe, -hh - 64);
}
function sterne(c, n, y) { for (let i = 0; i < n; i++) pf(c, '#ffe14a', (k) => { const x = (i - (n - 1) / 2) * 16; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j / 10) * Math.PI * 2; const r = j % 2 ? 3 : 7; k.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } k.closePath(); }, 1.4); }

// ---------- Helfer ----------
const KLEID = { sammler: '#5cb04a', waechter: '#3a7ad8', schuetze: '#e8603a', haendler: '#a05ad0' };
const HUT = { urzeit: '#8a5a32', antike: '#e8c84a', mittelalter: '#7a7a84', moderne: '#f0f0f4' };
/** Helfer im Weltursprung (Fußpunkt). e: { typ, t, laeuft, fx, last?, ruht?, schlagT? } */
export function zeichneHelfer(c, e, epoche, zeit) {
  const sch = e.laeuft ? Math.sin(zeit * 14 + e.t) * 3 : 0; const kl = KLEID[e.typ] || '#888';
  c.save(); if (e.ruht) c.globalAlpha = 0.5;
  schatten(c, 9, 3.4);
  pf(c, '#3a2a20', (k) => { k.moveTo(-4, -10); k.lineTo(-4 - sch * 0.6, 0); k.moveTo(4, -10); k.lineTo(4 + sch * 0.6, 0); }, 3);
  pf(c, kl, (k) => rr(k, -8, -28, 16, 19, 5), 2);
  pf(c, '#f2c8a0', (k) => k.arc(0, -35, 7.5, 0, 7), 2);
  c.fillStyle = INK; c.beginPath(); c.arc(-2.6 + (e.fx || 0) * 2, -36, 1.2, 0, 7); c.arc(2.6 + (e.fx || 0) * 2, -36, 1.2, 0, 7); c.fill();
  // Kopfbedeckung je Epoche
  const hut = HUT[epoche] || HUT.urzeit;
  if (e.typ === 'waechter') pf(c, epoche === 'urzeit' ? '#8a5a32' : '#b8b8c4', (k) => { k.moveTo(-8, -37); k.quadraticCurveTo(0, -50, 8, -37); k.closePath(); }, 1.8);
  else pf(c, hut, (k) => { k.moveTo(-9, -38); k.quadraticCurveTo(0, -47, 9, -38); k.closePath(); }, 1.6);
  if (epoche === 'antike' && e.typ === 'waechter') pf(c, '#e8432e', (k) => { k.moveTo(-1, -46); k.quadraticCurveTo(4, -54, 9, -46); }, 3);
  // Werkzeug je Typ
  const d = (e.fx || 0) < 0 ? -1 : 1;
  if (e.typ === 'sammler') { pf(c, '#c89a5a', (k) => rr(k, d * 6, -24, 10 * d, 10, 2), 1.6); if (e.last) pf(c, e.last === 'holz' ? '#8a5a32' : e.last === 'stein' ? '#a8a8b0' : e.last === 'kristall' ? '#6ad0ff' : '#d8324a', (k) => k.arc(d * 11, -27, 4, 0, 7), 1.2); }
  if (e.typ === 'waechter') { pf(c, '#d8d0b0', (k) => { k.ellipse(-d * 9, -20, 5, 8, 0, 0, 7); }, 1.8); const sw = e.schlagT > 0 ? -1.2 : 0; c.save(); c.translate(d * 9, -22); c.rotate(d * (0.5 + sw)); pf(c, '#e8e8f0', (k) => rr(k, -1.5, -18, 3, 18, 1), 1.4); c.restore(); }
  if (e.typ === 'schuetze') { pf(c, null, (k) => { k.arc(d * 10, -22, 10, -1.2, 1.2); }, 2.2); pf(c, null, (k) => { k.moveTo(d * 10 + Math.cos(-1.2) * 10 * d, -22 + Math.sin(-1.2) * 10); k.lineTo(d * 10 + Math.cos(1.2) * 10 * d, -22 + Math.sin(1.2) * 10); }, 1); }
  if (e.typ === 'haendler') { pf(c, '#c89a5a', (k) => rr(k, -d * 18, -30, 12, 18, 2), 1.8); pf(c, '#a05ad0', (k) => { k.moveTo(-10, -39); k.lineTo(0, -54); k.lineTo(10, -39); k.closePath(); }, 1.6); }
  if (e.ruht) { c.fillStyle = '#fff'; c.font = '700 12px Philosopher, serif'; c.fillText('z', 8, -48 - Math.sin(zeit * 3) * 3); c.fillText('z', 14, -56 - Math.sin(zeit * 3 + 1) * 3); }
  c.restore();
  if (e.leben != null && e.leben < e.max && !e.ruht) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 1.4; c.fillRect(-12, -60, 24, 4); c.strokeRect(-12, -60, 24, 4); c.fillStyle = '#4ad07a'; c.fillRect(-12, -60, 24 * Math.max(0, e.leben / e.max), 4); }
  if (e.gewaehlt) { c.strokeStyle = '#ffe14a'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, 0, 13, 5, 0, 0, 7); c.stroke(); }
}
/** Bauplatz-Markierung (gestrichelt, Kachel-Rechteck in Welt-Einheiten). */
export function zeichneBauplatz(c, p, T, hell) {
  c.save(); c.setLineDash([8, 6]); c.strokeStyle = hell ? 'rgba(255,225,74,.95)' : 'rgba(27,20,16,.45)'; c.lineWidth = hell ? 3 : 2;
  c.strokeRect(p.tx * T + 4, p.ty * T + 4, p.w * T - 8, p.h * T - 8); c.setLineDash([]);
  c.fillStyle = hell ? 'rgba(255,225,74,.18)' : 'rgba(255,255,255,.12)'; c.fillRect(p.tx * T + 4, p.ty * T + 4, p.w * T - 8, p.h * T - 8); c.restore();
}
