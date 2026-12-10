// V6 · Bändigen-Logik (Worker „baendigen“). Prüft Eingaben nach den Regeln des Vier-Elemente-Systems und meldet Erfolg/Ablehnung + Wirkung.
import { nachricht, pruefe } from '../net/protokoll.js';
import { standVon, pruefeFaehigkeit, faktor, FIGUREN } from '../v6/element-regeln.js';

export function createBaendigen(send) {
  const stand = new Map();
  const merke = (figur, st) => { if (st) stand.set(figur, standVon(figur, st.offen || [], st.erlaubt || [])); return stand.get(figur) || standVon(figur, [], []); };
  return function handle(m) {
    if (pruefe(m)) return false;
    const d = m.daten, tick = m.tick;
    if (m.typ === 'baendigen:zustand_anfrage') {
      const s = merke(d.figur, d.stand);
      send(nachricht('baendigen:zustand', { figur: s.figur, elemente: s.elemente, stufen: s.stufen, knoten: s.knoten, energie: s.energie, alles: s.alles }, 'baendigen', tick));
      return true;
    }
    if (m.typ === 'baendigen:eingabe') {
      const s = merke(d.figur, d.stand);
      const r = pruefeFaehigkeit(s, d.element, d.faehigkeit, !!(d.stand && d.stand.allesAktiv));
      if (!r.ok) { send(nachricht('baendigen:abgelehnt', { figur: d.figur, element: d.element, faehigkeit: d.faehigkeit, grund: r.grund }, 'baendigen', tick)); return true; }
      send(nachricht('element:gebaendigt', { figur: d.figur, element: d.element, faehigkeit: d.faehigkeit }, 'baendigen', tick));
      send(nachricht('baendigen:effekt', { figur: d.figur, element: d.element, faehigkeit: d.faehigkeit, position: d.position || [0, 0, 0], richtung: d.richtung, stufe: r.stufe }, 'baendigen', tick));
      return true;
    }
    if (m.typ === 'baendigen:kollision') {
      // Kein PvP: nur Monster nehmen Schaden. Alles andere (Verbündete, Figuren, Begleiter) wird ignoriert.
      // Elemente ergänzen sich: jeder Treffer zählt für sich, keine Kombo-Werte, nichts hebt sich auf (Robin, 10:16).
      if (!/^monster:/.test(d.objekt) || !d.element) return true;
      const schaden = FIGUREN.team.schadenBasis * faktor(d.stufe || 1);
      send(nachricht('baendigen:treffer', { objekt: d.objekt, schaden: Math.round(schaden * 100) / 100, element: d.element }, 'baendigen', m.tick));
      return true;
    }
    return false;
  };
}
