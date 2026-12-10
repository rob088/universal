// V9 · Große Welt: Die V7/V8-Karte (112×66) bleibt unverändert oben links („Heimat“). Dazu kommen vier neue Regionen
// mit eigenen Landschaften (insgesamt 224×132 Kacheln = vierfache Fläche): Siedlungsland, Gebirge, Süden West und Süden Ost.
// Feste Zufallskeime: gleiche Karte bei jedem Start (Tests und Bilder bleiben gleich). Reine Daten, kein DOM.
import { T, KACHEL, rng, fertig, istFest } from '../v7/welt.js';

export const GROSS = { w: 224, h: 132 };
export const NEBEL_CH = 8; // Nebel in Feldern zu 8×8 Kacheln

/** Regionen je Welt (Kachel-Rechtecke). stufe = Gefahr (1 leicht … 4 schwer). */
export const REGIONEN = {
  moderne: [
    { id: 'heimat', name: 'Dorfland', x0: 0, y0: 0, x1: 111, y1: 65, stufe: 1, biom: 'heimat' },
    { id: 'siedlung', name: 'Siedlungstal', x0: 112, y0: 0, x1: 167, y1: 65, stufe: 1, biom: 'wiese' },
    { id: 'berge', name: 'Hochgebirge', x0: 168, y0: 0, x1: 223, y1: 65, stufe: 3, biom: 'berge' },
    { id: 'suedwest', name: 'Sumpfland', x0: 0, y0: 66, x1: 111, y1: 131, stufe: 2, biom: 'sumpf' },
    { id: 'suedost', name: 'Steppe', x0: 112, y0: 66, x1: 223, y1: 131, stufe: 4, biom: 'steppe' },
  ],
  antike: [
    { id: 'heimat', name: 'Küstenland', x0: 0, y0: 0, x1: 111, y1: 65, stufe: 1, biom: 'heimat' },
    { id: 'siedlung', name: 'Siedlungsebene', x0: 112, y0: 0, x1: 167, y1: 65, stufe: 1, biom: 'ebene' },
    { id: 'berge', name: 'Bergland', x0: 168, y0: 0, x1: 223, y1: 65, stufe: 3, biom: 'berge' },
    { id: 'suedwest', name: 'Pinienwald', x0: 0, y0: 66, x1: 111, y1: 131, stufe: 2, biom: 'pinien' },
    { id: 'suedost', name: 'Dünenland', x0: 112, y0: 66, x1: 223, y1: 131, stufe: 4, biom: 'duenen' },
  ],
};
export const regionAn = (welt, tx, ty) => (welt.regionen || []).find((r) => tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1) || null;

/** Siedlungsplatz: Herz (Mitte) und 16 Bauplätze (je 3×3 Kacheln) im Siedlungsland, in beiden Welten an derselben Stelle. */
export const HERZ = { tx: 140, ty: 30 };
export const BAUPLAETZE = (() => { const l = []; let n = 0; for (const y of [19, 24, 34, 39]) for (const x of [126, 131, 146, 151]) l.push({ id: 'p' + n++, tx: x, ty: y, w: 3, h: 3 }); return l; })();

function wertRauschen(seed) {
  const r = rng(seed); const G = 64; const g = Array.from({ length: G * G }, () => r());
  const v = (x, y) => g[((y % G) + G) % G * G + ((x % G) + G) % G];
  const glatt = (t) => t * t * (3 - 2 * t);
  return (x, y, s = 8) => { const fx = x / s, fy = y / s; const x0 = Math.floor(fx), y0 = Math.floor(fy); const tx = glatt(fx - x0), ty = glatt(fy - y0);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx, b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx; return a + (b - a) * ty; };
}

