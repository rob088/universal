// V7 · Gelände und Objekte im Comic-Stil (Canvas2D): flache Farben, Tusche-Kanten, Raster-Punkte.
// Gelände wird in Blöcken (8×8 Kacheln) vorgerendert und zwischengespeichert; Objekte als vorgerenderte Bilder je Skala.
import { T, KACHEL } from './welt.js';
import { INK } from './zeichnen.js';
import { ARTEN9, rahmen9, zeichneObjekt9 } from '../v9/zeichnen9.js';

const FARBEN = {
  moderne: { [KACHEL.gras]: ['#8fd062', '#74b84c'], [KACHEL.wald]: ['#5f9e48', '#4d863a'], [KACHEL.moos]: ['#cdeb94', '#b2d878'], [KACHEL.weg]: ['#9ea0aa', '#888a94'],
    [KACHEL.platz]: ['#e6dac4', '#cfc1a8'], [KACHEL.wasser]: ['#3b9be2', '#2f86c8'], [KACHEL.sand]: ['#f2dea2', '#dcc483'], [KACHEL.steg]: ['#b97c4a', '#8f5a30'],
    [KACHEL.feld]: ['#ecd46a', '#c9ab45'], [KACHEL.huegel]: ['#7cc456', '#5e9e40'],
    // V9: Gebirge, Steppe und Schnee
    [KACHEL.trocken]: ['#cfc77e', '#b0a862'], [KACHEL.klippe]: ['#9a8a7a', '#776858'], [KACHEL.schnee]: ['#f4f8fc', '#d4e2ee'], [KACHEL.marmor]: ['#f0ece2', '#d8d2c4'], [KACHEL.treppe]: ['#e6dac4', '#cfc1a8'] },
  antike: { [KACHEL.trocken]: ['#d9c77e', '#c2ad62'], [KACHEL.sand]: ['#f4e2aa', '#dfc98a'], [KACHEL.wasser]: ['#2f9fd4', '#2286ba'], [KACHEL.weg]: ['#d8cdb4', '#bfb196'],
    [KACHEL.marmor]: ['#f5f1e7', '#ddd6c6'], [KACHEL.klippe]: ['#b39468', '#8f744e'], [KACHEL.treppe]: ['#ece4d2', '#cfc4ae'], [KACHEL.steg]: ['#b97c4a', '#8f5a30'],
    [KACHEL.feld]: ['#c99a66', '#a87a4a'], [KACHEL.huegel]: ['#cdb874', '#ae9a58'],
    // V9: Pinienwald, Wiesen und Schnee
    [KACHEL.gras]: ['#a8c86a', '#8aac50'], [KACHEL.wald]: ['#6a9a4a', '#527e38'], [KACHEL.moos]: ['#c8dc8a', '#aec270'], [KACHEL.schnee]: ['#f6f8fa', '#d8e2ea'], [KACHEL.platz]: ['#ece4d2', '#cfc4ae'] },
};
const gruppe = (k) => (k === KACHEL.wasser ? 'w' : k === KACHEL.klippe ? 'k' : [KACHEL.weg, KACHEL.platz, KACHEL.marmor, KACHEL.steg, KACHEL.treppe, KACHEL.moos, KACHEL.feld].includes(k) ? 'p' + k : 'n');
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

