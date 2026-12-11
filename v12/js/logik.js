// Universal V12 · reine Spiellogik (ohne Three.js, ohne DOM): Editionen, Planeten, Sprungphysik, Bodenerkennung,
// Begleiter-Folgen, Speichern, Pausen-Erinnerung. In Node testbar (tests/v12/logik.test.mjs).

export const SPEICHER_SCHLUESSEL = 'universal-v12-stand';
export const STAND_VERSION = 1;

// Eine Engine, zwei Editionen. Standard: nur der Asteroiden-Laser im Flug. Kids: keine Waffen, keine Kriminalität, keine Gewalt, keine Käufe, Pause nach 45 Minuten.
export const EDITIONEN = {
  standard: { id: 'standard', waffen: true, kriminalitaet: false, gewalt: false, kaeufe: false, freierChat: false, pauseMinuten: 0, uiFaktor: 1 },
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
    begleiter: [], besucht: [], planet: null, nacht: false, outfit: { ...STANDARD_OUTFIT }, auto: AUTOS[0].id, lampe: true, moebelDreh: {},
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
    spielMs: zahl(s.spielMs, 0, 0), pauseMs: zahl(s.pauseMs, 0, 0),
    outfit: pruefeOutfit(s.outfit), auto: auto(s.auto) ? s.auto : n.auto, lampe: s.lampe !== false,
    moebelDreh: s.moebelDreh && typeof s.moebelDreh === 'object' ? Object.fromEntries(Object.entries(s.moebelDreh).filter(([k, v]) => typeof k === 'string' && k.length < 30 && Number.isInteger(v)).slice(0, 40).map(([k, v]) => [k, ((v % 4) + 4) % 4])) : {} };
}
export function lade(speicher) {
  try { const roh = speicher && speicher.getItem(SPEICHER_SCHLUESSEL); return pruefeStand(roh ? JSON.parse(roh) : null); } catch { return neuerStand(); }
}
export function speichere(speicher, stand) {
  try { speicher.setItem(SPEICHER_SCHLUESSEL, JSON.stringify({ ...pruefeStand(stand), v: STAND_VERSION })); return true; } catch { return false; }
}

// ---------- Inhalte nach Edition filtern ----------
// Jeder Inhalt kann Marker tragen: { waffe: true } oder { kriminalitaet: true }. Kids filtert beides immer heraus.
export function erlaubt(ed, inhalt) {
  const e = edition(ed);
  if (!inhalt) return false;
  if (inhalt.waffe && !e.waffen) return false;
  if (inhalt.kriminalitaet && !e.kriminalitaet) return false;
  if (inhalt.gewalt && !e.gewalt) return false;
  return true;
}
export const filtere = (ed, liste) => (liste || []).filter((x) => erlaubt(ed, x));

