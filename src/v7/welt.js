// V7 · Welten als Kachelkarte (Draufsicht, 3/4-Blick): „Moderne“ (Erde, Dorf, Hafen) und „Antike“ (Küste, Olivenhain, Akropolis).
// Reine Daten und Rechnung, kein DOM. V9: baueWelt erweitert die Karte um vier Regionen (src/v9/grosswelt.js). Feste Karten (gleicher Zufallskeim), damit Tests und Bilder gleich bleiben.
import { erweitereWelt } from '../v9/grosswelt.js';
export const T = 32; // Kachelgröße in Welt-Einheiten
export const KACHEL = { gras: 0, weg: 1, wasser: 2, sand: 3, platz: 4, moos: 5, wald: 6, marmor: 7, trocken: 8, klippe: 9, steg: 10, treppe: 11, feld: 12, huegel: 13, schnee: 14 };
export const FEST_KACHEL = new Set([KACHEL.wasser, KACHEL.klippe]);

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Objekt-Arten: Radius (Kacheln) für die Kollision, fest = blockiert Laufen. */
export const ARTEN = {
  baum: { fest: true }, eiche: { fest: true }, olive: { fest: true }, zypresse: { fest: true },
  haus: { fest: true, flaeche: true }, villa: { fest: true, flaeche: true }, huette: { fest: true, flaeche: true }, tempel: { fest: true, flaeche: true },
  saeule: { fest: true }, laterne: { fest: true }, brunnen: { fest: true, flaeche: true }, schiff: { fest: true, flaeche: true }, bank: { fest: true },
  fels: { fest: true, ziel: true }, dornen: { fest: true, ziel: true }, feuer: { fest: true, ziel: true }, laub: { fest: false, ziel: true }, schale: { fest: true, ziel: true },
  blume: { fest: false, deko: true }, busch: { fest: true },
  // V7-Ausbau: Wahrzeichen und Kulisse der neuen Gebiete
  leuchtturm: { fest: true, flaeche: true }, muehle: { fest: true, flaeche: true }, theater: { fest: true, flaeche: true }, quelle: { fest: true, flaeche: true },
  ruine: { fest: true }, fernrohr: { fest: true }, rebe: { fest: false, deko: true },
  // V9: Rohstoffe und Reisesteine
  beerenbusch: { fest: false, rohstoff: 'nahrung' }, steinhaufen: { fest: true, rohstoff: 'stein' }, kristall: { fest: true, rohstoff: 'kristall' }, reisestein: { fest: true },
};
/** Fund-Arten (kleine Sammelstücke, nur Anzeige, keine Geschichte). */
export const FUND_ARTEN = { muschel: 'Muschel', feder: 'Feder', glanzstein: 'Glanzstein', seestern: 'Seestern', kleeblatt: 'Kleeblatt', tonscherbe: 'Tonscherbe', zapfen: 'Zapfen' };

function leer(w, h, k) { return Array.from({ length: h }, () => new Uint8Array(w).fill(k)); }
function rechteck(m, x0, y0, x1, y1, k) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y] && x >= 0 && x < m[0].length) m[y][x] = k; }
function ellipse(m, cx, cy, rx, ry, k) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 && m[y] && x >= 0 && x < m[0].length) m[y][x] = k; }

/**
 * Baut eine Welt. Rückgabe:
 * { id, w, h, karte (Zeilen Uint8Array), obj [{id,art,x,y,(w,h),zustand}], npc [{id,art,x,y,baum,name}], start {x,y}, anleger {x,y}, monsterOrte, figurOrte }
 * Koordinaten in Welt-Einheiten (Kachel * T), Fußpunkt.
 */
export function baueWelt(id) { return erweitereWelt(id === 'antike' ? antike() : moderne()); }
/** Nur die V7/V8-Grundkarte (112×66), ohne die V9-Regionen. */
export function baueGrundwelt(id) { return id === 'antike' ? antike() : moderne(); }