function kachel(c, welt, k, x, y, s) {
  const [f, d] = (FARBEN[welt] || FARBEN.moderne)[k] || ['#f0f', '#a0a'];
  const px = x * T, py = y * T, h = hash(x, y);
  c.fillStyle = f; c.fillRect(px, py, T + 0.6, T + 0.6);
  c.fillStyle = d; c.strokeStyle = d; c.lineWidth = 1.4;
  const r = (i) => ((h >>> (i * 3)) & 31) / 31;
  switch (k) {
    case KACHEL.gras: case KACHEL.wald: case KACHEL.trocken:
      for (let i = 0; i < 3; i++) { const gx = px + 4 + r(i) * 24, gy = py + 8 + r(i + 3) * 20; c.beginPath(); c.moveTo(gx - 3, gy); c.lineTo(gx - 1, gy - 5); c.lineTo(gx, gy); c.lineTo(gx + 2, gy - 6); c.lineTo(gx + 3, gy); c.stroke(); }
      if (k === KACHEL.wald) raster(c, px, py, 'rgba(20,40,10,.16)');
      break;
    case KACHEL.moos: for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(px + 4 + r(i) * 24, py + 4 + r(i + 4) * 24, 1.6, 0, 7); c.fill(); } break;
    case KACHEL.sand: for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(px + 3 + r(i) * 26, py + 3 + r(i + 5) * 26, 1, 0, 7); c.fill(); } break;
    case KACHEL.weg:
      if (welt === 'moderne') { if (h % 3 === 0) { c.beginPath(); c.arc(px + 8 + r(1) * 16, py + 8 + r(2) * 16, 2, 0, 7); c.fill(); } }
      else { c.globalAlpha = 0.6; c.strokeRect(px + 2, py + 2, 13, 13); c.strokeRect(px + 17, py + 2, 13, 13); c.strokeRect(px + 9, py + 17, 14, 13); c.globalAlpha = 1; }
      break;
    case KACHEL.platz: c.globalAlpha = 0.55; c.strokeRect(px + 1, py + 1, 15, 15); c.strokeRect(px + 16, py + 16, 15, 15); c.strokeRect(px + 16, py + 1, 15, 15); c.strokeRect(px + 1, py + 16, 15, 15); c.globalAlpha = 1; break;
    case KACHEL.marmor: c.globalAlpha = 0.5; c.strokeRect(px + 0.7, py + 0.7, T - 1.4, T - 1.4); if (h % 4 === 0) { c.beginPath(); c.moveTo(px + 6, py + 10); c.quadraticCurveTo(px + 14, py + 16, px + 24, py + 12); c.stroke(); } c.globalAlpha = 1; break;
    case KACHEL.wasser: raster(c, px, py, 'rgba(10,40,90,.14)'); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.6; if (h % 2) { const wx = px + 6 + r(1) * 14, wy = py + 10 + r(2) * 14; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 4, wy - 4, wx + 8, wy); c.quadraticCurveTo(wx + 12, wy + 4, wx + 16, wy); c.stroke(); } break;
    case KACHEL.klippe: c.fillStyle = d; c.fillRect(px, py + 18, T + 0.6, 14); c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px + 6 + r(1) * 8, py + 4); c.lineTo(px + 10 + r(2) * 6, py + 16); c.lineTo(px + 6 + r(3) * 10, py + 28); c.stroke(); break;
    case KACHEL.steg: c.strokeStyle = INK; c.lineWidth = 1.2; c.globalAlpha = 0.6; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px, py + i * 8); c.lineTo(px + T, py + i * 8); c.stroke(); } c.globalAlpha = 1; break;
    case KACHEL.feld: c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(px, py + 4 + i * 8); c.lineTo(px + T, py + 4 + i * 8); c.stroke(); } break; // Furchen
    case KACHEL.huegel: for (let i = 0; i < 2; i++) { const gx = px + 6 + r(i) * 20, gy = py + 10 + r(i + 2) * 16; c.beginPath(); c.moveTo(gx - 4, gy); c.quadraticCurveTo(gx, gy - 4, gx + 4, gy); c.stroke(); } break;
    case KACHEL.schnee: c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(px + 5 + r(i) * 22, py + 5 + r(i + 3) * 22, 1.8, 0, 7); c.fill(); } c.strokeStyle = d; for (let i = 0; i < 2; i++) { const gx = px + 6 + r(i + 5) * 20, gy = py + 10 + r(i + 7) * 16; c.beginPath(); c.moveTo(gx - 4, gy); c.quadraticCurveTo(gx, gy - 3, gx + 4, gy); c.stroke(); } break;
    case KACHEL.treppe: c.strokeStyle = INK; c.lineWidth = 1.4; c.globalAlpha = 0.7; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px, py + i * 8); c.lineTo(px + T, py + i * 8); c.stroke(); } c.globalAlpha = 1; break;
  }
}
function raster(c, px, py, farbe) { c.fillStyle = farbe; for (let yy = 4; yy < T; yy += 8) for (let xx = (yy / 8) % 2 ? 8 : 4; xx < T; xx += 8) { c.beginPath(); c.arc(px + xx, py + yy, 1.3, 0, 7); c.fill(); } }

