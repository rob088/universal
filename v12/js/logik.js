// Universal V12 · reine Spiellogik (ohne Three.js, ohne DOM): Editionen, Planeten, Sprungphysik, Bodenerkennung,
// Begleiter-Folgen, Speichern, Pausen-Erinnerung. In Node testbar (tests/v12/logik.test.mjs).

export const SPEICHER_SCHLUESSEL = 'universal-v12-stand';
export const STAND_VERSION = 1;

// Eine Engine, zwei Editionen. Kids: keine Waffen, keine Kriminalität, keine Gewalt, keine Käufe, Pause nach 45 Minuten.
export const EDITIONEN = {
  standard: { id: 'standard', waffen: false, kriminalitaet: false, gewalt: false, kaeufe: false, freierChat: false, pauseMinuten: 0, uiFaktor: 1 },
  kids: { id: 'kids', waffen: false, kriminalitaet: false, gewalt: false, kaeufe: false, freierChat: false, pauseMinuten: 45, uiFaktor: 1.2 },
};
export function edition(id) { return EDITIONEN[id] || EDITIONEN.standard; }

// Planeten der Sternenkarte (eigene Namen). Position in der Karte (x,y,z), Farben im Code.
export const PLANETEN = [
  { id: 'aurora', name: 'Aurora-Mond', farbe: 0x7fd6ff, boden: 0x9fb8d8, himmel: 0x1c2b55, pos: [-14, 3, -10], radius: 2.2 },
  { id: 'glut', name: 'Glutstein', farbe: 0xff7a3d, boden: 0xb0553a, himmel: 0x3a1410, pos: [12, -2, -14], radius: 2.8 },
  { id: 'garten', name: 'Nebelgarten', farbe: 0x7be08a, boden: 0x4f9a5a, himmel: 0x10301c, pos: [4, 6, 12], radius: 2.0 },
  { id: 'riff', name: 'Kristallriff', farbe: 0xc58cff, boden: 0x8a6ab8, himmel: 0x241336, pos: [-10, -5, 14], radius: 2.5 },
];
export function planet(id) { return PLANETEN.find((p) => p.id === id) || null; }

// ---------- Physik ----------
export const PHYSIK = { schwerkraft: 24, sprung: 9.2, geh: 3.2, lauf: 6.4, stufe: 0.35 };

// Plattform = Quader { x, z, b, t, oben } (Mitte x/z, Breite b, Tiefe t, Oberkante oben)
export function bodenHoehe(plattformen, x, z, y = Infinity) {
  let h = -Infinity;
  for (const p of plattformen) {
    if (Math.abs(x - p.x) <= p.b / 2 && Math.abs(z - p.z) <= p.t / 2 && p.oben <= y + PHYSIK.stufe && p.oben > h) h = p.oben;
  }
  return h;
}

// Ein Physik-Schritt. k = { x, y, z, vy, amBoden }; eingabe = { dx, dz, rennen, springen } (dx/dz Weltrichtung, Länge ≤ 1)
export function physikSchritt(k, eingabe, dt, plattformen, grenze = Infinity) {
  const tempo = eingabe.rennen ? PHYSIK.lauf : PHYSIK.geh;
  let nx = k.x + (eingabe.dx || 0) * tempo * dt, nz = k.z + (eingabe.dz || 0) * tempo * dt;
  const r = Math.hypot(nx, nz); if (r > grenze) { nx *= grenze / r; nz *= grenze / r; }
  k.x = nx; k.z = nz;
  if (eingabe.springen && k.amBoden) { k.vy = PHYSIK.sprung; k.amBoden = false; }
  k.vy -= PHYSIK.schwerkraft * dt; k.y += k.vy * dt;
  const boden = bodenHoehe(plattformen, k.x, k.z, k.y - k.vy * dt);
  if (k.y <= boden) { k.y = boden; k.vy = 0; k.amBoden = true; } else k.amBoden = false;
  if (k.y < -30) { k.gefallen = true; }
  return k;
}

// Animationszustand aus Bewegung
export function animZustand(k, tempo) {
  if (!k.amBoden) return 'springen';
  if (tempo > PHYSIK.geh + 0.5) return 'rennen';
  if (tempo > 0.2) return 'gehen';
  return 'stehen';
}