export function fertig(w) {
  // Zufällig gesetzte Bäume/Büsche dürfen Start, Anleger, Figuren, Gesprächspartner und Monster nicht einsperren
  const frei = [w.start, w.anleger, ...Object.values(w.figurOrte || {}), ...(w.monsterOrte || []), ...(w.npc || []), ...(w.orte || []), ...(w.funde || [])];
  const ZUFALL = new Set(['baum', 'eiche', 'olive', 'zypresse', 'busch', 'blume']);
  w.obj = w.obj.filter((o) => !ZUFALL.has(o.art) || !frei.some((p) => Math.abs(o.x - p.x) < 1.3 * T && Math.abs(o.y - p.y) < 1.3 * T));
  w.fest = Array.from({ length: w.h }, (_, y) => Uint8Array.from(w.karte[y], (k) => (FEST_KACHEL.has(k) ? 1 : 0)));
  let n = 0; for (const o of w.obj) { o.id = o.id || w.id + ':' + o.art + ':' + n++; o.zustand = o.zustand || 'ganz'; }
  for (const o of w.obj) blockSetzen(w, o, true);
  return w;
}
/** Kacheln, die ein Objekt blockiert (Flächen-Objekte: Rechteck, sonst die Kachel am Fuß). */
export function objKacheln(o) {
  if (ARTEN[o.art] && ARTEN[o.art].flaeche) { const l = []; const x0 = Math.floor(o.x / T - o.w / 2 + 0.01), y0 = Math.floor(o.y / T - o.h + 0.01); for (let y = y0; y < y0 + o.h; y++) for (let x = x0; x < x0 + o.w; x++) l.push([x, y]); return l; }
  return [[Math.floor(o.x / T), Math.floor((o.y - 2) / T)]];
}
export function blockSetzen(w, o, an) {
  if (!ARTEN[o.art] || !ARTEN[o.art].fest) return;
  for (const [x, y] of objKacheln(o)) if (w.fest[y] && x >= 0 && x < w.w) w.fest[y][x] = an ? 2 : (FEST_KACHEL.has(w.karte[y][x]) ? 1 : 0);
}
export function istFest(w, px, py) {
  const x = Math.floor(px / T), y = Math.floor(py / T);
  if (x < 0 || y < 0 || x >= w.w || y >= w.h) return true;
  return w.fest[y][x] > 0 && !(w.karte[y][x] === KACHEL.steg && w.fest[y][x] === 1);
}
const P = (tx, ty) => ({ x: tx * T, y: ty * T });
const ORT = (id, name, tx, ty, r = 3) => ({ id, name, x: tx * T, y: ty * T, r });
const FUND = (id, art, tx, ty) => ({ id, art, x: tx * T, y: ty * T });
/** Zufällige Bäume/Büsche in einem Rechteck, nur auf erlaubten Kacheln und mit Abstand zu anderen Objekten. */
function streuen(m, obj, add, r, n, x0, y0, x1, y1, kacheln, arten) {
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); const tx = Math.floor(x), ty = Math.floor(y);
    if (!m[ty] || !kacheln.includes(m[ty][tx])) continue;
    if (obj.some((o) => Math.hypot(o.x / T - x, o.y / T - y) < 2.2)) continue;
    add(arten[Math.floor(r() * arten.length)], x, y, { v: Math.floor(r() * 3) });
  }
}