/** Gelände-Blöcke mit Zwischenspeicher (LRU). */
export function createGelaende(w) {
  const CH = 8; const cache = new Map(); let skala = 0;
  function block(bx, by) {
    const key = bx + ',' + by; let e = cache.get(key);
    if (e) { cache.delete(key); cache.set(key, e); return e; }
    const px = Math.round(CH * T * skala);
    const c = document.createElement('canvas'); c.width = px; c.height = px; const x = c.getContext('2d');
    x.scale(skala, skala); x.translate(-bx * CH * T, -by * CH * T); x.lineJoin = 'round'; x.lineCap = 'round';
    const x0 = bx * CH, y0 = by * CH;
    for (let ty = y0; ty < y0 + CH && ty < w.h; ty++) for (let tx = x0; tx < x0 + CH && tx < w.w; tx++) kachel(x, w.id, w.karte[ty][tx], tx, ty, skala);
    // Kanten: Tusche zwischen Gruppen, Schaum am Wasser, Klippenkante
    for (let ty = y0; ty < y0 + CH && ty < w.h; ty++) for (let tx = x0; tx < x0 + CH && tx < w.w; tx++) {
      const k = w.karte[ty][tx], g = gruppe(k);
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue;
        const nk = w.karte[ny][nx], ng = gruppe(nk); if (ng === g) continue;
        const stark = g === 'w' || ng === 'w' || g === 'k' || ng === 'k';
        if (g === 'n' && ng[0] === 'p') continue; // Kante nur einmal zeichnen (vom Weg aus)
        if (g === 'w' && ng !== 'w') { // Schaum innen
          x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.4; x.beginPath(); kante(x, tx, ty, dx, dy, 4); x.stroke();
        }
        if (g === 'w' && ng !== 'w') continue;
        x.strokeStyle = INK; x.globalAlpha = stark ? 1 : 0.55; x.lineWidth = stark ? 2.6 : 1.6; x.beginPath(); kante(x, tx, ty, dx, dy, 0); x.stroke(); x.globalAlpha = 1;
      }
    }
    e = { c }; cache.set(key, e);
    while (cache.size > 48) cache.delete(cache.keys().next().value);
    return e;
  }
  function kante(x, tx, ty, dx, dy, ein) {
    const px = tx * T, py = ty * T;
    if (dx === 1) { x.moveTo(px + T - ein, py); x.lineTo(px + T - ein, py + T); }
    if (dx === -1) { x.moveTo(px + ein, py); x.lineTo(px + ein, py + T); }
    if (dy === 1) { x.moveTo(px, py + T - ein); x.lineTo(px + T, py + T - ein); }
    if (dy === -1) { x.moveTo(px, py + ein); x.lineTo(px + T, py + ein); }
  }
  return {
    CH,
    setSkala(s) { if (s !== skala) { skala = s; cache.clear(); } },
    /** Zeichnet die sichtbaren Blöcke. ctx ist in Bildschirm-Pixeln; kx,ky = linke obere Ecke der Kamera in Welt-Einheiten. */
    zeichne(ctx, kx, ky, bw, bh) {
      const bs = CH * T; const px = Math.round(bs * skala);
      const bx0 = Math.max(0, Math.floor(kx / bs)), by0 = Math.max(0, Math.floor(ky / bs));
      const bx1 = Math.min(Math.ceil(w.w / CH) - 1, Math.floor((kx + bw) / bs)), by1 = Math.min(Math.ceil(w.h / CH) - 1, Math.floor((ky + bh) / bs));
      for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
        ctx.drawImage(block(bx, by).c, Math.round((bx * bs - kx) * skala), Math.round((by * bs - ky) * skala), px, px);
      }
    },
    neu() { cache.clear(); },
    get anzahl() { return cache.size; },
  };
}

// ---------- Objekte ----------
function pf(c, fill, bauen, lw = 2.2) { c.beginPath(); bauen(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
const rr = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
function schatten(c, rx, ry = rx * 0.38) { c.fillStyle = 'rgba(20,30,20,.22)'; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill(); }
function krone(c, x, y, r, f, d) { pf(c, f, (k) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const rr2 = r * (i % 2 ? 0.92 : 1.05); k.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.86); } k.closePath(); }); c.save(); c.beginPath(); c.arc(x, y, r * 0.98, 0, 7); c.clip(); c.fillStyle = d; c.beginPath(); c.arc(x + r * 0.55, y + r * 0.45, r * 0.9, 0, 7); c.fill(); c.restore(); pf(c, null, (k) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const rr2 = r * (i % 2 ? 0.92 : 1.05); k.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.86); } k.closePath(); }); }

