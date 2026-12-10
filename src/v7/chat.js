// V7 · Chat-Werkzeug (rein lokal, kein Netz, kein Mehrspieler): Figuren treffen sich und reden mit kurzen Sätzen.
// Schnellsätze und Emotes sind feste, neutrale Sätze ohne Geschichte. Freitext wird gesäubert, auf 120 Zeichen gekürzt
// und gefiltert (Sperrnamen und -wendungen → ***). Der Verlauf liegt nur im Speicher dieser Sitzung (nie in localStorage).
// Antworten der Figuren kommen ausschließlich aus den festen Sätzen unten.
import SPERRE from './chat-sperre.json' with { type: 'json' };
import { filtern, saeubern, MAX_ZEICHEN } from './textfilter.js';
import { nameVon } from './regeln.js';

export { MAX_ZEICHEN };
export const SPERR_SET = new Set(String(SPERRE.h || '').split(' ').filter(Boolean));
export const filterText = (t) => filtern(t, SPERR_SET);

export const PHRASEN = [
  { id: 'hallo', text: 'Hallo!' },
  { id: 'wer', text: 'Wer bist du?' },
  { id: 'erkunden', text: 'Lass uns zusammen erkunden!' },
  { id: 'schau', text: 'Schau mal hier!' },
  { id: 'warte', text: 'Warte hier auf mich.' },
  { id: 'tschuess', text: 'Bis später!' },
];
export const EMOTES = [
  { id: 'winken', name: 'Winken' }, { id: 'herz', name: 'Herz' }, { id: 'lachen', name: 'Lachen' },
  { id: 'stern', name: 'Stern' }, { id: 'frage', name: 'Frage' }, { id: 'staunen', name: 'Staunen' },
];
/** Alle Sätze, die eine Figur sagen kann (für Tests: nichts anderes). {name} = Name der Figur. */
export const ANTWORTEN = {
  hallo: ['Hallo!', 'Hi, schön dich zu sehen!', 'Hallo, da bist du ja!'],
  wer: ['Ich bin {name}.', 'Ich heiße {name}.'],
  erkundenJa: ['Gern, ich komme mit!', 'Super, los geht’s!'],
  erkundenSchon: ['Ich bin doch schon dabei!'],
  schau: ['Oh, schön!', 'Wo denn?', 'Das sehe ich mir an!'],
  warteJa: ['Alles klar, ich warte hier.'],
  warteNein: ['Ich bin ja hier.'],
  tschuess: ['Bis später!', 'Tschüss!'],
  frei: ['Aha!', 'Klingt gut!', 'Verstehe.', 'Schön!', 'Okay!'],
};

/**
 * Ablauf ohne DOM. gruppe: { hat(art), dazu(art), weg(art) } aus dem Spiel.
 * sage(wer, {text|emote}) liefert, was angezeigt wird: Rückgabe { spieler, antwort, aktion }.
 */
export function createChat({ gruppe } = {}) {
  const verlauf = []; // nur Sitzung
  let partner = null; let zaehler = 0;
  const waehle = (liste) => liste[zaehler++ % liste.length];
  const fuell = (t) => t.replace('{name}', nameVon(partner) || 'Ich');
  function eintrag(wer, inhalt) { const e = { wer, ...inhalt }; verlauf.push(e); while (verlauf.length > 60) verlauf.shift(); return e; }
  function antwortAuf(id) {
    const g = gruppe || { hat: () => false, dazu() {}, weg() {} };
    switch (id) {
      case 'hallo': return { text: waehle(ANTWORTEN.hallo) };
      case 'wer': return { text: fuell(waehle(ANTWORTEN.wer)) };
      case 'erkunden': if (g.hat(partner)) return { text: waehle(ANTWORTEN.erkundenSchon) }; g.dazu(partner); return { text: waehle(ANTWORTEN.erkundenJa), aktion: 'dazu' };
      case 'schau': return { text: waehle(ANTWORTEN.schau) };
      case 'warte': if (!g.hat(partner)) return { text: waehle(ANTWORTEN.warteNein) }; g.weg(partner); return { text: waehle(ANTWORTEN.warteJa), aktion: 'weg' };
      case 'tschuess': return { text: waehle(ANTWORTEN.tschuess), aktion: 'zu' };
      default: return { text: waehle(ANTWORTEN.frei) };
    }
  }
  return {
    verlauf,
    get partner() { return partner; },
    oeffnen(art) { partner = art; },
    schliessen() { partner = null; },
    /** Schnellsatz (id aus PHRASEN). */
    phrase(id) {
      const p = PHRASEN.find((x) => x.id === id); if (!p || !partner) return null;
      const s = eintrag('spieler', { text: p.text }); const a = antwortAuf(id);
      return { spieler: s, antwort: eintrag(partner, { text: a.text }), aktion: a.aktion || null };
    },
    /** Emote: die Figur antwortet mit demselben Emote. */
    emote(id) {
      if (!EMOTES.some((e) => e.id === id) || !partner) return null;
      return { spieler: eintrag('spieler', { emote: id }), antwort: eintrag(partner, { emote: id }), aktion: null };
    },
    /** Freitext: säubern, kürzen, filtern; leer → nichts. Antwort nur aus festen Sätzen. */
    frei(roh) {
      if (!partner) return null; const { text, treffer } = filterText(roh); if (!text) return null;
      return { spieler: eintrag('spieler', { text, gefiltert: treffer > 0 }), antwort: eintrag(partner, { text: antwortAuf('frei').text }), aktion: null };
    },
    leeren() { verlauf.length = 0; },
  };
}
export { saeubern };
