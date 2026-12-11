// V9 · Nebel auf der Karte: Die Karte ist in Felder zu 8×8 Kacheln geteilt; jedes Feld wird beim Erkunden aufgedeckt.
// Je Welt ein Bitfeld, gespeichert als Hex-Text unter universal-v9-nebel. Reine Rechnung, kein DOM.
import { T } from '../v7/welt.js';
import { NEBEL_CH } from './grosswelt.js';

export function createNebel(speicher, schluessel = 'universal-v9-nebel') {
  let alle = {}; try { alle = JSON.parse((speicher && speicher.getItem(schluessel)) || '{}') || {}; } catch (_) { alle = {}; }
  let welt = null, bits = null, bw = 0, bh = 0, geaendert = false, schreibT = 0;
  const hexZu = (h, n) => { const b = new Uint8Array(n); if (typeof h === 'string') for (let i = 0; i < n && i * 2 < h.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16) || 0; return b; };
  const zuHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  const schreib = () => { if (!welt || !geaendert) return; alle[welt.id] = zuHex(bits); geaendert = false; try { speicher && speicher.setItem(schluessel, JSON.stringify(alle)); } catch (_) { /* gesperrt */ } };
  const offen = (cx, cy) => { if (cx < 0 || cy < 0 || cx >= bw || cy >= bh) return false; const i = cy * bw + cx; return !!(bits[i >> 3] & (1 << (i & 7))); };
  const auf = (cx, cy) => { if (cx < 0 || cy < 0 || cx >= bw || cy >= bh) return false; const i = cy * bw + cx; if (bits[i >> 3] & (1 << (i & 7))) return false; bits[i >> 3] |= 1 << (i & 7); geaendert = true; return true; };
  const api = {
    ch: NEBEL_CH,
    setzeWelt(w) { schreib(); welt = w; bw = Math.ceil(w.w / NEBEL_CH); bh = Math.ceil(w.h / NEBEL_CH); bits = hexZu(alle[w.id], Math.ceil((bw * bh) / 8)); },
    offen,
    /** Felder im Umkreis (in Kacheln) um eine Weltposition aufdecken. Rückgabe: Anzahl neu aufgedeckter Felder. */
    aufdecken(x, y, radiusKacheln = 11) {
      if (!welt) return 0; const tx = x / T, ty = y / T; const r = radiusKacheln; let n = 0;
      for (let cy = Math.floor((ty - r) / NEBEL_CH); cy <= Math.floor((ty + r) / NEBEL_CH); cy++) for (let cx = Math.floor((tx - r) / NEBEL_CH); cx <= Math.floor((tx + r) / NEBEL_CH); cx++) {
        const mx = Math.max(cx * NEBEL_CH, Math.min(tx, (cx + 1) * NEBEL_CH)), my = Math.max(cy * NEBEL_CH, Math.min(ty, (cy + 1) * NEBEL_CH));
        if (Math.hypot(mx - tx, my - ty) <= r && auf(cx, cy)) n++;
      }
      return n;
    },
    /** Anteil aufgedeckter Felder (0..1), optional nur in einem Kachel-Rechteck. */
    anteil(r) { if (!welt) return 0; let a = 0, n = 0; const x0 = r ? Math.floor(r.x0 / NEBEL_CH) : 0, x1 = r ? Math.floor(r.x1 / NEBEL_CH) : bw - 1, y0 = r ? Math.floor(r.y0 / NEBEL_CH) : 0, y1 = r ? Math.floor(r.y1 / NEBEL_CH) : bh - 1;
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { n++; if (offen(cx, cy)) a++; } return n ? a / n : 0; },
    /** Alle 2 s speichern (nicht jedes Bild). */
    tick(dt) { schreibT += dt; if (schreibT > 2) { schreibT = 0; schreib(); } },
    speichern: schreib,
    allesAuf() { for (let cy = 0; cy < bh; cy++) for (let cx = 0; cx < bw; cx++) auf(cx, cy); schreib(); },
    zuruecksetzen() { alle = {}; if (bits) bits.fill(0); geaendert = false; try { speicher && speicher.removeItem(schluessel); } catch (_) { /* */ } },
  };
  return api;
}