function moderne() {
  const W = 112, H = 66, r = rng(7); const m = leer(W, H, KACHEL.gras); const obj = [];
  const add = (art, tx, ty, extra = {}) => obj.push({ art, x: tx * T, y: ty * T, ...extra });
  // Meer und Strand im Süden, Teich im Nordosten
  rechteck(m, 0, 43, W - 1, 45, KACHEL.sand); rechteck(m, 0, 46, W - 1, H - 1, KACHEL.wasser);
  for (let x = 0; x < 72; x++) if (r() < 0.35) m[45][x] = KACHEL.wasser;
  ellipse(m, 58, 9, 6.5, 3.6, KACHEL.wasser);
  // Wald im Westen
  rechteck(m, 0, 0, 19, 42, KACHEL.wald);
  // Straßen und Platz
  rechteck(m, 18, 24, W - 1, 25, KACHEL.weg); rechteck(m, 40, 6, 41, 44, KACHEL.weg);
  rechteck(m, 32, 18, 49, 31, KACHEL.platz);
  // Pfad aus hellem Moos zur schwarzen Hütte (Wolf-Dialog: „nach Westen“)
  rechteck(m, 9, 24, 19, 25, KACHEL.moos); rechteck(m, 9, 13, 10, 25, KACHEL.moos);
  // Steg ins Meer
  rechteck(m, 40, 44, 41, 51, KACHEL.steg);
  // Häuser am Platz
  const dach = ['#c8402e', '#2e6fc8', '#d89a2e', '#3a9a5a', '#8a4ac8', '#c8402e', '#2e9ac8', '#d86a2e'];
  [[28, 19], [28, 30], [53, 19], [53, 30], [35, 15], [46, 15], [35, 35], [46, 35]].forEach(([x, y], i) => add('haus', x, y, { w: 4, h: 3, dach: dach[i] }));
  add('brunnen', 40.5, 22.6, { w: 2, h: 1 });
  for (const [x, y] of [[32.5, 18.6], [49.5, 18.6], [32.5, 31.6], [49.5, 31.6], [42.6, 10], [42.6, 38]]) add('laterne', x, y);
  // Hütte (schwarz) im Wald, Wald-Bäume
  add('huette', 9, 12, { w: 4, h: 3 });
  for (let y = 1; y < 42; y++) for (let x = 0; x < 19; x++) {
    if (m[y][x] !== KACHEL.wald) continue; if (Math.abs(x - 9.5) < 4 && y > 7 && y < 17) continue; if (y >= 22 && y <= 27 && x > 6) continue;
    if (x >= 15 && y >= 28 && y <= 33) continue; // Lichtung (Wolf)
    if (r() < 0.34) add(r() < 0.5 ? 'baum' : 'eiche', x + 0.3 + r() * 0.4, y + 0.6 + r() * 0.3);
  }
  // Park mit Laub, Bänken und Bäumen
  for (const [x, y] of [[23, 34], [27, 37], [22, 39], [30, 40], [25, 41]]) add('baum', x, y);
  for (const [x, y] of [[24, 36], [26, 39.4], [28.6, 35.6], [23.2, 40.6], [31, 37.6]]) add('laub', x, y);
  add('bank', 27, 33.4); add('bank', 31.5, 34.2);
  // Felsen im Osten (Erde bricht sie)
  for (const [x, y] of [[60, 30], [61, 30.6], [63, 33], [64, 33.4], [66, 36], [59, 38], [62, 40], [67, 31], [57, 34], [65, 39.4]]) add('fels', x, y);
  // Dornen am Waldrand (Feuer brennt sie weg)
  for (let y = 28; y <= 33; y++) add('dornen', 20.5, y + 0.7);
  for (const [x, y] of [[50, 4], [51, 4.4], [52, 5]]) add('dornen', x, y);
  // Feuer (Wasser löscht sie)
  for (const [x, y] of [[30, 44.4], [54, 44.2], [24, 7], [63, 21]]) add('feuer', x, y);
  // Bäume und Blumen auf den Wiesen
  for (let i = 0; i < 70; i++) { const x = 20 + r() * 50, y = 1 + r() * 41; const tx = Math.floor(x), ty = Math.floor(y); if (m[ty][tx] !== KACHEL.gras) continue; if (obj.some((o) => Math.hypot(o.x / T - x, o.y / T - y) < 2.2)) continue; add(r() < 0.25 ? 'busch' : 'blume', x, y, { v: Math.floor(r() * 3) }); }
  for (const [x, y] of [[22, 12], [27, 9], [33, 4], [60, 17], [68, 12], [66, 24], [52, 42], [24, 21], [57, 26], [69, 42]]) add('baum', x, y);
  // ---------- V7-Ausbau Osten: Felder, Windmühle, Aussichtshügel, See mit Brücke, Blumenwiese, Leuchtturm; Insel im Süden
  const q = rng(71);
  for (let x = 72; x < W; x++) if (q() < 0.3) m[45][x] = KACHEL.wasser;
  rechteck(m, 75, 4, 87, 17, KACHEL.feld); rechteck(m, 75, 10, 87, 10, KACHEL.moos);
  ellipse(m, 102, 9, 8.5, 6.2, KACHEL.huegel);
  rechteck(m, 88, 2, 89, 42, KACHEL.weg);
  ellipse(m, 80, 35, 6.5, 4.4, KACHEL.wasser); rechteck(m, 72, 34, 88, 35, KACHEL.steg);
  rechteck(m, 99, 40, 109, 45, KACHEL.sand); ellipse(m, 104.5, 47.5, 5, 3.2, KACHEL.sand); rechteck(m, 104, 30, 105, 41, KACHEL.weg);
  for (let x = 90; x < 104; x++) m[30][x] = KACHEL.weg;
  ellipse(m, 64, 58, 7.2, 4.2, KACHEL.sand); ellipse(m, 64, 58, 4.4, 2.4, KACHEL.gras); rechteck(m, 62, 46, 63, 54, KACHEL.steg);
  add('muehle', 93.5, 13, { w: 3, h: 3 });
  add('fernrohr', 103, 6.6); add('bank', 99.6, 7.6);
  add('leuchtturm', 104.5, 47.2, { w: 2, h: 2 });
  for (const [x, y] of [[76, 3], [80, 3.2], [84, 3], [92, 4], [96, 17], [109, 15]]) add('busch', x, y);
  for (const [x, y] of [[74, 28], [86, 29], [75, 41], [86, 41.2], [92, 37], [96, 41], [110, 36], [93, 22], [110, 20]]) add('eiche', x, y);
  for (let i = 0; i < 70; i++) { const x = 95 + q() * 15, y = 19 + q() * 14; if (m[Math.floor(y)][Math.floor(x)] !== KACHEL.gras) continue; if (obj.some((o) => Math.hypot(o.x / T - x, o.y / T - y) < 1.1)) continue; add('blume', x, y, { v: Math.floor(q() * 3) }); }
  streuen(m, obj, add, q, 40, 72, 1, 111, 43, [KACHEL.gras], ['baum', 'baum', 'busch']);
  for (const [x, y] of [[96, 12], [97, 14], [108, 11], [107.6, 4]]) add('fels', x, y);
  for (const [x, y] of [[98, 27], [101, 31.6], [107, 26], [96, 24]]) add('laub', x, y);
  for (const [x, y] of [[100, 43.4], [108, 43]]) add('feuer', x, y);
  for (const [x, y] of [[78, 21], [79, 21.4], [80, 21]]) add('dornen', x, y);
  for (const [x, y] of [[61.4, 57.4], [67, 56.8]]) add('baum', x, y);
  add('schiff', 44.5, 50.2, { w: 3, h: 2 });
  const npc = [
    { id: 'kapitaen', art: 'kapitaen', ...P(40.5, 49.6), baum: 'v5-kapitaen-erde', name: 'Kapitän' },
    { id: 'wolf', art: 'wolf', ...P(17, 30.6), baum: 'wolf-wald', name: 'Weißer Wolf' },
  ];
  return fertig({ id: 'moderne', w: W, h: H, karte: m, obj, npc, start: P(40.5, 27.5), anleger: P(40.5, 46.6),
    monsterOrte: [P(62, 35), P(13, 35), P(61, 14)],
    figurOrte: { doris: P(36, 27), robinhood: P(15, 25), simon: P(46, 43.6), christine: P(11.6, 15.4), magiceric: P(9, 15), maya: P(29, 37.6), siva: P(39, 28.5) },
    orte: [ORT('dorfplatz', 'Dorfplatz', 40.5, 25), ORT('hafen', 'Hafen', 40.5, 46.5), ORT('park', 'Park', 26, 37.5), ORT('huette', 'Hütte im Wald', 9, 15.5),
      ORT('lichtung', 'Lichtung', 17, 30.5), ORT('felsen', 'Felsenfeld', 62, 35.5), ORT('teich', 'Teich', 58, 14), ORT('strand', 'Strand', 22, 44),
      ORT('felder', 'Felder', 81, 10.5), ORT('muehle', 'Windmühle', 93.5, 15), ORT('huegel', 'Aussichtshügel', 101.5, 8), ORT('see', 'See mit Brücke', 80, 35),
      ORT('wiese', 'Blumenwiese', 102, 22), ORT('leuchtturm', 'Leuchtturm', 104.5, 44), ORT('insel', 'Insel', 64, 57)],
    funde: [FUND('m1', 'muschel', 12, 44.4), FUND('m2', 'muschel', 33, 44), FUND('m3', 'seestern', 68.5, 59), FUND('m4', 'feder', 5, 21.5), FUND('m5', 'zapfen', 14, 6.5),
      FUND('m6', 'kleeblatt', 24, 38.5), FUND('m7', 'glanzstein', 64.5, 37.5), FUND('m8', 'feder', 58, 15), FUND('m9', 'kleeblatt', 83.5, 7.5), FUND('m10', 'glanzstein', 105, 9.5),
      FUND('m11', 'feder', 83, 35.4), FUND('m12', 'kleeblatt', 108, 30), FUND('m13', 'muschel', 108.5, 46.5), FUND('m14', 'glanzstein', 110, 3), FUND('m15', 'zapfen', 74, 22)] });
}