// ---------- Outfits anprobieren ----------
export const OUTFIT_TEILE = {
  oberteil: [
    { id: 'shirt', name: 'T-Shirt' }, { id: 'pulli', name: 'Kapuzenpulli' }, { id: 'jacke', name: 'Raumfahrerjacke' }, { id: 'hemd', name: 'Hemd' },
  ],
  hose: [{ id: 'jeans', name: 'Jeans' }, { id: 'shorts', name: 'Kurze Hose' }, { id: 'rock', name: 'Rock' }, { id: 'anzug', name: 'Overall' }],
  schuhe: [{ id: 'sneaker', name: 'Turnschuhe' }, { id: 'stiefel', name: 'Stiefel' }, { id: 'sandale', name: 'Sandalen' }],
  kopf: [{ id: 'ohne', name: 'Ohne' }, { id: 'kappe', name: 'Kappe' }, { id: 'muetze', name: 'Mütze' }, { id: 'helm', name: 'Raumhelm' }],
};
export const OUTFIT_FARBEN = [0xe8e8f0, 0x2b2f3a, 0xd9473b, 0xf2b134, 0x3fa34d, 0x3a7bd5, 0x8e5bd6, 0xf07cae, 0x2fc4c4, 0x8a5a33];
export const STANDARD_OUTFIT = { oberteil: 'shirt', hose: 'jeans', schuhe: 'sneaker', kopf: 'ohne', farbeOben: 0x3a7bd5, farbeUnten: 0x2b2f3a, farbeSchuhe: 0xe8e8f0, farbeKopf: 0xd9473b };
export function pruefeOutfit(o) {
  const n = { ...STANDARD_OUTFIT }; if (!o || typeof o !== 'object') return n;
  for (const teil of Object.keys(OUTFIT_TEILE)) if (OUTFIT_TEILE[teil].some((t) => t.id === o[teil])) n[teil] = o[teil];
  for (const f of ['farbeOben', 'farbeUnten', 'farbeSchuhe', 'farbeKopf']) if (OUTFIT_FARBEN.includes(o[f])) n[f] = o[f];
  return n;
}
// Nächstes/voriges Teil einer Kategorie (rundum)
export function blaettere(outfit, teil, schritt = 1) {
  const liste = OUTFIT_TEILE[teil]; if (!liste) return outfit;
  const i = Math.max(0, liste.findIndex((t) => t.id === outfit[teil]));
  return { ...outfit, [teil]: liste[(i + schritt + liste.length) % liste.length].id };
}
export function blaettereFarbe(outfit, feld, schritt = 1) {
  const i = Math.max(0, OUTFIT_FARBEN.indexOf(outfit[feld]));
  return { ...outfit, [feld]: OUTFIT_FARBEN[(i + schritt + OUTFIT_FARBEN.length) % OUTFIT_FARBEN.length] };
}

// ---------- Auto-Gameplay ----------
// Eigene Fahrzeuge (Fantasienamen), Werte für ein einfaches Arcade-Fahrmodell.
export const AUTOS = [
  { id: 'kompakt', name: 'Stadtflitzer', farbe: 0xf2b134, vmax: 22, beschl: 9, lenk: 2.2, laenge: 3.6, breite: 1.7, form: 'kompakt' },
  { id: 'sport', name: 'Neckar-Pfeil', farbe: 0xd9473b, vmax: 34, beschl: 14, lenk: 2.0, laenge: 4.2, breite: 1.85, form: 'sport' },
  { id: 'gelaende', name: 'Waldläufer', farbe: 0x3fa34d, vmax: 20, beschl: 8, lenk: 1.8, laenge: 4.4, breite: 2.0, form: 'gelaende' },
  { id: 'bus', name: 'Kleinbus', farbe: 0x3a7bd5, vmax: 16, beschl: 6, lenk: 1.5, laenge: 5.0, breite: 2.0, form: 'bus' },
];
export function auto(id) { return AUTOS.find((a) => a.id === id) || null; }
export const KIDS_VMAX = 12;
// z = { x, z, winkel, v }; e = { gas (-1..1), lenken (-1..1), bremse (bool) }
export function autoSchritt(z, wagen, e, dt, ed = 'standard') {
  const vmax = edition(ed).id === 'kids' ? Math.min(KIDS_VMAX, wagen.vmax) : wagen.vmax;
  const gas = Math.max(-1, Math.min(1, e.gas || 0));
  if (e.bremse) z.v *= Math.exp(-4 * dt);
  else if (gas) z.v += gas * wagen.beschl * dt;
  else z.v *= Math.exp(-0.9 * dt); // Rollwiderstand
  z.v = Math.max(-vmax * 0.35, Math.min(vmax, z.v));
  if (Math.abs(z.v) < 0.02 && !gas) z.v = 0;
  const lenkFaktor = Math.min(1, Math.abs(z.v) / 4) * Math.sign(z.v);
  z.winkel += (e.lenken || 0) * wagen.lenk * lenkFaktor * dt;
  z.x += Math.sin(z.winkel) * z.v * dt; z.z += Math.cos(z.winkel) * z.v * dt;
  return z;
}
// Kollision mit Rechtecken { x, z, b, t } (achsenparallel): bei Treffer zurück auf alte Position, Tempo dämpfen
export function kollidiert(x, z, r, kisten) {
  for (const k of kisten) if (Math.abs(x - k.x) < k.b / 2 + r && Math.abs(z - k.z) < k.t / 2 + r) return k;
  return null;
}

