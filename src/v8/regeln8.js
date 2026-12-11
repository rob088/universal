// V8 · Kampf- und Fortschrittsregeln als reine Rechnung (kein DOM): Gegnerarten mit Element-Schwäche, Schaden,
// Erfahrung (EP), Stufen, Herzen und Element-Ausbau. Wird im Spiel und in den Node-Tests (tests/v8) benutzt.
// Familienfreundlich: Gegner „puffen“ weg (Rauchwolke), kein Blut, kein PvP, kein Treffer auf Verbündete.
import { GEGNER9 } from '../v9/regeln9.js';
export const ELEMENTE8 = ['erde', 'wasser', 'feuer', 'luft'];

/** Wer schlägt wen (Kreis): Wasser löscht Feuer, Feuer zerstreut Luft, Luft trägt Erde ab, Erde staut Wasser. */
export const STAERKER_ALS = { wasser: 'feuer', feuer: 'luft', luft: 'erde', erde: 'wasser' };
/** Gegen welches Element ist ein Gegner mit Element e schwach? */
export const schwaecheGegen = (e) => ELEMENTE8.find((x) => STAERKER_ALS[x] === e) || null;

/** Gegnerarten (alles im Code gezeichnet). leben = Grundwert in der Moderne; die Antike legt etwas drauf. */
export const GEGNER = {
  glutling:   { name: 'Glutling',   element: 'feuer',  leben: 6, farbe: '#f0743a', dunkel: '#a8401c', tempo: 2.1 },
  pfuetzling: { name: 'Pfützling',  element: 'wasser', leben: 6, farbe: '#4a9ee0', dunkel: '#24609a', tempo: 1.9 },
  boeling:    { name: 'Böling',     element: 'luft',   leben: 5, farbe: '#9ad8d4', dunkel: '#4e8e8a', tempo: 2.4 },
  brocken:    { name: 'Brocken',    element: 'erde',   leben: 8, farbe: '#a07a52', dunkel: '#634628', tempo: 1.6 },
};
/** Zwischengegner am Ende jeder Auftragskette. Bosse haben nur eine Schwäche, keinen Schutz (jede Figur kann gewinnen). */
export const BOSSE = {
  sturmkoloss: { name: 'Sturmkoloss', element: 'luft',  leben: 30, farbe: '#b8ecea', dunkel: '#3f8a86', tempo: 1.7, boss: true },
  glutkoloss:  { name: 'Glutkoloss',  element: 'feuer', leben: 36, farbe: '#ff8a4a', dunkel: '#b0431c', tempo: 1.6, boss: true },
};
export const artVon = (typ) => GEGNER[typ] || GEGNER9[typ] || BOSSE[typ] || null; // V9: neue Arten in GEGNER9
export const lebenVon = (typ, welt) => { const a = artVon(typ); if (!a) return 0; return a.boss ? a.leben : a.leben + (welt === 'antike' ? 2 : 0); };

/** Grundschaden je Stufe: 2, ab Stufe 3 → 3, ab Stufe 5 → 4 … */
export const grundSchaden = (stufe = 1) => 2 + Math.floor((Math.max(1, stufe) - 1) / 2);
/**
 * Schaden eines Elements an einer Gegnerart. Rückgabe { wert, art }: art 'stark' (Schwäche, ×2), 'zaeh' (gleiches Element, halber Schaden,
 * nur normale Gegner) oder 'normal'. Unbekanntes Element → 0.
 */
export function schadenAn(element, typ, stufe = 1) {
  const a = artVon(typ); if (!a || !ELEMENTE8.includes(element)) return { wert: 0, art: 'nichts' };
  const g = grundSchaden(stufe);
  if (schwaecheGegen(a.element) === element) return { wert: g * 2, art: 'stark' };
  if (!a.boss && a.element === element) return { wert: Math.max(1, Math.ceil(g / 2)), art: 'zaeh' };
  return { wert: g, art: 'normal' };
}
/** Schaden, den ein Gegner bei einem Treffer an der Spielfigur macht (in Herzen). */
export const gegnerSchaden = (typ) => (artVon(typ) && artVon(typ).boss ? 2 : 1);

// ---------- Erfahrung und Stufen ----------
export const MAX_STUFE = 10;
export const EP = { gegner: 10, staerke: 4, boss: 100, fund: 5, ort: 5, raetsel: 4, schritt: 15, kette: 50 };
/** EP, die man braucht, um von Stufe n auf n+1 zu kommen. */
export const epFuer = (n) => 30 + 20 * (n - 1);
/** Gesamt-EP, ab der Stufe n erreicht ist (Stufe 1 = 0). */
export function epBis(n) { let s = 0; for (let i = 1; i < n; i++) s += epFuer(i); return s; }
export function stufeAus(ep) { let n = 1; while (n < MAX_STUFE && ep >= epBis(n + 1)) n++; return n; }
/** Fortschritt in der aktuellen Stufe: { stufe, hier, noetig, anteil } */
export function stufenAnteil(ep) {
  const n = stufeAus(ep); if (n >= MAX_STUFE) return { stufe: n, hier: 0, noetig: 0, anteil: 1 };
  const hier = ep - epBis(n), noetig = epFuer(n); return { stufe: n, hier, noetig, anteil: hier / noetig };
}
export const maxHerzen = (stufe = 1) => Math.min(9, 5 + Math.floor((Math.max(1, stufe) - 1) / 2));
/** Element-Ausbau: Abklingzeit-Faktor je Stufe (Stufe 3: Elementkraft II, Stufe 5: Elementkraft III). */
export const abklingFaktor = (stufe = 1) => (stufe >= 5 ? 0.7 : stufe >= 3 ? 0.85 : 1);
/** Was mit dem Erreichen einer Stufe neu dazukommt (Text für die Stufen-Meldung). */
export function neuAufStufe(n) {
  const l = [];
  if (grundSchaden(n) > grundSchaden(n - 1)) l.push('Elemente treffen stärker');
  if (maxHerzen(n) > maxHerzen(n - 1)) l.push('ein Herz mehr');
  if (n === 3) l.push('Elementkraft II: Elemente laden schneller');
  if (n === 5) l.push('Elementkraft III: Elemente laden noch schneller');
  return l;
}