function antike() {
  const W = 112, H = 66, r = rng(11); const m = leer(W, H, KACHEL.trocken); const obj = [];
  const add = (art, tx, ty, extra = {}) => obj.push({ art, x: tx * T, y: ty * T, ...extra });
  // Meer im Westen und Süden, Sandstrand
  rechteck(m, 0, 0, 5, H - 1, KACHEL.sand); rechteck(m, 0, 41, W - 1, 45, KACHEL.sand);
  rechteck(m, 0, 0, 3, H - 1, KACHEL.wasser); rechteck(m, 0, 46, W - 1, H - 1, KACHEL.wasser);
  for (let y = 0; y < H; y++) if (r() < 0.3) m[y][4] = KACHEL.wasser;
  for (let i = 0; i < 26; i++) ellipse(m, 8 + r() * 60, 14 + r() * 26, 1.5 + r() * 2.5, 1 + r() * 1.6, KACHEL.sand);
  // Akropolis-Plateau mit Klippe und Treppe
  rechteck(m, 33, 1, 55, 11, KACHEL.marmor); rechteck(m, 33, 12, 55, 13, KACHEL.klippe); rechteck(m, 43, 12, 45, 13, KACHEL.treppe);
  // Wege und Agora
  rechteck(m, 30, 14, 31, 44, KACHEL.weg); rechteck(m, 8, 26, 66, 27, KACHEL.weg); rechteck(m, 32, 14, 45, 15, KACHEL.weg);
  rechteck(m, 35, 19, 53, 32, KACHEL.marmor);
  rechteck(m, 30, 44, 31, 51, KACHEL.steg);
  // Tempel, Säulen der Agora (Stoa oben), Feuerschalen
  add('tempel', 44, 8, { w: 7, h: 4 });
  for (let x = 36; x <= 52; x += 2) add('saeule', x + 0.5, 19.8);
  for (const y of [23, 27, 31]) { add('saeule', 35.5, y + 0.8); add('saeule', 52.5, y + 0.8); }
  for (const [x, y] of [[42.4, 14.6], [46.6, 14.6], [40, 10.4], [48.6, 10.4]]) add('schale', x, y);
  for (const [x, y] of [[38, 4], [50, 4], [36, 9], [53, 9]]) add('zypresse', x, y);
  // Olivenhain im Westen
  for (let y = 29; y <= 40; y += 3) for (let x = 8; x <= 26; x += 3) { if (r() < 0.12) continue; add('olive', x + r() * 0.8, y + r() * 0.8); }
  for (const [x, y] of [[10, 31.4], [16, 34.6], [22, 31.2], [13, 38.4], [25, 37.4]]) add('laub', x, y);
  for (const [x, y] of [[19, 36.4], [11, 34.4]]) add('feuer', x, y);
  // Häuser (weiß) östlich der Agora
  [[58, 18], [63, 18], [58, 23], [63, 23], [24, 18], [19, 18]].forEach(([x, y]) => add('villa', x, y, { w: 4, h: 3 }));
  // Felsen und Dornen im Osten und Norden
  for (const [x, y] of [[60, 32], [61, 32.6], [64, 35], [66, 31], [62, 38], [58, 36], [67, 38.6], [12, 12], [14, 9], [20, 7]]) add('fels', x, y);
  for (const [x, y] of [[26, 22], [27, 22.4], [28, 22], [56, 12], [57, 12.4], [58, 12]]) add('dornen', x, y);
  for (const [x, y] of [[54, 42.4], [22, 43]]) add('feuer', x, y);
  for (let i = 0; i < 40; i++) { const x = 6 + r() * 64, y = 15 + r() * 26; const tx = Math.floor(x), ty = Math.floor(y); if (![KACHEL.trocken, KACHEL.sand].includes(m[ty][tx])) continue; if (obj.some((o) => Math.hypot(o.x / T - x, o.y / T - y) < 2.4)) continue; add(r() < 0.4 ? 'zypresse' : 'busch', x, y, { v: Math.floor(r() * 3) }); }
  // ---------- V7-Ausbau Osten: Theater, Weinberg, Ruinen, Quelle, Leuchtturm an der Mole; Insel im Süden
  const q = rng(113);
  rechteck(m, 66, 26, 109, 27, KACHEL.weg);
  rechteck(m, 80, 4, 98, 17, KACHEL.marmor); rechteck(m, 89, 15, 90, 25, KACHEL.weg);
  rechteck(m, 74, 31, 86, 40, KACHEL.feld);
  rechteck(m, 100, 15, 101, 25, KACHEL.weg); rechteck(m, 100, 28, 101, 52, KACHEL.weg);
  ellipse(m, 100.5, 54, 3.2, 2.4, KACHEL.marmor);
  ellipse(m, 57, 58, 7.2, 4.2, KACHEL.sand); ellipse(m, 57, 58, 4.4, 2.4, KACHEL.trocken); rechteck(m, 56, 46, 57, 54, KACHEL.steg);
  add('theater', 89, 13, { w: 10, h: 6 });
  for (const [x, y] of [[81.5, 6], [96.5, 6], [81.5, 15], [96.5, 15]]) add('zypresse', x, y);
  for (let y = 32; y <= 40; y += 2) for (let x = 75; x <= 86; x += 1.5) { if (Math.floor(x) % 4 === 0) continue; add('rebe', x, y + 0.6); }
  [[95, 31], [97.5, 33], [104, 31.4], [106, 34], [96, 37], [103, 38], [107.5, 38.4], [99, 35.2]].forEach(([x, y], i) => add('ruine', x, y, { v: i % 3 }));
  for (const [x, y] of [[94.5, 34.8], [108.5, 31.6]]) add('saeule', x, y);
  add('quelle', 104.5, 19.2, { w: 2, h: 1 });
  for (const [x, y] of [[102.6, 16], [106.6, 16], [107, 21.6]]) add('zypresse', x, y);
  add('leuchtturm', 100.5, 55.2, { w: 2, h: 2 });
  streuen(m, obj, add, q, 46, 68, 15, 111, 41, [KACHEL.trocken, KACHEL.sand], ['zypresse', 'olive', 'busch']);
  for (const [x, y] of [[93, 40.6], [109, 28.8], [70, 20]]) add('fels', x, y);
  for (const [x, y] of [[103.6, 22.4], [104.6, 22.6], [105.6, 22.4]]) add('dornen', x, y);
  for (const [x, y] of [[78, 34.6], [84, 38.6]]) add('laub', x, y);
  for (const [x, y] of [[102.4, 47], [99, 44.2]]) add('feuer', x, y);
  for (const [x, y] of [[54.6, 57.6], [59.4, 57.2]]) add('olive', x, y);
  add('schiff', 34.5, 50.2, { w: 3, h: 2 });
  const npc = [
    { id: 'kapitaen', art: 'kapitaen', ...P(30.5, 49.6), baum: 'v5-kapitaen-antike', name: 'Kapitän' },
    { id: 'sokrates', art: 'sokrates', ...P(39, 7.8), baum: 'v5-sokrates', name: 'Sokrates' },
    { id: 'waechter', art: 'waechter', ...P(49.6, 7.6), baum: 'bewohner-waechter-antike', name: 'Tempelwächter' },
    { id: 'haendler', art: 'haendler', ...P(44, 25.6), baum: 'haendler-forum-antike', name: 'Händler am Forum' },
    { id: 'gelehrte', art: 'gelehrte', ...P(38.5, 21.8), baum: 'bewohner-gelehrte-antike', name: 'Gelehrte' },
  ];
  return fertig({ id: 'antike', w: W, h: H, karte: m, obj, npc, start: P(30.5, 40.5), anleger: P(30.5, 46.6),
    monsterOrte: [P(62, 29), P(14, 21), P(58, 41)],
    figurOrte: { doris: P(40, 30), robinhood: P(18, 33), simon: P(26, 43.4), christine: P(48, 30.6), magiceric: P(46.6, 30), maya: P(36.5, 17), siva: P(32.4, 38) },
    orte: [ORT('agora', 'Agora', 44, 26.5), ORT('akropolis', 'Akropolis', 37.5, 5), ORT('tempel', 'Tempel', 44, 10), ORT('olivenhain', 'Olivenhain', 17, 35),
      ORT('hafen', 'Hafen', 30.5, 46.5), ORT('westkueste', 'Westküste', 7, 18), ORT('haeuser', 'Weiße Häuser', 60.5, 21), ORT('felsen', 'Felsen', 62, 34.5),
      ORT('theater', 'Theater', 89, 15.5), ORT('weinberg', 'Weinberg', 80, 36), ORT('ruinen', 'Ruinen', 101, 34.5), ORT('quelle', 'Quelle', 104.5, 20.5),
      ORT('leuchtturm', 'Leuchtturm', 100.5, 51.5), ORT('insel', 'Insel', 57, 57)],
    funde: [FUND('a1', 'muschel', 6, 30), FUND('a2', 'tonscherbe', 41, 3), FUND('a3', 'tonscherbe', 52, 30.5), FUND('a4', 'feder', 21, 39.6), FUND('a5', 'muschel', 15, 44),
      FUND('a6', 'glanzstein', 65, 37), FUND('a7', 'tonscherbe', 82.5, 10), FUND('a8', 'kleeblatt', 81.5, 39.6), FUND('a9', 'tonscherbe', 98, 39.4), FUND('a10', 'glanzstein', 108, 18),
      FUND('a11', 'seestern', 61.5, 59), FUND('a12', 'muschel', 103.5, 43), FUND('a13', 'feder', 72, 30), FUND('a14', 'glanzstein', 92.5, 26.5)] });
}
