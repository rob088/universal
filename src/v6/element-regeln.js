// V6 · Vier-Elemente-System: Regeln als reine Rechnung (läuft im Bändigen-Worker und, ohne Worker, im Hauptprozess).
// Eingaben: figuren.json + offene Chakren der Figur. Keine DOM-, keine three-Abhängigkeit.
import FIGUREN from './figuren.json' with { type: 'json' };

export { FIGUREN };
export const ELEMENTE = Object.keys(FIGUREN.elemente); // erde, wasser, feuer, luft
const ALLE_CHAKREN = ['wurzel', 'sakral', 'solarplexus', 'herz', 'hals', 'stirn', 'krone'];

/** Stand einer Figur aus den offenen Chakren. erlaubteChakren = Teilmenge der Figur (chakras.allowedChakras). */
export function standVon(figur, offen = [], erlaubteChakren = []) {
  const F = FIGUREN.figuren[figur];
  const max = Math.min(FIGUREN.konfig.stufenAnzahl, F ? F.maxStufe : 0);
  if (!F) return { figur, elemente: [], stufen: {}, knoten: [], energie: 0, stufe: 0, alles: false };
  const offenSet = new Set(offen);
  let elemente, stufe;
  if (F.ueberChakren) {
    // Maya: Knoten schalten Elemente frei bzw. heben die Stufe (figuren.json mayaKnoten, neutraler Standard)
    const K = FIGUREN.mayaKnoten; elemente = []; stufe = 1;
    for (const id of ALLE_CHAKREN) {
      if (!offenSet.has(id) || !K[id]) continue;
      if (K[id].element && F.elemente.includes(K[id].element)) elemente.push(K[id].element);
      if (K[id].stufe) stufe = Math.max(stufe, K[id].stufe);
    }
    elemente = F.elemente.filter((e) => elemente.includes(e));
  } else {
    elemente = F.elemente.slice();
    const n = erlaubteChakren.length, o = erlaubteChakren.filter((c) => offenSet.has(c)).length;
    stufe = n ? 1 + Math.floor((2 * o) / n) : 1;
  }
  stufe = Math.max(1, Math.min(max, stufe));
  const basis = F.ueberChakren ? ALLE_CHAKREN : erlaubteChakren;
  const energie = basis.length ? Math.round((100 * basis.filter((c) => offenSet.has(c)).length) / basis.length) : 0;
  const alles = !!F.ueberChakren && ALLE_CHAKREN.every((c) => offenSet.has(c));
  const stufen = Object.fromEntries(elemente.map((e) => [e, stufe]));
  return { figur, elemente, stufen, knoten: ALLE_CHAKREN.filter((c) => offenSet.has(c)), energie, stufe, alles };
}

/** Fähigkeit der Figur prüfen. Rückgabe { ok, grund?, stufe? }. */
export function pruefeFaehigkeit(stand, element, faehigkeit, allesAktiv = false) {
  if (FIGUREN.konfig.bendetNicht.includes(stand.figur)) return { ok: false, grund: 'bändigt nicht' };
  if (!FIGUREN.figuren[stand.figur]) return { ok: false, grund: 'keine Elemente' };
  if (!allesAktiv && !stand.elemente.includes(element)) return { ok: false, grund: 'Element nicht frei' };
  const f = (FIGUREN.faehigkeiten[element] || []).find((x) => x.id === faehigkeit);
  if (!f) return { ok: false, grund: 'Fähigkeit unbekannt' };
  const stufe = allesAktiv ? FIGUREN.konfig.stufenAnzahl : (stand.stufen[element] || 0);
  if (stufe < f.stufe) return { ok: false, grund: 'Stufe zu niedrig' };
  return { ok: true, stufe };
}

export const faktor = (stufe) => FIGUREN.stufenWirkung[String(stufe)] || 1;