/** Rahmen je Art (Welt-Einheiten): [breite, höhe, fußX, fußY]. */
function rahmen(o) {
  if (ARTEN9.has(o.art)) return rahmen9(o);
  const w = (o.w || 1) * T, h = (o.h || 1) * T;
  switch (o.art) {
    case 'haus': case 'villa': case 'huette': return [w + 16, h + 76, w / 2 + 8, h + 70];
    case 'tempel': return [w + 20, h + 110, w / 2 + 10, h + 100];
    case 'schiff': return [w + 20, 130, w / 2 + 10, 110];
    case 'brunnen': return [w + 24, 60, w / 2 + 12, 44];
    case 'zypresse': return [40, 96, 20, 90];
    case 'eiche': return [84, 100, 42, 92];
    case 'saeule': return [30, 92, 15, 86];
    case 'laterne': return [26, 70, 13, 64];
    case 'leuchtturm': return [w + 40, 190, w / 2 + 20, 176];
    case 'muehle': return [w + 70, 170, w / 2 + 35, 150];
    case 'theater': return [w + 24, h + 70, w / 2 + 12, h + 60];
    case 'quelle': return [w + 24, 70, w / 2 + 12, 54];
    case 'rebe': return [40, 44, 20, 38];
    default: return [72, 84, 36, 74];
  }
}

