// V7 · Erkunden: Orte entdecken und kleine Funde einsammeln. Reine Rechnung ohne DOM (auch für Node-Tests).
// Gespeichert wird nur, was entdeckt bzw. gefunden ist (lokal im Browser, Schlüssel universal-v7-entdeckt; V8: universal-v8-entdeckt).
import { T, FUND_ARTEN } from './welt.js';

export const SCHLUESSEL_ENTDECKT = 'universal-v7-entdeckt';
export const FUND_RADIUS = 0.8; // Kacheln

export function createEntdecken(speicher, schluessel = SCHLUESSEL_ENTDECKT) {
  const lies = () => { try { return JSON.parse((speicher && speicher.getItem(schluessel)) || '{}') || {}; } catch (_) { return {}; } };
  let daten = lies();
  const schreib = () => { try { speicher && speicher.setItem(schluessel, JSON.stringify(daten)); } catch (_) { /* gesperrt */ } };
  let welt = null;
  const eintrag = () => { const id = welt ? welt.id : '_'; daten[id] = daten[id] || { orte: [], funde: [] }; return daten[id]; };
  const api = {
    setzeWelt(w) { welt = w; daten = lies(); },
    /** Prüft die Position (Welt-Einheiten). Rückgabe: Liste neuer Ereignisse { typ: 'ort'|'fund', id, name, art?, x, y }. */
    pruefe(px, py) {
      if (!welt) return [];
      const e = eintrag(); const neu = [];
      for (const o of welt.orte || []) if (!e.orte.includes(o.id) && Math.hypot(o.x - px, o.y - py) <= o.r * T) { e.orte.push(o.id); neu.push({ typ: 'ort', id: o.id, name: o.name, x: o.x, y: o.y }); }
      for (const f of welt.funde || []) if (!e.funde.includes(f.id) && Math.hypot(f.x - px, f.y - py) <= FUND_RADIUS * T) { e.funde.push(f.id); neu.push({ typ: 'fund', id: f.id, art: f.art, name: FUND_ARTEN[f.art] || 'Fund', x: f.x, y: f.y }); }
      if (neu.length) schreib();
      return neu;
    },
    istEntdeckt: (id) => eintrag().orte.includes(id),
    istGefunden: (id) => eintrag().funde.includes(id),
    zaehler() { const e = eintrag(); return { orte: e.orte.length, orteGesamt: (welt && welt.orte || []).length, funde: e.funde.length, fundeGesamt: (welt && welt.funde || []).length }; },
    zuruecksetzen() { if (welt) { daten[welt.id] = { orte: [], funde: [] }; schreib(); } },
  };
  return api;
}
