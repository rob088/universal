// V6 · Netcode-Grenze: typisierte Nachrichten zwischen Hauptprozess (alle Eingaben), Welt-Worker, Bändigen-Worker und Physik-Worker.
// Rahmen nach Shivas Spec (Entwurf, 10.12.2026): { typ, tick, absender, daten }. Alle Namen außer element:gebaendigt sind Vorschläge der Spec.
// Jede Nachricht wird beim Senden UND beim Empfang gegen SCHEMA geprüft; unbekannte oder falsch belegte Nachrichten werden verworfen.

export const ABSENDER = ['hauptprozess', 'welt', 'baendigen', 'physik'];

const S = 'string', N = 'number', B = 'boolean', A = 'array', O = 'object';
/** Feldtypen je Nachricht ('?' = optional). */
export const SCHEMA = {
  // Bändigen (Spec 4.4)
  'baendigen:eingabe': { figur: S, element: S, faehigkeit: S, richtung: A, 'position?': A, 'stand?': O },
  'baendigen:zustand_anfrage': { figur: S, 'stand?': O },
  'baendigen:kollision': { figur: S, objekt: S, position: A, 'element?': S, 'stufe?': N },
  // Kein PvP: Treffer gibt es nur an Monstern (objekt 'monster:<n>'), nie an Verbündeten
  'baendigen:treffer': { objekt: S, schaden: N, element: S },
  'element:gebaendigt': { figur: S, element: S, faehigkeit: S },
  'baendigen:abgelehnt': { figur: S, element: S, faehigkeit: S, grund: S },
  'baendigen:effekt': { figur: S, element: S, faehigkeit: S, position: A, richtung: A, stufe: N },
  'baendigen:zustand': { figur: S, elemente: A, stufen: O, knoten: A, 'energie?': N, 'alles?': B },
  // Physik
  'physik:schritt': { dt: N, boden: A, ziele: A }, // ziele: [x, y, z, r, id, art]; art 'monster' oder 'verbuendet'
  'physik:koerper': { liste: A },
  'physik:entfernt': { id: N, grund: S },
  // Welt
  'welt:schritt': { spieler: A, objekte: A, 'kampf?': B },
  'welt:lod': { nah: A, kampf: B },
  // Team-Sprachchat: nur Signalisierung und Zustand, nie Audio (Audio geht Peer-to-Peer per WebRTC)
  'team:sprechen': { aktiv: B },
  'voice:angebot': { von: S, an: S, sdp: O },
  'voice:antwort': { von: S, an: S, sdp: O },
  'voice:ice': { von: S, an: S, kandidat: O },
  // Steuerung
  'kanal:start': { lite: B },
  'kanal:bereit': { worker: S },
};

const typOk = (v, t) => (t === A ? Array.isArray(v) : t === O ? !!v && typeof v === 'object' && !Array.isArray(v) : typeof v === t && (t !== N || Number.isFinite(v)));

/** Prüft eine Nachricht. Rückgabe: null (gültig) oder Fehlertext. */
export function pruefe(m) {
  if (!m || typeof m !== 'object') return 'keine Nachricht';
  const sch = SCHEMA[m.typ]; if (!sch) return `unbekannter typ ${m && m.typ}`;
  if (!Number.isInteger(m.tick) || m.tick < 0) return 'tick fehlt';
  if (!ABSENDER.includes(m.absender)) return 'absender unbekannt';
  const d = m.daten; if (!d || typeof d !== 'object') return 'daten fehlen';
  for (const [k, t] of Object.entries(sch)) {
    const opt = k.endsWith('?'), key = opt ? k.slice(0, -1) : k;
    if (d[key] === undefined) { if (opt) continue; return `${m.typ}: Feld ${key} fehlt`; }
    if (!typOk(d[key], t)) return `${m.typ}: Feld ${key} ist kein ${t}`;
  }
  return null;
}

/** Baut eine geprüfte Nachricht (wirft bei Fehlern, damit Fehler im Code früh auffallen). */
export function nachricht(typ, daten, absender, tick = 0) {
  const m = { typ, tick: tick | 0, absender, daten };
  const f = pruefe(m); if (f) throw new Error('Netcode: ' + f);
  return m;
}
