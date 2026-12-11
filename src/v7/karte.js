// V7 · Mini-Karte (oben links) und Übersichtskarte (Taste M oder Tipp auf die Mini-Karte) im Comic-Stil.
// Der Kartengrund wird je Welt einmal vorgerendert (1 Pixel je Kachel, hochskaliert); pro Bild nur Punkte für Figuren.
import { T, KACHEL, ARTEN } from './welt.js';
import { INK } from './zeichnen.js';

const FARBE = {
  moderne: { [KACHEL.gras]: '#8fd062', [KACHEL.wald]: '#4d863a', [KACHEL.moos]: '#cdeb94', [KACHEL.weg]: '#9ea0aa', [KACHEL.platz]: '#e6dac4', [KACHEL.wasser]: '#3b9be2', [KACHEL.sand]: '#f2dea2', [KACHEL.steg]: '#b97c4a', [KACHEL.feld]: '#ecd46a', [KACHEL.huegel]: '#6cb44a', [KACHEL.trocken]: '#cfc77e', [KACHEL.klippe]: '#776858', [KACHEL.schnee]: '#f4f8fc', [KACHEL.marmor]: '#f0ece2', [KACHEL.treppe]: '#e6dac4' },
  antike: { [KACHEL.trocken]: '#d9c77e', [KACHEL.sand]: '#f4e2aa', [KACHEL.wasser]: '#2f9fd4', [KACHEL.weg]: '#d8cdb4', [KACHEL.marmor]: '#f5f1e7', [KACHEL.klippe]: '#8f744e', [KACHEL.treppe]: '#ece4d2', [KACHEL.steg]: '#b97c4a', [KACHEL.feld]: '#c99a66', [KACHEL.huegel]: '#cdb874', [KACHEL.gras]: '#a8c86a', [KACHEL.wald]: '#527e38', [KACHEL.moos]: '#c8dc8a', [KACHEL.schnee]: '#f6f8fa', [KACHEL.platz]: '#ece4d2' },
};
const GEBAEUDE = new Set(['haus', 'villa', 'huette', 'tempel', 'schiff', 'brunnen', 'leuchtturm', 'muehle', 'theater', 'quelle']);

/** Kartengrund als Canvas (w×h Pixel = Kacheln). */
export function kartenGrund(welt) {
  const c = document.createElement('canvas'); c.width = welt.w; c.height = welt.h; const x = c.getContext('2d');
  const F = FARBE[welt.id] || FARBE.moderne;
  for (let ty = 0; ty < welt.h; ty++) for (let tx = 0; tx < welt.w; tx++) { x.fillStyle = F[welt.karte[ty][tx]] || '#888'; x.fillRect(tx, ty, 1, 1); }
  for (const o of welt.obj) {
    if (GEBAEUDE.has(o.art)) { x.fillStyle = o.art === 'huette' ? '#2a2430' : o.art === 'villa' || o.art === 'tempel' || o.art === 'theater' ? '#ffffff' : o.dach || '#c8402e'; x.fillRect(Math.floor(o.x / T - (o.w || 1) / 2), Math.floor(o.y / T - (o.h || 1)), o.w || 1, o.h || 1); }
    else if (o.art === 'kristall') { x.fillStyle = '#4ab8f0'; x.fillRect(Math.floor(o.x / T), Math.floor(o.y / T) - 1, 1, 1); }
    else if (ARTEN[o.art] && ARTEN[o.art].fest && !ARTEN[o.art].ziel && /baum|eiche|olive|zypresse/.test(o.art)) { x.fillStyle = 'rgba(30,70,30,.55)'; x.fillRect(Math.floor(o.x / T), Math.floor(o.y / T) - 1, 1, 1); }
  }
  return c;
}

const punkt = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = Math.max(1.5, r * 0.45); c.strokeStyle = INK; c.stroke(); };

/** Zeichnet Karte in ein Canvas (Gerätepixel). opts: { grund, welt, spieler, gruppe[], figuren[], ent, kx, ky, s, voll } */
export function zeichneKarte(c, o) {
  const { grund, welt, s } = o; const ox = o.ox || 0, oy = o.oy || 0;
  c.imageSmoothingEnabled = false; c.drawImage(grund, ox, oy, welt.w * s, welt.h * s); c.imageSmoothingEnabled = true;
  const P = (p) => [ox + (p.x / T) * s, oy + (p.y / T) * s];
  const d = o.dpr || 1;
  for (const ort of welt.orte || []) {
    const [x, y] = P(ort); const ja = o.ent.istEntdeckt(ort.id);
    if (o.voll) {
      c.font = `700 ${Math.round(12 * d)}px "Philosopher", serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const t = ja ? ort.name : '?'; const w = c.measureText(t).width + 10 * d, h = 18 * d;
      c.fillStyle = ja ? '#fff8e8' : '#ffe14a'; c.strokeStyle = INK; c.lineWidth = 2 * d; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h / 2, w, h, 6 * d) : c.rect(x - w / 2, y - h / 2, w, h); c.fill(); c.stroke();
      c.fillStyle = INK; c.fillText(t, x, y + 1);
    } else if (ja) { c.fillStyle = '#fff8e8'; c.strokeStyle = INK; c.lineWidth = 1.5 * d; c.beginPath(); c.moveTo(x, y - 4 * d); c.lineTo(x + 4 * d, y); c.lineTo(x, y + 4 * d); c.lineTo(x - 4 * d, y); c.closePath(); c.fill(); c.stroke(); }
  }
  if (o.voll) for (const f of welt.funde || []) if (o.ent.istGefunden(f.id)) { const [x, y] = P(f); punkt(c, x, y, 3 * d, '#fff3a0'); }
  // V9: Siedlung, Reisesteine, Regionsnamen und Nebel (nicht erkundete Felder)
  if (o.extra) o.extra(c, P, s);
  if (o.nebel) { const ch = o.nebel.ch; c.fillStyle = o.voll ? 'rgba(40,36,52,.9)' : 'rgba(40,36,52,.82)'; for (let cy = 0; cy * ch < welt.h; cy++) for (let cx = 0; cx * ch < welt.w; cx++) if (!o.nebel.offen(cx, cy)) c.fillRect(Math.floor(ox + cx * ch * s), Math.floor(oy + cy * ch * s), Math.ceil(ch * s) + 1, Math.ceil(ch * s) + 1); }
  if (o.extraOben) o.extraOben(c, P, s);
  for (const f of o.figuren || []) { const [x, y] = P(f); punkt(c, x, y, (o.voll ? 4 : 2.6) * d, f.gruppe ? '#4ad07a' : '#d8d8e0'); }
  const [sx, sy] = P(o.spieler); punkt(c, sx, sy, (o.voll ? 6 : 3.6) * d, '#e8432e');
  if (!o.voll && o.sicht) { const v = o.sicht; c.strokeStyle = 'rgba(27,20,16,.8)'; c.lineWidth = 1.2 * d; c.strokeRect(ox + (v.x / T) * s, oy + (v.y / T) * s, (v.w / T) * s, (v.h / T) * s); }
}
