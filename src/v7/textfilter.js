// V7 · Textfilter für den Chat (rein lokal). Gesperrte Namen und Wendungen liegen nur als Prüfsummen vor
// (src/v7/chat-sperre.json, erzeugt mit tools/chat-sperre.mjs aus tests/blocked-lists.js), damit sie nicht im Spiel stehen.
export const MAX_ZEICHEN = 120;
const SALZ = 'u7:';

/** 53-Bit-Prüfsumme als Hex (eigene Umsetzung, kein Fremdcode). */
export function pruefsumme(str) {
  const s = SALZ + str; let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
/** Kleinbuchstaben, ohne Akzente/Umlautpunkte (ä → a), ß → ss. */
export const normal = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss');
const WORT = /[\p{L}\p{M}\p{N}]+/gu;
export const woerter = (t) => [...String(t).matchAll(WORT)].map((m) => ({ a: m.index, e: m.index + m[0].length, n: normal(m[0]) }));
/** Schlüssel eines Eintrags: mit Leerzeichen und zusammengeschrieben. */
export function schluessel(eintrag) { const w = woerter(eintrag).map((x) => x.n); return w.length ? [w.join(' '), w.join('')] : []; }

/** Eingabe säubern: Steuerzeichen raus, Leerraum zusammenfassen, auf MAX_ZEICHEN kürzen. */
export function saeubern(text) {
  const t = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, MAX_ZEICHEN).join('').trim();
}

/** Ersetzt Treffer (bis 8 Wörter, auch zusammengeschrieben oder buchstabiert) durch ***. Rückgabe { text, treffer }. */
export function filtern(text, sperre) {
  const t = saeubern(text); const w = woerter(t); const spans = [];
  for (let i = 0; i < w.length; i++) {
    for (let n = Math.min(8, w.length - i); n >= 1; n--) {
      const teil = w.slice(i, i + n).map((x) => x.n);
      if (sperre.has(pruefsumme(teil.join(' '))) || sperre.has(pruefsumme(teil.join('')))) { spans.push([w[i].a, w[i + n - 1].e]); i += n - 1; break; }
    }
  }
  let aus = t; for (const [a, e] of spans.reverse()) aus = aus.slice(0, a) + '***' + aus.slice(e);
  return { text: aus, treffer: spans.length };
}
