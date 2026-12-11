// V9 · Regeln als reine Rechnung (kein DOM): neue Gegnerarten, Gefahrenstufen je Region, Element-Kombos, Rohstoffe,
// Gebäude, Epochen, Helfer (Einheiten) und Verteidigungswellen. Wird im Spiel und in den Node-Tests (tests/v9) benutzt.
// Familienfreundlich: Wildlinge „puffen“ weg, Helfer „ruhen sich aus“ statt zu fallen, Gebäude werden nur „angekratzt“.

/** Neue Gegnerarten: Fernkampf (werfen) und Unterstützung (heilen andere Wildlinge). */
export const GEGNER9 = {
  schleuderling: { name: 'Schleuderling', element: 'erde',  leben: 6, farbe: '#c89a62', dunkel: '#7a5630', tempo: 1.8, fern: true, wurf: 'stein' },
  funkler:       { name: 'Funkler',       element: 'feuer', leben: 5, farbe: '#ffb04a', dunkel: '#b8601c', tempo: 2.0, fern: true, wurf: 'funke' },
  pflegling:     { name: 'Pflegling',     element: 'wasser', leben: 7, farbe: '#7fd6b8', dunkel: '#2e8a6c', tempo: 1.7, heiler: true },
};

/** Gefahrenstufe (1–4) macht Wildlinge zäher und härter – sanft ansteigend. */
export const stufeLeben = (grund, stufe = 1) => Math.round(grund * (1 + 0.35 * (Math.max(1, stufe) - 1)));
export const stufeSchaden = (grund, stufe = 1) => grund + Math.floor((Math.max(1, stufe) - 1) / 2);
/** Ausholzeit: leichte Gegner (Stufe 1) holen länger aus – mehr Zeit zum Ausweichen am Anfang. */
export const ausholZeit = (stufe = 1) => (stufe <= 1 ? 0.68 : stufe === 2 ? 0.6 : 0.52);

// ---------- Ausweichen ----------
export const AUSWEICHEN = { dauer: 0.3, tempo: 11, schutz: 0.42, abklingen: 0.8 };

// ---------- Element-Kombos ----------
/** Zwei verschiedene Elemente kurz nacheinander auf denselben Gegner → Kombo. */
export const KOMBO_FENSTER = 1.5;
export const KOMBOS = {
  dampf:      { name: 'Dampf',      elemente: ['wasser', 'feuer'], wirkung: 'betaeuben', dauer: 1.6, plus: 2, text: 'DAMPF!', farbe: '#e8f4ff' },
  schlamm:    { name: 'Schlamm',    elemente: ['erde', 'wasser'],  wirkung: 'bremsen',   dauer: 3.0, plus: 1, text: 'SCHLAMM!', farbe: '#a88a5a' },
  feuersturm: { name: 'Feuersturm', elemente: ['feuer', 'luft'],   wirkung: 'flaeche',   radius: 2.2, plus: 2, text: 'FEUERSTURM!', farbe: '#ff8a3a' },
  sandsturm:  { name: 'Sandsturm',  elemente: ['erde', 'luft'],    wirkung: 'wegstossen', dauer: 0.8, plus: 1, text: 'SANDSTURM!', farbe: '#e8d08a' },
  // Wasser+Luft und Feuer+Erde: Nebel und Glut (für Figuren mit diesen Paaren)
  nebel:      { name: 'Nebel',      elemente: ['wasser', 'luft'],  wirkung: 'betaeuben', dauer: 1.2, plus: 1, text: 'NEBEL!', farbe: '#d8eef4' },
  glut:       { name: 'Glut',       elemente: ['feuer', 'erde'],   wirkung: 'flaeche',   radius: 1.6, plus: 2, text: 'GLUT!', farbe: '#ff6a3a' },
};
/** Kombo aus zwei Elementen (Reihenfolge egal) oder null. */
export function komboAus(a, b) {
  if (!a || !b || a === b) return null;
  for (const [id, k] of Object.entries(KOMBOS)) if (k.elemente.includes(a) && k.elemente.includes(b)) return { id, ...k };
  return null;
}
/** Serie: gleiches Element mehrmals schnell nacheinander (für Figuren mit nur einem Element). Bonus ab dem 3. Treffer. */
export const serienBonus = (anzahl) => (anzahl >= 3 ? 1 + Math.floor((anzahl - 3) / 3) : 0);

// ---------- Rohstoffe ----------
export const ROHSTOFFE = ['holz', 'stein', 'nahrung', 'kristall'];
export const ROH_NAME = { holz: 'Holz', stein: 'Stein', nahrung: 'Nahrung', kristall: 'Kristall' };
/** Welche Objekt-Art liefert welchen Rohstoff, wie viel Vorrat sie hat und wie schnell sie nachwächst (Sekunden je Einheit). */
export const QUELLEN = {
  baum: { res: 'holz', vorrat: 12 }, eiche: { res: 'holz', vorrat: 16 }, olive: { res: 'holz', vorrat: 10 }, zypresse: { res: 'holz', vorrat: 10 },
  steinhaufen: { res: 'stein', vorrat: 20 }, beerenbusch: { res: 'nahrung', vorrat: 10 }, kristall: { res: 'kristall', vorrat: 6 },
};
export const NACHWACHSEN = 6;
export const sammelMenge = (res, lagerStufe = 0) => (res === 'kristall' ? 1 : (res === 'stein' ? 2 : 3) + lagerStufe);