function zeichneObjekt(c, o, welt) {
  if (ARTEN9.has(o.art)) { zeichneObjekt9(c, o); return; }
  const w = (o.w || 1) * T, h = (o.h || 1) * T;
  switch (o.art) {
    case 'baum': schatten(c, 14); pf(c, '#8a5a32', (k) => rr(k, -4, -22, 8, 22, 2)); krone(c, 0, -34, 17, '#58b048', '#3f8c36'); break;
    case 'eiche': schatten(c, 20); pf(c, '#7a4e2a', (k) => rr(k, -6, -26, 12, 26, 3)); krone(c, -9, -44, 17, '#4f9c3e', '#3b7e30'); krone(c, 9, -46, 18, '#58a845', '#3f8a34'); krone(c, 0, -58, 17, '#63b44c', '#47923a'); break;
    case 'olive': schatten(c, 16); pf(c, '#8a6a4a', (k) => { k.moveTo(-3, 0); k.quadraticCurveTo(-7, -12, -1, -24); k.lineTo(4, -24); k.quadraticCurveTo(0, -12, 4, 0); k.closePath(); }); krone(c, -7, -30, 12, '#9ab27a', '#7a9460'); krone(c, 7, -33, 13, '#a4ba84', '#80986a'); break;
    case 'zypresse': schatten(c, 10); pf(c, '#2f6a3a', (k) => { k.moveTo(0, -86); k.quadraticCurveTo(14, -50, 9, -4); k.quadraticCurveTo(0, 2, -9, -4); k.quadraticCurveTo(-14, -50, 0, -86); k.closePath(); }); c.save(); c.clip(); c.fillStyle = '#245630'; c.fillRect(2, -90, 20, 92); c.restore(); pf(c, null, (k) => { k.moveTo(0, -86); k.quadraticCurveTo(14, -50, 9, -4); k.quadraticCurveTo(0, 2, -9, -4); k.quadraticCurveTo(-14, -50, 0, -86); k.closePath(); }); break;
    case 'busch': schatten(c, 13); krone(c, 0, -10, 13, welt === 'antike' ? '#8aa86a' : '#5cb04a', welt === 'antike' ? '#6e8a52' : '#43923a'); break;
    case 'blume': { const f = ['#ff6a8a', '#ffd84a', '#ffffff'][o.v || 0]; for (const [x, y] of [[-6, -2], [3, -5], [7, 1], [-1, 3]]) { pf(c, '#3f8c36', (k) => { k.moveTo(x, y); k.lineTo(x, y - 6); }, 1.4); pf(c, f, (k) => k.arc(x, y - 7, 2.6, 0, 7), 1.2); } break; }
    case 'haus': case 'villa': {
      const weiss = o.art === 'villa'; const wand = weiss ? '#f6f2ea' : '#f2e2c4', dach = weiss ? '#d8703e' : o.dach || '#c8402e';
      c.fillStyle = 'rgba(20,30,20,.22)'; c.fillRect(-w / 2 - 4, -6, w + 8, 10);
      pf(c, wand, (k) => rr(k, -w / 2, -h - 8, w, h + 8, 2)); c.save(); c.beginPath(); rr(c, -w / 2, -h - 8, w, h + 8, 2); c.clip(); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(w / 2 - 18, -h - 10, 20, h + 20); c.restore();
      pf(c, dach, (k) => { k.moveTo(-w / 2 - 8, -h - 6); k.lineTo(-w / 2 + 10, -h - 54); k.lineTo(w / 2 - 10, -h - 54); k.lineTo(w / 2 + 8, -h - 6); k.closePath(); });
      c.save(); c.globalAlpha = 0.25; pf(c, INK, (k) => { for (let i = 1; i < 4; i++) { k.moveTo(-w / 2 - 8 + i * 4.5, -h - 6 - i * 12); k.lineTo(w / 2 + 8 - i * 4.5, -h - 6 - i * 12); } }, 1.4); c.restore();
      pf(c, '#7a4a2a', (k) => rr(k, -9, -30, 18, 30, 3)); pf(c, '#ffd84d', (k) => k.arc(5, -15, 1.6, 0, 7), 1);
      for (const x of [-w / 2 + 12, w / 2 - 30]) { pf(c, '#9fd8ff', (k) => rr(k, x, -h + 12, 18, 16, 2)); pf(c, null, (k) => { k.moveTo(x + 9, -h + 12); k.lineTo(x + 9, -h + 28); }, 1.4); }
      break;
    }
    case 'huette': {
      c.fillStyle = 'rgba(20,30,20,.25)'; c.fillRect(-w / 2 - 4, -6, w + 8, 10);
      pf(c, '#2a2430', (k) => rr(k, -w / 2, -h, w, h, 2)); c.save(); c.globalAlpha = 0.5; pf(c, null, (k) => { for (let x = -w / 2 + 10; x < w / 2; x += 10) { k.moveTo(x, -h + 4); k.lineTo(x, -2); } }, 1.2); c.restore();
      pf(c, '#1a161e', (k) => { k.moveTo(-w / 2 - 10, -h + 2); k.lineTo(0, -h - 52); k.lineTo(w / 2 + 10, -h + 2); k.closePath(); });
      pf(c, '#ffcf4a', (k) => rr(k, 14, -h + 16, 16, 14, 2)); c.fillStyle = 'rgba(255,207,74,.25)'; c.beginPath(); c.arc(22, -h + 23, 18, 0, 7); c.fill();
      pf(c, '#100c14', (k) => rr(k, -12, -34, 20, 34, 3));
      break;
    }
    case 'tempel': {
      c.fillStyle = 'rgba(20,30,20,.22)'; c.beginPath(); c.ellipse(0, 0, w / 2 + 10, 14, 0, 0, 7); c.fill();
      pf(c, '#ece6d6', (k) => rr(k, -w / 2 - 6, -14, w + 12, 14, 2)); pf(c, '#f5f1e7', (k) => rr(k, -w / 2, -24, w, 10, 2));
      for (let i = 0; i < 7; i++) { const x = -w / 2 + 12 + i * ((w - 24) / 6); pf(c, '#fbf8f0', (k) => rr(k, x - 6, -h - 34, 12, h + 10, 2)); c.save(); c.globalAlpha = 0.3; pf(c, null, (k) => { k.moveTo(x, -h - 30); k.lineTo(x, -28); }, 1.2); c.restore(); }
      pf(c, '#f5f1e7', (k) => rr(k, -w / 2 - 4, -h - 46, w + 8, 14, 2));
      pf(c, '#d8703e', (k) => { k.moveTo(-w / 2 - 10, -h - 44); k.quadraticCurveTo(0, -h - 110, w / 2 + 10, -h - 44); k.closePath(); });
      break;
    }
    case 'saeule': schatten(c, 10); pf(c, '#ece6d6', (k) => rr(k, -9, -8, 18, 8, 2)); pf(c, '#fbf8f0', (k) => rr(k, -6, -74, 12, 66, 2)); c.save(); c.globalAlpha = 0.3; pf(c, null, (k) => { k.moveTo(-2, -70); k.lineTo(-2, -10); k.moveTo(2, -70); k.lineTo(2, -10); }, 1.1); c.restore(); pf(c, '#ece6d6', (k) => rr(k, -10, -82, 20, 9, 2)); break;
    case 'laterne': schatten(c, 6); pf(c, '#3a3a44', (k) => rr(k, -2, -54, 4, 54, 1.5)); pf(c, '#3a3a44', (k) => rr(k, -7, -62, 14, 9, 2)); pf(c, '#ffe27a', (k) => rr(k, -5, -60, 10, 6, 1.5), 1.2); break;
    case 'brunnen': schatten(c, w / 2 + 6, 10); pf(c, '#cfc6b4', (k) => k.ellipse(0, -10, w / 2 + 6, 16, 0, 0, 7)); pf(c, '#3b9be2', (k) => k.ellipse(0, -12, w / 2 - 2, 10, 0, 0, 7)); pf(c, '#cfc6b4', (k) => rr(k, -4, -34, 8, 22, 2)); pf(c, '#9fd8ff', (k) => k.arc(0, -38, 5, 0, 7), 1.4); break;
    case 'schiff': {
      pf(c, '#8f5a30', (k) => { k.moveTo(-w / 2, -26); k.lineTo(w / 2 + 10, -26); k.lineTo(w / 2 - 6, 0); k.lineTo(-w / 2 + 8, 0); k.closePath(); });
      pf(c, '#b97c4a', (k) => rr(k, -w / 2 + 6, -32, w, 6, 2)); pf(c, '#6a4428', (k) => rr(k, -2, -104, 4, 78, 1.5));
      pf(c, '#f6f2ea', (k) => { k.moveTo(2, -100); k.quadraticCurveTo(38, -70, 4, -38); k.closePath(); }); pf(c, '#f6f2ea', (k) => { k.moveTo(-2, -96); k.quadraticCurveTo(-30, -70, -2, -42); k.closePath(); });
      break;
    }
    case 'bank': schatten(c, 14); pf(c, '#8f5a30', (k) => rr(k, -15, -14, 30, 6, 2)); pf(c, '#8f5a30', (k) => rr(k, -15, -22, 30, 5, 2)); pf(c, '#3a3a44', (k) => { k.moveTo(-12, -8); k.lineTo(-12, 0); k.moveTo(12, -8); k.lineTo(12, 0); }, 2.2); break;
    case 'fels': schatten(c, 15); pf(c, '#a0a0a8', (k) => { k.moveTo(-15, 0); k.lineTo(-17, -12); k.lineTo(-8, -24); k.lineTo(6, -25); k.lineTo(16, -14); k.lineTo(15, 0); k.closePath(); }); c.save(); c.beginPath(); c.moveTo(-15, 0); c.lineTo(-17, -12); c.lineTo(-8, -24); c.lineTo(6, -25); c.lineTo(16, -14); c.lineTo(15, 0); c.closePath(); c.clip(); c.fillStyle = '#7e7e88'; c.fillRect(2, -30, 20, 32); c.restore(); pf(c, null, (k) => { k.moveTo(-6, -22); k.lineTo(-2, -12); k.lineTo(-7, -4); }, 1.4); break;
    case 'dornen': schatten(c, 14); pf(c, '#4a6a3a', (k) => { for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; const r2 = i % 2 ? 11 : 17; k.lineTo(Math.cos(a) * r2 * 1.1, -8 + Math.sin(a) * r2); } k.closePath(); }); pf(c, '#a03a5a', (k) => { k.arc(-5, -14, 2, 0, 7); }, 1); pf(c, '#a03a5a', (k) => { k.arc(6, -10, 2, 0, 7); }, 1); break;
    case 'laub': for (const [x, y, f] of [[-8, -3, '#e0862e'], [6, -4, '#d8602a'], [0, -8, '#f0b03a'], [-3, -1, '#c8502a'], [9, 0, '#e0a03a'], [-10, 1, '#f0b03a']]) pf(c, f, (k) => k.ellipse(x, y, 6, 3.6, x * 0.1, 0, 7), 1.4); break;
    case 'schale': schatten(c, 9); pf(c, '#6a5a4a', (k) => { k.moveTo(-6, 0); k.lineTo(0, -16); k.lineTo(6, 0); }, 2); pf(c, '#9a7a4a', (k) => { k.moveTo(-11, -18); k.quadraticCurveTo(0, -8, 11, -18); k.closePath(); }); break;
    case 'leuchtturm': {
      schatten(c, w / 2 + 6, 10);
      pf(c, '#f6f2ea', (k) => { k.moveTo(-w / 2 + 4, 0); k.lineTo(-w / 2 + 14, -128); k.lineTo(w / 2 - 14, -128); k.lineTo(w / 2 - 4, 0); k.closePath(); });
      for (const [y0, y1] of [[-24, -44], [-70, -90]]) { const b = (y) => (w / 2 - 4) - ((-y) / 128) * 10; pf(c, '#e8432e', (k) => { k.moveTo(-b(y0), y0); k.lineTo(-b(y1), y1); k.lineTo(b(y1), y1); k.lineTo(b(y0), y0); k.closePath(); }); }
      pf(c, '#3a3a44', (k) => rr(k, -w / 2 + 10, -136, w - 20, 8, 2)); pf(c, '#ffe27a', (k) => rr(k, -w / 2 + 16, -158, w - 32, 22, 3)); pf(c, '#e8432e', (k) => { k.moveTo(-w / 2 + 12, -158); k.lineTo(0, -174); k.lineTo(w / 2 - 12, -158); k.closePath(); });
      pf(c, '#7a4a2a', (k) => rr(k, -7, -22, 14, 22, 3));
      break;
    }
    case 'muehle': {
      schatten(c, w / 2 + 6, 10);
      pf(c, '#f2e2c4', (k) => { k.moveTo(-w / 2 + 2, 0); k.lineTo(-w / 2 + 14, -86); k.lineTo(w / 2 - 14, -86); k.lineTo(w / 2 - 2, 0); k.closePath(); });
      pf(c, '#8a4a2a', (k) => { k.moveTo(-w / 2 + 8, -84); k.quadraticCurveTo(0, -122, w / 2 - 8, -84); k.closePath(); });
      pf(c, '#7a4a2a', (k) => rr(k, -9, -28, 18, 28, 3)); pf(c, '#9fd8ff', (k) => rr(k, -7, -62, 14, 14, 2));
      break; // Flügel drehen sich (dynamisch in spiel.js)
    }
    case 'fernrohr': schatten(c, 8); pf(c, '#3a3a44', (k) => { k.moveTo(-8, 0); k.lineTo(0, -26); k.lineTo(8, 0); k.moveTo(0, -26); k.lineTo(0, 0); }, 2.4); pf(c, '#c8a040', (k) => rr(k, -14, -36, 26, 9, 3)); break;
    case 'theater': {
      c.fillStyle = 'rgba(20,30,20,.22)'; c.beginPath(); c.ellipse(0, 0, w / 2 + 8, 16, 0, 0, 7); c.fill();
      // Sitzreihen als Halbringe (von außen nach innen), Bühne vorn
      const reihen = 6; for (let i = 0; i < reihen; i++) { const rx = w / 2 - i * 18, ry = h * 0.95 - i * 22; if (rx < 40 || ry < 20) break; pf(c, i % 2 ? '#cfc2a4' : '#e3d8bf', (k) => { k.ellipse(0, -12, rx, ry, 0, Math.PI, 0); k.closePath(); }, 2); }
      pf(c, '#b8a888', (k) => { k.moveTo(0, -12 - h * 0.95); k.lineTo(0, -16); }, 0); c.save(); c.globalAlpha = 0.5; pf(c, null, (k) => { for (const a of [-0.6, 0, 0.6]) { k.moveTo(Math.sin(a) * 40, -12 - Math.cos(a) * 40 * 0.9); k.lineTo(Math.sin(a) * (w / 2), -12 - Math.cos(a) * h * 0.95); } }, 2); c.restore();
      pf(c, '#efe6d0', (k) => k.ellipse(0, -10, 44, 16, 0, 0, 7)); pf(c, '#d8cdb4', (k) => rr(k, -w / 2 + 6, -10, w - 12, 10, 2));
      break;
    }
    case 'quelle': schatten(c, w / 2 + 6, 10); pf(c, '#d8cdb4', (k) => k.ellipse(0, -10, w / 2 + 6, 15, 0, 0, 7)); pf(c, '#2f9fd4', (k) => k.ellipse(0, -12, w / 2 - 2, 9, 0, 0, 7)); pf(c, '#ece6d6', (k) => rr(k, -7, -40, 14, 28, 2)); pf(c, '#9fd8ff', (k) => { k.moveTo(-2, -40); k.quadraticCurveTo(-12, -30, -10, -14); k.lineTo(-7, -14); k.quadraticCurveTo(-8, -28, 2, -36); k.closePath(); }, 1.2); break;
    case 'ruine': { const hh = 18 + (o.v || 0) * 10; schatten(c, 11); pf(c, '#ece6d6', (k) => rr(k, -10, -8, 20, 8, 2)); pf(c, '#fbf8f0', (k) => { k.moveTo(-6, -8); k.lineTo(-6, -hh); k.lineTo(-1, -hh - 5); k.lineTo(2, -hh + 1); k.lineTo(6, -hh - 3); k.lineTo(6, -8); k.closePath(); }); break; }
    case 'rebe': pf(c, '#6a4a2a', (k) => { k.moveTo(-14, 0); k.lineTo(-14, -18); k.moveTo(14, 0); k.lineTo(14, -18); k.moveTo(-16, -16); k.lineTo(16, -16); }, 2); krone(c, -6, -18, 8, '#6aa04a', '#4f8436'); krone(c, 7, -18, 8, '#74aa50', '#56903c'); pf(c, '#7a3a8a', (k) => { k.arc(-3, -11, 2.2, 0, 7); k.arc(3, -12, 2.2, 0, 7); }, 1); break;
    case 'feuer': pf(c, '#5a3a2a', (k) => { k.moveTo(-10, -2); k.lineTo(10, -6); k.moveTo(-10, -6); k.lineTo(10, -2); }, 3); break; // Holz; Flammen dynamisch
  }
}