// ---------- Begleiter (weiches Folgen, lerp) ----------
export function folgeSchritt(b, ziel, dt, abstand = 1.6, weich = 4) {
  const dx = ziel.x - b.x, dz = ziel.z - b.z, d = Math.hypot(dx, dz);
  if (d > abstand) {
    const f = 1 - Math.exp(-weich * dt), zx = ziel.x - (dx / d) * abstand, zz = ziel.z - (dz / d) * abstand;
    b.x += (zx - b.x) * f; b.z += (zz - b.z) * f;
  }
  b.y += (ziel.y - b.y) * (1 - Math.exp(-weich * dt));
  if (d > 0.01) b.blick = Math.atan2(dx, dz);
  if (d > 25) { b.x = ziel.x - 1; b.z = ziel.z - 1; b.y = ziel.y; } // zu weit weg: nachholen
  return b;
}

// ---------- Flug ----------
export function flugPunkt(start, ziel, t) {
  const u = Math.min(1, Math.max(0, t)), m = [(start[0] + ziel[0]) / 2, Math.max(start[1], ziel[1]) + 8, (start[2] + ziel[2]) / 2];
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
  return [a * start[0] + b * m[0] + c * ziel[0], a * start[1] + b * m[1] + c * ziel[1], a * start[2] + b * m[2] + c * ziel[2]];
}
export const glatt = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

export function imKreis(pos, mitte, r) { return Math.hypot(pos.x - mitte.x, pos.z - mitte.z) <= r; }

// ---------- Pausen-Erinnerung (Kids: 45 Minuten) ----------
export function pauseFaellig(ed, spielMs, letzteErinnerungMs = 0) {
  const m = edition(ed).pauseMinuten; if (!m) return false;
  return spielMs - letzteErinnerungMs >= m * 60000;
}

// ---------- Speichern ----------
export function neuerStand() {
  return { v: STAND_VERSION, figur: 'user_male', stil: 'toon', edition: 'standard', qualitaet: 'auto',
    begleiter: [], besucht: [], planet: null, nacht: false,
    hubPos: { x: 0, z: 4 }, planetPos: null, spielMs: 0, pauseMs: 0 };
}
const zahl = (v, d, lo = -1e9, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
export function pruefeStand(s) {
  const n = neuerStand(); if (!s || typeof s !== 'object') return n;
  return { ...n, figur: typeof s.figur === 'string' && s.figur.length < 40 ? s.figur : n.figur,
    stil: s.stil === 'real' ? 'real' : 'toon', edition: s.edition === 'kids' ? 'kids' : 'standard',
    qualitaet: ['auto', 'hoch', 'niedrig'].includes(s.qualitaet) ? s.qualitaet : 'auto',
    begleiter: Array.isArray(s.begleiter) ? s.begleiter.filter((b) => typeof b === 'string').slice(0, 50) : [],
    besucht: Array.isArray(s.besucht) ? s.besucht.filter((p) => planet(p)) : [],
    planet: planet(s.planet) ? s.planet : null, nacht: !!s.nacht,
    hubPos: s.hubPos && typeof s.hubPos === 'object' ? { x: zahl(s.hubPos.x, 0, -20, 20), z: zahl(s.hubPos.z, 4, -20, 20) } : n.hubPos,
    planetPos: s.planetPos && typeof s.planetPos === 'object' ? { x: zahl(s.planetPos.x, 0, -60, 60), z: zahl(s.planetPos.z, 0, -60, 60) } : null,
    spielMs: zahl(s.spielMs, 0, 0), pauseMs: zahl(s.pauseMs, 0, 0) };
}
export function lade(speicher) {
  try { const roh = speicher && speicher.getItem(SPEICHER_SCHLUESSEL); return pruefeStand(roh ? JSON.parse(roh) : null); } catch { return neuerStand(); }
}
export function speichere(speicher, stand) {
  try { speicher.setItem(SPEICHER_SCHLUESSEL, JSON.stringify({ ...pruefeStand(stand), v: STAND_VERSION })); return true; } catch { return false; }
}