export function erweitereWelt(b) {
  const W = GROSS.w, H = GROSS.h; const id = b.id; const ant = id === 'antike';
  const K = KACHEL; const r = rng(ant ? 913 : 517); const n1 = wertRauschen(ant ? 31 : 17), n2 = wertRauschen(ant ? 47 : 23);
  const grund = ant ? K.trocken : K.gras;
  const m = Array.from({ length: H }, (_, y) => { const z = new Uint8Array(W).fill(grund); if (y < b.h) z.set(b.karte[y]); return z; });
  const neu = (x, y) => x >= b.w || y >= b.h;
  const setz = (x, y, k) => { if (x >= 0 && y >= 0 && x < W && y < H && neu(x, y)) m[y][x] = k; };
  const rechteck = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setz(x, y, k); };
  const ellipse = (cx, cy, rx, ry, k) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) setz(x, y, k); };
  const regionen = REGIONEN[id].map((x) => ({ ...x }));
  // ---------- Landschaften ----------
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!neu(x, y)) continue; const reg = regionen.find((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1); const a = n1(x, y, 9), c = n2(x, y, 5);
    let k = grund;
    switch (reg.biom) {
      case 'wiese': k = a > 0.68 ? K.wald : a < 0.18 ? K.feld : K.gras; break;
      case 'ebene': k = a > 0.7 ? K.gras : a < 0.2 ? K.feld : K.trocken; break;
      case 'berge': k = a > 0.62 ? (c > 0.55 ? K.klippe : K.huegel) : K.huegel; if (y < 22 && c > 0.42) k = k === K.klippe ? K.klippe : K.schnee; break;
      case 'sumpf': k = a > 0.72 ? K.wasser : a > 0.55 ? K.moos : c > 0.6 ? K.wald : K.gras; break;
      case 'pinien': k = a > 0.6 ? K.wald : a < 0.2 ? K.sand : K.trocken; if (a > 0.82) k = K.wasser; break;
      case 'steppe': k = a > 0.66 ? K.sand : c > 0.7 ? K.huegel : K.trocken; break;
      case 'duenen': k = a > 0.5 ? K.sand : c > 0.72 ? K.huegel : K.trocken; break;
    }
    m[y][x] = k;
  }
  // Meer am Rand (auch im Westen der Antike-Küste wie in der Heimat), Strand innen
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!neu(x, y)) continue; const d = Math.min(x, y, W - 1 - x, H - 1 - y); if (d < 3 || (ant && x < 4)) m[y][x] = K.wasser; else if (d < 5) m[y][x] = K.sand; }
  // Fluss zwischen Siedlungsland und Gebirge, Bach zwischen Norden und Süden im Osten
  for (let y = 3; y < 110; y++) { const x = 167 + Math.round(Math.sin(y / 7) * 1.2); setz(x, y, K.wasser); setz(x + 1, y, K.wasser); }
  for (let x = 112; x < 166; x++) { const y = 66 + Math.round(Math.sin(x / 6) * 1); setz(x, y, K.wasser); setz(x, y + 1, K.wasser); }
  // ---------- Wege (immer begehbar; über Wasser als Steg) ----------
  const weg = (x0, y0, x1, y1) => { const st = (x, y) => { for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const xx = x + dx, yy = y + dy; if (!neu(xx, yy)) continue; m[yy][xx] = m[yy][xx] === K.wasser ? K.steg : K.weg; } };
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) st(x, y0); for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) st(x1, y); };
  const heimY = ant ? 26 : 24; // Hauptstraße der Heimat endet am Ostrand
  weg(110, heimY, HERZ.tx, heimY); weg(HERZ.tx, heimY, HERZ.tx, HERZ.ty);
  weg(HERZ.tx, HERZ.ty, 196, 30); weg(196, 30, 196, 12);              // ins Gebirge
  weg(HERZ.tx, HERZ.ty, HERZ.tx, 90); weg(HERZ.tx, 90, 190, 90); weg(190, 90, 190, 112); // nach Süden und in den Südosten
  weg(HERZ.tx, 90, 60, 90); weg(60, 90, 60, 110); weg(60, 90, 24, 90);  // in den Südwesten
  // Siedlungsplatz: ebene Fläche um Herz und Bauplätze
  rechteck(124, 17, 156, 43, ant ? K.marmor : K.platz);
  rechteck(HERZ.tx - 1, 17, HERZ.tx + 2, 43, K.weg); rechteck(124, HERZ.ty, 156, HERZ.ty + 1, K.weg);
  // Gebirgs-Pass: Klippen dürfen den Weg nicht schließen (Wege sind schon gesetzt), Gipfel-Plateau
  ellipse(204, 14, 9, 6, K.schnee); weg(196, 12, 204, 12);
  // ---------- Objekte ----------
  const obj = []; let nr = 0;
  const frei = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); const k = m[ty] && m[ty][tx]; return k != null && ![K.wasser, K.klippe, K.weg, K.steg, K.platz, K.marmor, K.treppe].includes(k); };
  const weitWeg = (x, y, d) => !obj.some((o) => Math.abs(o.x / T - x) < d && Math.abs(o.y / T - y) < d && Math.hypot(o.x / T - x, o.y / T - y) < d);
  const add = (art, x, y, extra = {}) => obj.push({ id: `${id}:v9:${nr++}`, art, x: x * T, y: y * T, ...extra });
  const streu = (reg, n, arten, d = 1.8, bedingung = () => true) => { for (let i = 0; i < n; i++) { const x = reg.x0 + 2 + r() * (reg.x1 - reg.x0 - 4), y = reg.y0 + 2 + r() * (reg.y1 - reg.y0 - 4); if (!neu(Math.floor(x), Math.floor(y)) || !frei(x, y) || !bedingung(x, y)) continue; if (x > 122 && x < 158 && y > 15 && y < 45) continue; if (!weitWeg(x, y, d)) continue; const a = arten[Math.floor(r() * arten.length)]; add(a, x, y, { v: Math.floor(r() * 3) }); } };
  const R = Object.fromEntries(regionen.map((q) => [q.id, q]));
  const baeume = ant ? ['zypresse', 'olive', 'olive'] : ['baum', 'eiche', 'baum'];
  const tile = (x, y) => m[Math.floor(y)][Math.floor(x)];
  // Siedlungsland: Wald für Holz, Beeren, Steinhaufen nah an der Siedlung
  streu(R.siedlung, 260, baeume, 1.8, (x, y) => tile(x, y) !== K.feld);
  streu(R.siedlung, 40, ['beerenbusch'], 2.2); streu(R.siedlung, 26, ['steinhaufen'], 2.4); streu(R.siedlung, 30, ['busch', 'blume'], 1.4);
  for (const [x, y] of [[121, 12], [158, 12], [121, 47], [159, 48]]) add('steinhaufen', x, y);
  for (const [x, y] of [[118, 33], [162, 26], [133, 50], [149, 52]]) add('beerenbusch', x, y);
  // Gebirge: Steine und Kristalle, wenige Bäume
  streu(R.berge, 70, ['steinhaufen', 'steinhaufen', 'kristall'], 2.4); streu(R.berge, 60, ant ? ['zypresse'] : ['baum'], 2.2, (x, y) => tile(x, y) !== K.schnee); streu(R.berge, 24, ['fels'], 2.4);
  // Süden West
  streu(R.suedwest, 320, ant ? ['zypresse', 'zypresse', 'olive'] : ['eiche', 'baum', 'baum'], 1.8); streu(R.suedwest, 60, ['beerenbusch'], 2.2); streu(R.suedwest, 30, ['laub', 'busch'], 2); streu(R.suedwest, 14, ['feuer'], 3);
  // Süden Ost
  streu(R.suedost, 50, ['kristall', 'steinhaufen'], 2.6); streu(R.suedost, 70, ['busch', ant ? 'olive' : 'baum'], 2.4); streu(R.suedost, 30, ['fels', 'dornen'], 2.4); streu(R.suedost, 20, ['beerenbusch'], 2.6);
  // Reisesteine: einer je Region (Schnellreise), neben den Wegen
  const steine = ant ? { heimat: [34, 40.5], siedlung: [143.5, 33.5], berge: [199.5, 14.5], suedwest: [63.5, 92.5], suedost: [193.5, 92.5] }
    : { heimat: [44.5, 27.5], siedlung: [143.5, 33.5], berge: [199.5, 14.5], suedwest: [63.5, 92.5], suedost: [193.5, 92.5] };
  const reisesteine = Object.entries(steine).map(([reg, [x, y]]) => ({ id: 'rs-' + reg, region: reg, name: R[reg].name, x: x * T, y: y * T }));
  for (const s of reisesteine) { for (let yy = Math.floor(s.y / T) - 1; yy <= Math.floor(s.y / T) + 1; yy++) for (let xx = Math.floor(s.x / T) - 1; xx <= Math.floor(s.x / T) + 1; xx++) if (m[yy][xx] === K.wasser || m[yy][xx] === K.klippe) m[yy][xx] = K.weg; obj.push({ id: `${id}:${s.id}`, art: 'reisestein', x: s.x, y: s.y - 2, reise: s.id }); }
  // Neue Orte (Rastplätze, Entdecken) und Funde
  const ORT = (oid, name, x, y, rr = 4) => ({ id: oid, name, x: x * T, y: y * T, r: rr });
  const orte = [...b.orte,
    ORT('siedlungsplatz', ant ? 'Siedlungsplatz' : 'Siedlungsplatz', HERZ.tx + 0.5, HERZ.ty + 3), ORT('gipfel', ant ? 'Bergkuppe' : 'Gipfel', 204, 14),
    ORT('fluss', 'Flussufer', 160, 60), ORT('suedwald', ant ? 'Pinienhain' : 'Sumpfsee', 40, 100), ORT('suedost', ant ? 'Dünenrast' : 'Steppenrast', 190, 104)];
  const FUND = (fid, art, x, y) => ({ id: fid, art, x: x * T, y: y * T });
  const fundArten = ant ? ['tonscherbe', 'muschel', 'glanzstein', 'feder'] : ['zapfen', 'feder', 'glanzstein', 'kleeblatt'];
  const funde = [...b.funde]; for (let i = 0; funde.length < b.funde.length + 16 && i < 2000; i++) { const reg = regionen[1 + (i % 4)]; const x = reg.x0 + 4 + r() * (reg.x1 - reg.x0 - 8), y = reg.y0 + 4 + r() * (reg.y1 - reg.y0 - 8); if (!frei(x, y) || !weitWeg(x, y, 1.5) || funde.some((f) => Math.hypot(f.x / T - x, f.y / T - y) < 8)) continue; if (x > 122 && x < 158 && y > 15 && y < 45) continue; funde.push(FUND((ant ? 'a9-' : 'm9-') + funde.length, fundArten[i % 4], x, y)); }
  // Gegner-Lager je Region (Typen gemischt: Nahkampf, Fernkampf, Unterstützung). stufe aus der Region.
  const lager = [...b.monsterOrte.map((p, i) => ({ x: p.x, y: p.y, stufe: 1, typen: (ant ? [['brocken', 'glutling', 'boeling'], ['pfuetzling', 'boeling'], ['glutling', 'pfuetzling', 'brocken']] : [['glutling', 'boeling'], ['pfuetzling', 'brocken', 'glutling'], ['boeling', 'brocken']])[i % 3] }))];
  const L = (x, y, reg, typen) => lager.push({ x: x * T, y: y * T, stufe: R[reg].stufe, region: reg, typen });
  L(122, 56, 'siedlung', ['glutling', 'schleuderling']); L(160, 8, 'siedlung', ['boeling', 'pfuetzling']);
  L(185, 40, 'berge', ['brocken', 'schleuderling', 'pflegling']); L(210, 30, 'berge', ['boeling', 'funkler', 'brocken']); L(186, 18, 'berge', ['brocken', 'brocken', 'schleuderling']);
  L(30, 80, 'suedwest', ['pfuetzling', 'pflegling', 'glutling']); L(85, 105, 'suedwest', ['glutling', 'funkler']); L(20, 118, 'suedwest', ['boeling', 'pfuetzling', 'schleuderling']);
  L(160, 105, 'suedost', ['glutling', 'funkler', 'pflegling']); L(205, 80, 'suedost', ['brocken', 'schleuderling', 'boeling']); L(210, 118, 'suedost', ['funkler', 'glutling', 'brocken', 'pflegling']);
  for (const l of lager.slice(3)) { const tx = Math.floor(l.x / T), ty = Math.floor(l.y / T); for (let yy = ty - 2; yy <= ty + 2; yy++) for (let xx = tx - 2; xx <= tx + 2; xx++) if (m[yy] && (m[yy][xx] === K.wasser || m[yy][xx] === K.klippe)) m[yy][xx] = grund; }
  for (let i = obj.length - 1; i >= 0; i--) { const o = obj[i]; if (o.art === 'reisestein') continue; if (lager.slice(3).some((l) => Math.hypot(l.x - o.x, l.y - o.y) < 2.2 * T)) obj.splice(i, 1); }
  // Wellen kommen von den Rändern des Siedlungslands
  const wellenStart = [{ x: 164 * T, y: 9 * T }, { x: 163 * T, y: 58 * T }, { x: 116 * T, y: 58 * T }];
  const w = { ...b, w: W, h: H, karte: m, obj: [...b.obj, ...obj], orte, funde, regionen, reisesteine, lager, wellenStart, herz: { x: (HERZ.tx + 0.5) * T, y: (HERZ.ty + 0.5) * T }, bauplaetze: BAUPLAETZE.map((p) => ({ ...p })), gross: true,
    haendler: { start: ant ? { x: 33 * T, y: 40.5 * T } : { x: 42 * T, y: 28.5 * T } } };
  return fertig(w);
}

/** Erreichbarkeit (Breitensuche über begehbare Kacheln) – für Tests: Start → Regionen, Siedlung, Reisesteine. */
export function erreichbar(w, von) {
  const seen = new Uint8Array(w.w * w.h); const q = [[Math.floor(von.x / T), Math.floor((von.y - 1) / T)]]; seen[q[0][1] * w.w + q[0][0]] = 1;
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w.w || ny >= w.h) continue; const i = ny * w.w + nx; if (seen[i]) continue; if (istFest(w, nx * T + T / 2, ny * T + T / 2)) continue; seen[i] = 1; q.push([nx, ny]); } }
  return (p) => { const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 1) / T); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (seen[(ty + dy) * w.w + tx + dx]) return true; return false; };
}
