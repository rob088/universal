// V7 · Regeln als reine Rechnung (kein DOM): wer welches Element darf, Abklingzeiten, wen ein Element trifft,
// was ein Element in der Welt bewirkt. Wird im Spiel und in den Node-Tests (tests/v7) benutzt.
import FIG from './figuren.json' with { type: 'json' };

export { FIG };
export const ELEMENTE = ['erde', 'wasser', 'feuer', 'luft'];
export const STARTKARTEN = FIG.startkarten.slice();

/** Elemente einer Figur. Nebenfiguren (Katze, Kapitän, Sokrates …) bändigen nicht. */
export function elementeVon(figur) {
  if (FIG.bendetNicht.includes(figur)) return [];
  const f = FIG.figuren[figur];
  return f ? f.elemente.slice() : [];
}
export const darfWirken = (figur, element) => elementeVon(figur).includes(element);
export const nameVon = (figur) => (FIG.figuren[figur] || {}).name || '';
export const rolleVon = (figur) => (FIG.figuren[figur] || {}).rolle || '';
export const paarVon = (figur) => (FIG.figuren[figur] || {}).paar || null;
export const tasteVon = (element) => (FIG.elemente[element] || {}).taste;
export const elementZuTaste = (taste) => ELEMENTE.find((e) => FIG.elemente[e].taste === String(taste)) || null;

/** Abklingzeiten je Element. jetzt in Sekunden. */
export function createAbklingen() {
  const bereitAb = {}, dauer = {};
  return {
    bereit(element, jetzt) { return !(bereitAb[element] > jetzt); },
    rest(element, jetzt) { return Math.max(0, (bereitAb[element] || 0) - jetzt); },
    anteil(element, jetzt) { const d = dauer[element] || FIG.elemente[element].abklingSek; return d ? Math.min(1, this.rest(element, jetzt) / d) : 0; },
    /** faktor < 1: Element-Ausbau (V8) lädt schneller. */
    starten(element, jetzt, faktor = 1) { dauer[element] = FIG.elemente[element].abklingSek * faktor; bereitAb[element] = jetzt + dauer[element]; },
  };
}

/**
 * Darf die Figur jetzt wirken? Rückgabe { ok, grund? }.
 * Gründe: 'fremdes Element' (nicht die eigenen Elemente), 'abklingen' (Abklingzeit läuft).
 */
export function pruefeWirken(figur, element, abklingen, jetzt) {
  if (!ELEMENTE.includes(element)) return { ok: false, grund: 'unbekannt' };
  if (!darfWirken(figur, element)) return { ok: false, grund: 'fremdes Element' };
  if (abklingen && !abklingen.bereit(element, jetzt)) return { ok: false, grund: 'abklingen' };
  return { ok: true };
}

/** Kein PvP, kein Treffer auf Verbündete: nur Monster nehmen Schaden. */
export const trifft = (zielTyp) => FIG.team.ziele.includes(zielTyp);
export const schaden = (element, stufe = 1) => (ELEMENTE.includes(element) ? FIG.team.schadenBasis * Math.max(1, stufe) : 0);

/** Was ein Element mit einem Weltobjekt macht (null = nichts). */
const WIRKUNG = {
  erde: { fels: 'zerbrochen' },
  wasser: { feuer: 'geloescht' },
  feuer: { dornen: 'verbrannt', schale: 'entzuendet' },
  luft: { laub: 'verweht' },
};
export const wirkung = (element, objTyp) => (WIRKUNG[element] || {})[objTyp] || null;
export const WIRKUNGEN = WIRKUNG;

/** Wie weit ein Element schiebt (Kacheln) und wie weit es reicht. */
export const REICHWEITE = { erde: 1.8, wasser: 6, feuer: 3.2, luft: 4.6 };
export const SCHUB = { erde: 1.2, wasser: 1.6, feuer: 0.6, luft: 3.2 };

/** Liegt Punkt (tx,ty) im Kegel ab (px,py) Richtung (dx,dy, normiert)? halb = halber Öffnungswinkel (Bogenmaß). */
export function imKegel(px, py, dx, dy, tx, ty, weite, halb) {
  const vx = tx - px, vy = ty - py; const d = Math.hypot(vx, vy);
  if (d > weite) return false; if (d < 1e-6) return true;
  return (vx * dx + vy * dy) / d >= Math.cos(halb);
}
/** Abstand Punkt zu Strecke (für die Welle). */
export function abstandZurStrecke(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay; const l2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}
