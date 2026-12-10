// V4 · Figur-Kennungen an einer Stelle. Kanonisch: robinhood, doris, magiceric, christine, siva, simon (V5) (Anzeigenamen siehe NAMES).
// Alte Spielstände (Schlüssel universal-v2-figur, V3.2) enthalten „magice“ bzw. „holyc“: nur beim Laden werden sie auf die kanonischen
// Kennungen abgebildet (Migration). Gespeichert wird nur noch universal-character-1 mit der kanonischen Kennung; „holyc“ wird nirgends mehr geschrieben.
import FIGUREN from '../v6/figuren.json' with { type: 'json' };
// V6: Startkarten und Reihenfolge aus src/v6/figuren.json (karten.liste, waehlbar=false blendet aus; Siva standardmäßig aus)
export const CANON = FIGUREN.karten.liste.filter((k) => k.waehlbar).map((k) => k.id);
/** Alle bekannten Figuren (auch ausgeblendete): für alte Spielstände und Tests. */
export const ALLE = FIGUREN.karten.liste.map((k) => k.id);
export const NAMES = { robinhood: 'Robin Hood', magiceric: 'Magic Eric', christine: 'Christine Fee', doris: 'Doris', siva: 'Siva', simon: 'Simon', maya: 'Maya' };
const FROM_LEGACY = { magice: 'magiceric', holyc: 'christine' };
export const LEGACY_KEY = 'universal-v2-figur';
export const CHAR_KEY = 'universal-character-1';
export const COMP_KEY = 'universal-companions-1';

/** Beliebige alte oder neue Kennung -> kanonische Kennung (oder null). */
export const canonical = (id) => { const c = FROM_LEGACY[id] || id; return CANON.includes(c) ? c : null; };
export const displayName = (id) => NAMES[canonical(id)] || 'Reisende';

const read = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* privat */ } };
/** Gespeicherte Figur: neuer Schlüssel zuerst, sonst die alte Auswahl von V3.2. */
export const savedFigure = () => canonical(read(CHAR_KEY)) || canonical(read(LEGACY_KEY));
export const saveFigure = (id) => { const c = canonical(id); if (!c) return; write(CHAR_KEY, c); };
export function companionPrefs() {
  try { const v = JSON.parse(read(COMP_KEY) || 'null'); if (v && typeof v === 'object') return { pferd: v.pferd !== false, adler: v.adler !== false }; } catch (_) { /* ungültig */ }
  return { pferd: true, adler: true };
}
export const saveCompanionPrefs = (p) => write(COMP_KEY, JSON.stringify(p));