// ---------- Kartenformat (austauschbar, JSON) ----------
// { format: 'universal-karte', version: 1, name, groesse: [b, t], spawn: [x, z],
//   strassen: [{ von: [x, z], bis: [x, z], breite }], wasser: [{ x, z, b, t }], gruen: [{ x, z, b, t }],
//   gebaeude: [{ x, z, b, t, h, farbe?, dach? }], wahrzeichen: [{ typ: 'burg'|'bruecke'|'kirche'|'turm', x, z, drehung?, name }] }
const istZahl = (v) => typeof v === 'number' && isFinite(v);
const punkt = (p) => Array.isArray(p) && p.length === 2 && p.every(istZahl);
const kiste = (k) => k && istZahl(k.x) && istZahl(k.z) && istZahl(k.b) && istZahl(k.t) && k.b > 0 && k.t > 0;
export const WAHRZEICHEN_TYPEN = ['burg', 'bruecke', 'kirche', 'turm', 'platz'];
export function pruefeKarte(k) {
  const fehler = [];
  if (!k || typeof k !== 'object') return { ok: false, fehler: ['keine Karte'], karte: null };
  if (k.format !== 'universal-karte') fehler.push('format muss "universal-karte" sein');
  if (k.version !== 1) fehler.push('version muss 1 sein');
  if (!Array.isArray(k.groesse) || !punkt(k.groesse)) fehler.push('groesse fehlt');
  const karte = {
    name: typeof k.name === 'string' ? k.name.slice(0, 80) : 'Karte',
    groesse: punkt(k.groesse) ? k.groesse : [200, 200], spawn: punkt(k.spawn) ? k.spawn : [0, 0],
    strassen: (Array.isArray(k.strassen) ? k.strassen : []).filter((s) => s && punkt(s.von) && punkt(s.bis)).map((s) => ({ von: s.von, bis: s.bis, breite: istZahl(s.breite) ? Math.min(30, Math.max(2, s.breite)) : 8, name: typeof s.name === 'string' ? s.name.slice(0, 60) : '' })),
    wasser: (Array.isArray(k.wasser) ? k.wasser : []).filter(kiste),
    gruen: (Array.isArray(k.gruen) ? k.gruen : []).filter(kiste),
    gebaeude: (Array.isArray(k.gebaeude) ? k.gebaeude : []).filter((g) => kiste(g) && istZahl(g.h) && g.h > 0).slice(0, 4000),
    wahrzeichen: (Array.isArray(k.wahrzeichen) ? k.wahrzeichen : []).filter((w) => w && WAHRZEICHEN_TYPEN.includes(w.typ) && istZahl(w.x) && istZahl(w.z)),
  };
  if (!karte.strassen.length && !karte.gebaeude.length) fehler.push('weder Straßen noch Gebäude');
  return { ok: fehler.length === 0, fehler, karte };
}
// Nur relative, gleiche Herkunft: keine fremden Server (Lizenz der Kartendaten ist offen)
export function kartenPfadErlaubt(pfad) {
  return typeof pfad === 'string' && /^(\.\/|\.\.\/)?[a-z0-9_\-/]+\.json$/i.test(pfad) && !pfad.includes('//') && !/^[a-z]+:/i.test(pfad);
}

// ---------- LOD / Qualität ----------
export function qualitaetStufe(wunsch, fpsMittel) {
  if (wunsch === 'hoch' || wunsch === 'niedrig') return wunsch;
  return fpsMittel && fpsMittel < 40 ? 'niedrig' : 'hoch';
}
export const LOD_ABSTAENDE = { hoch: [0, 60, 160], niedrig: [0, 30, 80] };

export const SZENEN = ['hub', 'flug', 'haus', 'garderobe', 'garage', 'stadt'];
export const SZENEN_NAMEN = { hub: 'Raumhafen', flug: 'Raumflug', haus: 'Eigenes Haus', garderobe: 'Outfits anprobieren', garage: 'Garagen', stadt: 'Heidelberg (Platzhalter)' };
