// V8 · Fortschritt: Aufträge (eine Kette je Welt), EP/Stufe und Statistik. Reine Rechnung, Speicher wird hereingereicht.
// Eigener Schlüssel-Namensraum universal-v8-* (alte V7-Spielstände bleiben unberührt).
import { EP, stufeAus } from './regeln8.js';

export const SCHLUESSEL_V8 = { stand: 'universal-v8-spielstand', entdeckt: 'universal-v8-entdeckt', ton: 'universal-v8-ton', tutorial: 'universal-v8-tutorial' };

/**
 * Auftragsketten. Schritt-Typen: wirken (Elemente einsetzen), raetsel (Hindernis mit Element lösen), besiegen (Gegner),
 * fund (Funde sammeln), ort (Ort erreichen), boss (Zwischengegner besiegen). Siva (Begleiterin) gibt die Aufträge.
 */
export const AUFTRAEGE = {
  moderne: {
    titel: 'Ärger rund ums Dorf',
    schritte: [
      { id: 'm-ueben', typ: 'wirken', anzahl: 3, text: 'Übe deine Elemente', siva: 'Zeig mal, was du kannst! Wirke dreimal ein Element.' },
      { id: 'm-raetsel', typ: 'raetsel', anzahl: 2, text: 'Räume zwei Hindernisse weg', siva: 'Felsen, Laub, Dornen und Feuer versperren Wege. Löse zwei mit deinen Elementen!' },
      { id: 'm-wildlinge', typ: 'besiegen', anzahl: 3, text: 'Vertreibe Wildlinge', siva: 'Wildlinge machen Ärger. Das Zeichen über ihnen verrät ihr Element. Nutze ihre Schwäche!' },
      { id: 'm-funde', typ: 'fund', anzahl: 3, text: 'Sammle Funde', siva: 'Funde geben Kraft und heilen ein Herz. Sammle drei!' },
      { id: 'm-muehle', typ: 'ort', ort: 'muehle', text: 'Geh zur Windmühle', siva: 'Bei der Windmühle braut sich ein Sturm zusammen. Schau nach!' },
      { id: 'm-boss', typ: 'boss', boss: 'sturmkoloss', text: 'Besiege den Sturmkoloss', siva: 'Der Sturmkoloss! Feuer zerstreut Luft. Weich seinem Stampfer aus!' },
    ],
  },
  antike: {
    titel: 'Unruhe an der Küste',
    schritte: [
      { id: 'a-agora', typ: 'ort', ort: 'agora', text: 'Geh zur Agora', siva: 'Auf der Agora erzählt man von Unruhe. Lass uns hingehen!' },
      { id: 'a-wildlinge', typ: 'besiegen', anzahl: 4, text: 'Vertreibe Wildlinge', siva: 'Vier Wildlinge streifen umher. Achte auf ihr Zeichen!' },
      { id: 'a-raetsel', typ: 'raetsel', anzahl: 2, text: 'Löse zwei Hindernisse', siva: 'Mach die Wege frei, damit die Leute wieder durchkommen.' },
      { id: 'a-funde', typ: 'fund', anzahl: 3, text: 'Sammle Funde', siva: 'Scherben, Muscheln, Glanzsteine: Sammle drei, das stärkt dich.' },
      { id: 'a-theater', typ: 'ort', ort: 'theater', text: 'Geh zum Theater', siva: 'Beim Theater glüht es seltsam. Gehen wir nachsehen!' },
      { id: 'a-boss', typ: 'boss', boss: 'glutkoloss', text: 'Besiege den Glutkoloss', siva: 'Der Glutkoloss! Wasser löscht Feuer. Bleib in Bewegung!' },
    ],
  },
};

const neuerStand = () => ({ v: 1, ep: 0, welten: {}, statistik: { besiegt: 0, staerke: 0, niederlagen: 0, funde: 0, bosse: 0 } });
const neueKette = (jetzt) => ({ schritt: 0, zaehler: 0, fertig: false, start: jetzt, ende: null, besiegt: 0, niederlagen: 0, funde: 0, epStart: 0 });