/** Vorgerenderte Objekt-Bilder je Skala (Schlüssel: Art + Größe + Variante). */
export function createObjektBilder() {
  const cache = new Map(); let skala = 1;
  return {
    setSkala(s) { if (s !== skala) { skala = s; cache.clear(); } },
    bild(o, welt) {
      const key = o.art + (o.w || 1) + 'x' + (o.h || 1) + (o.dach || '') + (o.v || 0) + welt + (ARTEN9.has(o.art) ? (o.zustand === 'leer' ? 'L' : '') + (o.aktiv ? 'A' : '') : '');
      let e = cache.get(key); if (e) return e;
      const [bw, bh, fx, fy] = rahmen(o);
      const c = document.createElement('canvas'); c.width = Math.ceil(bw * skala); c.height = Math.ceil(bh * skala);
      const x = c.getContext('2d'); x.scale(skala, skala); x.translate(fx, fy); x.lineJoin = 'round'; x.lineCap = 'round';
      zeichneObjekt(x, o, welt);
      e = { c, ox: fx * skala, oy: fy * skala }; cache.set(key, e); return e;
    },
  };
}

/** Flammen (dynamisch). Fußpunkt (0,0) in Welt-Einheiten; ctx bereits skaliert. */
export function zeichneFlamme(c, t, g = 1) {
  const f = (a, b) => Math.sin(t * a + b);
  c.save(); c.scale(g, g);
  pf(c, '#f0602a', (k) => { k.moveTo(-10, -2); k.quadraticCurveTo(-14, -14 + f(9, 0) * 2, -4, -26 + f(7, 1) * 3); k.quadraticCurveTo(-2, -16, 2, -30 + f(8, 2) * 3); k.quadraticCurveTo(6, -18, 9, -22 + f(10, 3) * 2); k.quadraticCurveTo(14, -10, 10, -2); k.closePath(); }, 2);
  pf(c, '#ffd25a', (k) => { k.moveTo(-5, -3); k.quadraticCurveTo(-7, -12, -1, -18 + f(11, 1) * 2); k.quadraticCurveTo(2, -12, 4, -16 + f(9, 2) * 2); k.quadraticCurveTo(8, -8, 5, -3); k.closePath(); }, 0);
  c.restore();
}