// ---------- Epochen ----------
export const EPOCHEN = [
  { id: 'urzeit', name: 'Urzeit', kosten: null, braucht: [] },
  { id: 'antike', name: 'Antike', kosten: { holz: 60, stein: 30, nahrung: 40 }, braucht: ['haus', 'lager'] },
  { id: 'mittelalter', name: 'Mittelalter', kosten: { holz: 120, stein: 80, nahrung: 80, kristall: 10 }, braucht: ['werkstatt', 'turm'] },
  { id: 'moderne', name: 'Moderne', kosten: { holz: 200, stein: 150, nahrung: 150, kristall: 40 }, braucht: ['tempel'] },
];
export const epocheIndex = (id) => EPOCHEN.findIndex((e) => e.id === id);

// ---------- Gebäude ----------
export const GEBAEUDE = {
  haus:      { name: 'Haus',      kosten: { holz: 20, stein: 5 },                 ab: 'urzeit',  text: 'Platz für 2 Helfer je Stufe' },
  lager:     { name: 'Lager',     kosten: { holz: 25 },                           ab: 'urzeit',  text: 'Mehr Ertrag beim Sammeln, Helfer liefern hier ab' },
  werkstatt: { name: 'Werkstatt', kosten: { holz: 30, stein: 20 },                ab: 'antike',  text: 'Bildet Wächter aus, Helfer werden stärker' },
  turm:      { name: 'Turm',      kosten: { holz: 20, stein: 35 },                ab: 'antike',  text: 'Schießt auf Wildlinge, bildet Bogenschützen aus' },
  tempel:    { name: 'Tempel',    kosten: { stein: 50, nahrung: 20, kristall: 8 }, ab: 'mittelalter', text: 'Heilt dich und die Helfer, bringt Kristall' },
};
export const GEBAEUDE_LEBEN = { haus: 30, lager: 30, werkstatt: 40, turm: 50, tempel: 45, herz: 80 };
/** Höchste Ausbaustufe hängt von der Epoche ab: Urzeit 1, Antike 2, ab Mittelalter 3. */
export const maxGebaeudeStufe = (epoche) => Math.min(3, Math.max(1, epocheIndex(epoche) + 1));
/** Kosten für Stufe n (1 = bauen). Jede Stufe kostet das 1,6-fache. */
export function gebaeudeKosten(typ, n = 1) {
  const g = GEBAEUDE[typ]; if (!g) return null; const f = Math.pow(1.6, Math.max(0, n - 1)); const k = {};
  for (const [r, v] of Object.entries(g.kosten)) k[r] = Math.round(v * f); return k;
}
export const kannBezahlen = (vorrat, kosten) => !!kosten && Object.entries(kosten).every(([r, v]) => (vorrat[r] || 0) >= v);
export const kostenText = (kosten) => Object.entries(kosten || {}).map(([r, v]) => `${v} ${ROH_NAME[r]}`).join(', ');

// ---------- Helfer (Einheiten) ----------
export const EINHEITEN = {
  sammler:  { name: 'Sammler',  kosten: { nahrung: 10 },           ab: 'urzeit', braucht: null,        leben: 6,  tempo: 2.6, text: 'Sammelt Rohstoffe und bringt sie ins Lager' },
  waechter: { name: 'Wächter',  kosten: { nahrung: 15, holz: 10 }, ab: 'antike', braucht: 'werkstatt', leben: 12, tempo: 2.4, schaden: 2, reichweite: 1.3, text: 'Hält Wildlinge im Nahkampf auf' },
  schuetze: { name: 'Bogenschützen', kurz: 'Schütze', kosten: { nahrung: 15, holz: 20 }, ab: 'antike', braucht: 'turm', leben: 7, tempo: 2.5, schaden: 1, reichweite: 5, text: 'Schießt aus der Ferne' },
};
export const MAX_EINHEITEN = 12;
/** Platz für Helfer: 2 + 2 je Haus-Stufe, höchstens 12. */
export const einheitenPlatz = (hausStufen) => Math.min(MAX_EINHEITEN, 2 + 2 * hausStufen);
/** Epochen-Stärke der Helfer: jede Epoche +25 % Schaden/Leben (gerundet). */
export const epochenFaktor = (epoche) => 1 + 0.25 * Math.max(0, epocheIndex(epoche));

// ---------- Verteidigungswellen ----------
export const WELLE = { abstand: 240, warnung: 20, minGebaeude: 2 };
/** Größe der Welle n (ab 1) in Epoche e: sanft wachsend. */
export const wellenGroesse = (n, epoche) => Math.min(14, 2 + Math.floor(n / 2) + 2 * Math.max(0, epocheIndex(epoche)));
/** Stufe der Wellen-Wildlinge. */
export const wellenStufe = (epoche) => Math.min(4, 1 + Math.max(0, epocheIndex(epoche)));
/** Belohnung nach einer gehaltenen Welle. */
export const wellenLohn = (n) => ({ holz: 10 + 5 * n, stein: 8 + 4 * n, nahrung: 10 + 4 * n, kristall: Math.floor(n / 2) + 1 });
/** Wildling-Typen einer Welle (gemischt; ab Welle 2 mit Fernkampf, ab Welle 3 mit Pflegling). */
export function wellenTypen(n, groesse) {
  const basis = ['glutling', 'pfuetzling', 'boeling', 'brocken']; const l = [];
  for (let i = 0; i < groesse; i++) {
    if (n >= 3 && i % 5 === 4) l.push('pflegling'); else if (n >= 2 && i % 3 === 2) l.push(i % 2 ? 'funkler' : 'schleuderling'); else l.push(basis[(i + n) % 4]);
  }
  return l;
}