export function createFortschritt(speicher, uhr = () => Date.now(), schluessel = SCHLUESSEL_V8.stand) { // V9: eigener Schlüssel möglich
  const lies = () => { try { const d = JSON.parse((speicher && speicher.getItem(schluessel)) || 'null'); return d && d.v === 1 ? { ...neuerStand(), ...d, statistik: { ...neuerStand().statistik, ...(d.statistik || {}) } } : neuerStand(); } catch (_) { return neuerStand(); } };
  let s = lies();
  const schreib = () => { try { speicher && speicher.setItem(schluessel, JSON.stringify(s)); } catch (_) { /* gesperrt */ } };
  const kette = (w) => { if (!AUFTRAEGE[w]) return null; if (!s.welten[w]) { s.welten[w] = neueKette(uhr()); s.welten[w].epStart = s.ep; } return s.welten[w]; };
  const api = {
    get ep() { return s.ep; },
    get stufe() { return stufeAus(s.ep); },
    get statistik() { return { ...s.statistik }; },
    kette: (w) => (s.welten[w] ? { ...s.welten[w] } : null),
    /** Kette einer Welt starten (falls noch nicht begonnen). Rückgabe: aktueller Schritt oder null. */
    starte(w) { const k = kette(w); if (!k) return null; schreib(); return api.schritt(w); },
    schritt(w) { const k = s.welten[w]; if (!k || k.fertig) return null; return AUFTRAEGE[w].schritte[k.schritt] || null; },
    zaehler: (w) => (s.welten[w] ? s.welten[w].zaehler : 0),
    /** EP gutschreiben. Rückgabe { vorher, nachher } (Stufen) für die Stufen-Meldung. */
    gibEp(n) { const vorher = stufeAus(s.ep); s.ep += Math.max(0, Math.round(n)); schreib(); return { vorher, nachher: stufeAus(s.ep) }; },
    /**
     * Ereignis verarbeiten. ev: { typ: 'wirken'|'raetsel'|'besiegen'|'fund'|'ort'|'boss'|'niederlage', id?, boss?, staerke? }
     * Rückgabe { ep, fortschritt, schrittFertig (Schritt|null), neuerSchritt (Schritt|null), ketteFertig, stufe: {vorher,nachher} }
     */
    verarbeite(w, ev) {
      const r = { ep: 0, fortschritt: false, schrittFertig: null, neuerSchritt: null, ketteFertig: false };
      const st = s.statistik; const k = s.welten[w];
      if (ev.typ === 'besiegen') { st.besiegt++; if (ev.staerke) st.staerke++; if (k) k.besiegt++; r.ep += EP.gegner + (ev.staerke ? EP.staerke : 0); }
      if (ev.typ === 'boss') { st.bosse++; if (k) k.besiegt++; r.ep += EP.boss; }
      if (ev.typ === 'fund') { st.funde++; if (k) k.funde++; r.ep += EP.fund; }
      if (ev.typ === 'ort') r.ep += EP.ort;
      if (ev.typ === 'raetsel') r.ep += EP.raetsel;
      if (ev.typ === 'niederlage') { st.niederlagen++; if (k) k.niederlagen++; }
      const sch = api.schritt(w);
      if (sch && k) {
        let passt = false;
        if (sch.typ === ev.typ && ['wirken', 'raetsel', 'besiegen', 'fund'].includes(sch.typ)) passt = true;
        if (sch.typ === 'ort' && ev.typ === 'ort' && ev.id === sch.ort) passt = true;
        if (sch.typ === 'boss' && ev.typ === 'boss' && ev.boss === sch.boss) passt = true;
        if (passt) {
          r.fortschritt = true; k.zaehler++;
          if (k.zaehler >= (sch.anzahl || 1)) {
            r.schrittFertig = sch; k.schritt++; k.zaehler = 0; r.ep += EP.schritt;
            if (k.schritt >= AUFTRAEGE[w].schritte.length) { k.fertig = true; k.ende = uhr(); r.ketteFertig = true; r.ep += EP.kette; }
            else r.neuerSchritt = AUFTRAEGE[w].schritte[k.schritt];
          }
        }
      }
      const vorher = stufeAus(s.ep); s.ep += r.ep; r.stufe = { vorher, nachher: stufeAus(s.ep) };
      schreib(); return r;
    },
    /** Zusammenfassung einer Welt (für den Abschluss-Bildschirm). */
    zusammenfassung(w) {
      const k = s.welten[w]; if (!k) return null;
      return { welt: w, titel: AUFTRAEGE[w].titel, fertig: k.fertig, dauerSek: Math.max(0, Math.round(((k.ende || uhr()) - k.start) / 1000)),
        besiegt: k.besiegt, niederlagen: k.niederlagen, funde: k.funde, epGewonnen: s.ep - (k.epStart || 0), stufe: stufeAus(s.ep), ep: s.ep };
    },
    /** Kette einer Welt neu spielen (EP und Stufe bleiben). */
    ketteNeu(w) { if (!AUFTRAEGE[w]) return; s.welten[w] = neueKette(uhr()); s.welten[w].epStart = s.ep; schreib(); },
    /** Nur für Tests: alles zurücksetzen. */
    zuruecksetzen() { s = neuerStand(); schreib(); },
    /** Nur für Tests: Schritt direkt setzen. */
    setzeSchritt(w, i) { const k = kette(w); k.schritt = Math.max(0, Math.min(AUFTRAEGE[w].schritte.length - 1, i)); k.zaehler = 0; k.fertig = false; k.ende = null; schreib(); return api.schritt(w); },
  };
  return api;
}

/** Text für die Zielzeile im HUD. */
export function zielText(schritt, zaehler) {
  if (!schritt) return '';
  return schritt.anzahl > 1 ? `${schritt.text} (${zaehler}/${schritt.anzahl})` : schritt.text;
}
