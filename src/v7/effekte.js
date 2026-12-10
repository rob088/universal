// V7 · Comic-Effekte der vier Elemente: Erdwand, Wasserwelle, Feuerstoß, Windstoß, dazu Partikel und Lautwörter.
// Nur Darstellung und Zeitablauf; was getroffen wird, entscheidet spiel.js mit regeln.js.
import { T } from './welt.js';
import { INK } from './zeichnen.js';
import { FIG } from './regeln.js';

const pf = (c, fill, bauen, lw = 2.2) => { c.beginPath(); bauen(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
export const LAUT = { erde: 'KRAWUMM!', wasser: 'PLATSCH!', feuer: 'FAUCH!', luft: 'WUSCH!', fels: 'KRACH!', feuerAus: 'ZISCH!', dornen: 'KNISTER!', laub: 'RASCHEL!', puff: 'PUFF!', schale: 'FLACKER!' };

export function createEffekte() {
  const liste = [];   // Element-Effekte (mit Lebensdauer)
  const teile = [];   // Partikel
  const worte = [];   // Lautwörter
  const boden = [];   // Spuren am Boden (Asche, Geröll), verblassen
  const api = {
    liste, teile, worte, boden,
    wand(x, y, nx, ny, dauer = 4) { const e = { typ: 'erde', x, y, nx, ny, t: 0, dauer, steine: [-1, 0, 1].map((i) => ({ x: x + -ny * i * 0.62 * T, y: y + nx * i * 0.62 * T, h: 0.85 + ((i + 2) % 3) * 0.12 })) }; liste.push(e); return e; },
    welle(x, y, dx, dy, weite) { const e = { typ: 'wasser', x0: x, y0: y, x, y, dx, dy, weite, weg: 0, t: 0, dauer: weite / (12 * T) + 0.25, aus: false, getroffen: new Set() }; liste.push(e); return e; },
    stoss(x, y, dx, dy, weite) { const e = { typ: 'feuer', x, y, dx, dy, weite, t: 0, dauer: 0.42 }; liste.push(e); return e; },
    boe(x, y, dx, dy, weite) { const e = { typ: 'luft', x, y, dx, dy, weite, t: 0, dauer: 0.5 }; liste.push(e); return e; },
    wort(text, x, y, farbe = '#ffe14a') {
      // gleiche Lautwörter kurz hintereinander nur einmal; andere nahe Wörter versetzt, damit sie sich nicht überdecken
      const nah = worte.filter((w) => w.t < 0.35 && Math.abs(w.x - x) < 110 && Math.abs(w.y - y) < 60);
      if (nah.some((w) => w.text === text)) return;
      if (nah.length) { y = Math.min(...nah.map((w) => w.y)) - 34; x += 18; }
      worte.push({ text, x, y, t: 0, dauer: 0.75, farbe, rot: (Math.random() - 0.5) * 0.4 });
    },
    partikel(art, x, y, n, dx = 0, dy = 0) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * T * (art === 'blatt' ? 3 : 2.2);
        teile.push({ art, x, y, z: 4 + Math.random() * 10, vx: Math.cos(a) * v * 0.6 + dx * T * 4, vy: Math.sin(a) * v * 0.35 + dy * T * 4, vz: 60 + Math.random() * 90, t: 0, dauer: 0.7 + Math.random() * 0.6, r: Math.random() * 6 });
      }
    },
    /** Treffer-Ring (V7-Ausbau: kräftigere Wirkung). */
    ring(x, y, farbe = '#fff3a0', gross = 1) { liste.push({ typ: 'ring', x, y, farbe, gross, t: 0, dauer: 0.38 }); },
    /** Kleine Staubwolke an den Füßen beim Laufen. */
    staub(x, y) { teile.push({ art: 'staub', x: x + (Math.random() - 0.5) * 8, y, z: 2, vx: (Math.random() - 0.5) * 20, vy: -4, vz: 20, t: 0, dauer: 0.45, r: 0 }); },
    spur(art, x, y) { boden.push({ art, x, y, t: 0, dauer: art === 'asche' ? 25 : 12 }); },
    update(dt) {
      for (const e of liste) { e.t += dt; if (e.typ === 'wasser' && !e.aus) { const s = 12 * T * dt; e.weg = Math.min(e.weite, e.weg + s); e.x = e.x0 + e.dx * e.weg; e.y = e.y0 + e.dy * e.weg; } }
      for (let i = liste.length - 1; i >= 0; i--) if (liste[i].t >= liste[i].dauer) liste.splice(i, 1);
      for (const p of teile) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= 320 * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vx *= 0.96; p.vy *= 0.96; }
      for (let i = teile.length - 1; i >= 0; i--) if (teile[i].t >= teile[i].dauer) teile.splice(i, 1);
      for (const w of worte) w.t += dt; for (let i = worte.length - 1; i >= 0; i--) if (worte[i].t >= worte[i].dauer) worte.splice(i, 1);
      for (const b of boden) b.t += dt; for (let i = boden.length - 1; i >= 0; i--) if (boden[i].t >= boden[i].dauer) boden.splice(i, 1);
    },
    /** Erdwand-Steine als y-sortierbare Einträge. */
    sortierbar() { const l = []; for (const e of liste) if (e.typ === 'erde') for (const s of e.steine) l.push({ y: s.y, zeichne: (c) => stein(c, s, e) }); return l; },
    zeichneBoden(c) {
      for (const b of boden) { const a = Math.min(1, (b.dauer - b.t) / 2); c.globalAlpha = a; if (b.art === 'asche') { c.fillStyle = '#4a3a3a'; c.beginPath(); c.ellipse(b.x, b.y - 4, 14, 6, 0, 0, 7); c.fill(); } else if (b.art === 'geroell') { c.fillStyle = '#8a8a92'; for (const [x, y] of [[-8, -2], [5, -4], [0, 2], [9, 1], [-3, -6]]) { c.beginPath(); c.arc(b.x + x, b.y + y, 3, 0, 7); c.fill(); } } else if (b.art === 'nass') { c.fillStyle = 'rgba(40,110,190,.35)'; c.beginPath(); c.ellipse(b.x, b.y - 4, 16, 7, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
      for (const e of liste) if (e.typ === 'wasser') welle(c, e);
    },
    zeichneOben(c) {
      for (const e of liste) { if (e.typ === 'feuer') feuer(c, e); else if (e.typ === 'luft') luft(c, e); else if (e.typ === 'ring') ring(c, e); }
      for (const p of teile) teil(c, p);
      for (const w of worte) wort(c, w);
    },
    leeren() { liste.length = teile.length = worte.length = boden.length = 0; },
  };
  return api;
}

function stein(c, s, e) {
  const auf = Math.min(1, e.t / 0.14), ab = Math.max(0, Math.min(1, (e.dauer - e.t) / 0.3));
  const h = 30 * s.h * auf * ab; if (h < 1) return;
  c.save(); c.translate(s.x, s.y);
  c.fillStyle = 'rgba(20,20,10,.25)'; c.beginPath(); c.ellipse(0, 0, 13, 5, 0, 0, 7); c.fill();
  pf(c, FIG.elemente.erde.farbe, (k) => { k.moveTo(-12, 0); k.lineTo(-13, -h * 0.7); k.lineTo(-7, -h); k.lineTo(7, -h - 2); k.lineTo(13, -h * 0.75); k.lineTo(12, 0); k.closePath(); }, 2.4);
  c.save(); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-13, -h * 0.7); c.lineTo(-7, -h); c.lineTo(7, -h - 2); c.lineTo(13, -h * 0.75); c.lineTo(12, 0); c.closePath(); c.clip(); c.fillStyle = '#8a5a2a'; c.fillRect(2, -h - 4, 14, h + 6); c.fillStyle = FIG.elemente.erde.hell; c.fillRect(-12, -h - 4, 24, 5); c.restore();
  pf(c, null, (k) => { k.moveTo(-3, -h + 4); k.lineTo(0, -h * 0.5); k.lineTo(-4, -4); }, 1.4);
  c.restore();
}
function welle(c, e) {
  const fade = Math.min(1, (e.dauer - e.t) / 0.25); c.save(); c.globalAlpha = fade;
  c.translate(e.x, e.y); c.rotate(Math.atan2(e.dy, e.dx));
  const L = Math.min(e.weg, 2.2 * T); // Schweif
  pf(c, FIG.elemente.wasser.farbe, (k) => { k.moveTo(-L, -9); k.quadraticCurveTo(-L * 0.4, -16, 6, -18); k.quadraticCurveTo(22, -16, 18, 0); k.quadraticCurveTo(22, 16, 6, 18); k.quadraticCurveTo(-L * 0.4, 16, -L, 9); k.closePath(); }, 2.6);
  pf(c, FIG.elemente.wasser.hell, (k) => { k.moveTo(-L * 0.7, -5); k.quadraticCurveTo(-L * 0.2, -10, 6, -11); k.quadraticCurveTo(14, -8, 10, -2); k.quadraticCurveTo(-L * 0.2, -4, -L * 0.7, -5); k.closePath(); }, 0);
  c.fillStyle = '#ffffff'; for (const [x, y] of [[16, -10], [20, 4], [12, 12], [-L * 0.5, 10], [-L * 0.3, -12]]) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); }
  c.restore();
}
function feuer(c, e) {
  const p = e.t / e.dauer; const a = Math.atan2(e.dy, e.dx);
  c.save(); c.translate(e.x, e.y - 14); c.rotate(a); c.globalAlpha = 1 - Math.max(0, p - 0.6) / 0.4;
  const R = e.weite * Math.min(1, p * 2.5);
  for (let i = 0; i < 5; i++) {
    const w = (i - 2) * 0.16, r = R * (0.75 + ((i * 37) % 5) * 0.06);
    c.save(); c.rotate(w);
    pf(c, FIG.elemente.feuer.farbe, (k) => { k.moveTo(6, 0); k.quadraticCurveTo(r * 0.5, -r * 0.22, r, 0); k.quadraticCurveTo(r * 0.5, r * 0.22, 6, 0); k.closePath(); }, 2.2);
    pf(c, FIG.elemente.feuer.hell, (k) => { k.moveTo(10, 0); k.quadraticCurveTo(r * 0.45, -r * 0.1, r * 0.8, 0); k.quadraticCurveTo(r * 0.45, r * 0.1, 10, 0); k.closePath(); }, 0);
    c.restore();
  }
  c.restore();
}
function luft(c, e) {
  const p = e.t / e.dauer; const a = Math.atan2(e.dy, e.dx);
  c.save(); c.translate(e.x, e.y - 16); c.rotate(a); c.globalAlpha = 1 - p * 0.8;
  const R = e.weite * Math.min(1, p * 1.6);
  c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const y = i * 9 * (0.5 + p), x0 = R * 0.15 + Math.abs(i) * 6, x1 = R;
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + (i % 2 ? 8 : -8), x1, y + i * 4); c.stroke();
    c.strokeStyle = FIG.elemente.luft.hell; c.lineWidth = 3; c.stroke();
  }
  for (const s of [0.45, 0.8]) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(R * s, 0, 9 + 4 * s, p * 9, p * 9 + 4.2); c.stroke(); c.strokeStyle = FIG.elemente.luft.hell; c.lineWidth = 2.2; c.stroke(); }
  c.restore();
}
function ring(c, e) {
  const p = e.t / e.dauer; const r = (10 + p * 34) * e.gross;
  c.save(); c.globalAlpha = 1 - p; c.translate(e.x, e.y - 12);
  c.lineWidth = 6 * (1 - p) + 1; c.strokeStyle = INK; c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0, 0, 7); c.stroke();
  c.lineWidth = 3 * (1 - p) + 0.5; c.strokeStyle = e.farbe; c.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.5); c.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.75); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); }
  c.restore();
}
function teil(c, p) {
  const a = 1 - p.t / p.dauer; c.save(); c.globalAlpha = Math.min(1, a * 1.5); c.translate(p.x, p.y - p.z); c.rotate(p.r + p.t * 8);
  if (p.art === 'stein') pf(c, '#9a9aa2', (k) => { k.moveTo(-4, -3); k.lineTo(4, -4); k.lineTo(5, 3); k.lineTo(-3, 4); k.closePath(); }, 1.4);
  else if (p.art === 'blatt') pf(c, ['#e0862e', '#f0b03a', '#c8502a'][Math.floor(p.r) % 3], (k) => k.ellipse(0, 0, 5, 2.6, 0, 0, 7), 1.2);
  else if (p.art === 'rauch') { c.globalAlpha *= 0.6; pf(c, '#d8d8dc', (k) => k.arc(0, 0, 6 + p.t * 14, 0, 7), 1.4); }
  else if (p.art === 'funke') pf(c, '#ffd25a', (k) => k.arc(0, 0, 2.4, 0, 7), 1);
  else if (p.art === 'tropfen') pf(c, '#9fd8ff', (k) => k.arc(0, 0, 2.6, 0, 7), 1);
  else if (p.art === 'staub') { c.globalAlpha *= 0.55; pf(c, '#efe6d2', (k) => k.arc(0, 0, 3 + p.t * 10, 0, 7), 1); }
  else if (p.art === 'stern') pf(c, '#fff3a0', (k) => { for (let i = 0; i < 8; i++) { const r = i % 2 ? 2 : 5; const w = (i * Math.PI) / 4; k.lineTo(Math.cos(w) * r, Math.sin(w) * r); } k.closePath(); }, 1.2);
  c.restore();
}
function wort(c, w) {
  const p = w.t / w.dauer; const s = p < 0.15 ? 0.6 + (p / 0.15) * 0.6 : 1.2 - (p - 0.15) * 0.25;
  c.save(); c.translate(w.x, w.y - 40 - p * 18); c.rotate(w.rot); c.scale(s, s); c.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
  c.font = '900 20px "Arial Black", Impact, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(w.text, 0, 0); c.fillStyle = w.farbe; c.fillText(w.text, 0, 0);
  c.restore();
}
