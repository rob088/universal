// Chakren: reine Daten + kleine Schnittstelle. Keine Oberfläche, kein Rendern.
// Fortschritt gilt je Figur und über alle Welten hinweg (global), gespeichert unter localStorage 'uv3.chakras'.

export const STORAGE_KEY = 'uv3.chakras';

/** Die 7 Chakren in Reihenfolge. unlock = Bedingung als Daten; bonus = PLATZHALTER für Balancing. */
export const CHAKRAS = [
  { id: 'wurzel', order: 1, name: 'Wurzel', color: '#c0392b',
    unlock: { type: 'shrine', world: 'antike', ref: 'shrine_1' },
    bonus: { stamina: 5 } },
  { id: 'sakral', order: 2, name: 'Sakral', color: '#e67e22',
    unlock: { type: 'shrine', world: 'antike', ref: 'shrine_2' },
    bonus: { gatherSpeed: 0.05 } },
  { id: 'solarplexus', order: 3, name: 'Solarplexus', color: '#f1c40f',
    unlock: { type: 'shrine', world: 'PLATZHALTER', ref: 'PLATZHALTER_solarplexus' },
    bonus: { elementPower: 0.05 } },
  { id: 'herz', order: 4, name: 'Herz', color: '#27ae60',
    unlock: { type: 'mission', world: 'PLATZHALTER', ref: 'PLATZHALTER_herz' },
    bonus: { stamina: 5, gatherSpeed: 0.05 } },
  { id: 'hals', order: 5, name: 'Hals', color: '#2980b9',
    unlock: { type: 'dialog', world: 'PLATZHALTER', ref: 'PLATZHALTER_hals' },
    bonus: { bowRange: 0.05 } },
  { id: 'stirn', order: 6, name: 'Stirn', color: '#3f51b5',
    unlock: { type: 'mission', world: 'PLATZHALTER', ref: 'PLATZHALTER_stirn' },
    bonus: { elementPower: 0.1 } },
  { id: 'krone', order: 7, name: 'Krone', color: '#8e44ad',
    unlock: { type: 'shrine', world: 'PLATZHALTER', ref: 'PLATZHALTER_krone' },
    bonus: { elementPower: 0.1, bowRange: 0.05 },
    masterFlag: 'glow' }, // nur für Meister/Meisterin der vier Elemente
];

/** Elemente je Figur und welche Chakren sie öffnen darf. */
export const FIGURE_ELEMENTS = {
  magiceric: ['luft', 'feuer', 'wasser', 'erde'],
  christinefee: ['luft', 'feuer', 'wasser', 'erde'],
  doris: ['luft', 'feuer', 'wasser', 'erde'],
  robinhood: ['luft', 'feuer'], // Bogen
  simon: ['wasser'],
  wikinger: ['erde'],
};

export const FIGURE_TITLES = {
  magiceric: 'Meister der vier Elemente',
  christinefee: 'Meisterin der vier Elemente',
  doris: 'Meisterin der vier Elemente',
};

/** Teilmenge je Element (PLATZHALTER-Zuordnung, mit Robin klären). Meister bekommen alle 7. */
export const ELEMENT_CHAKRAS = {
  alle: ['wurzel', 'sakral', 'solarplexus', 'herz', 'hals', 'stirn', 'krone'],
  luft: ['herz', 'hals'],
  feuer: ['solarplexus', 'stirn'],
  wasser: ['sakral'],
  erde: ['wurzel'],
  // Krone steht in keiner Element-Teilmenge: nur Meister/Meisterin der vier Elemente (über 'alle').
};

const byId = Object.fromEntries(CHAKRAS.map((c) => [c.id, c]));
const ORDER = CHAKRAS.map((c) => c.id);

export function isMaster(figureId) {
  const els = FIGURE_ELEMENTS[figureId] || [];
  return ['luft', 'feuer', 'wasser', 'erde'].every((e) => els.includes(e));
}

/** Welche Chakren darf diese Figur grundsätzlich öffnen? Unbekannte Figur: keine. */
export function allowedChakras(figureId) {
  if (isMaster(figureId)) return ORDER.slice();
  const set = new Set();
  for (const el of FIGURE_ELEMENTS[figureId] || []) for (const c of ELEMENT_CHAKRAS[el] || []) set.add(c);
  return ORDER.filter((c) => set.has(c));
}

// ---------- Speicher ----------
let memory = null; // Fallback, wenn localStorage fehlt (privater Modus)
function store() {
  try { if (typeof localStorage !== 'undefined') return localStorage; } catch (_) { /* gesperrt */ }
  return null;
}
function readAll() {
  const s = store();
  if (s) { try { return JSON.parse(s.getItem(STORAGE_KEY) || '{}') || {}; } catch (_) { return {}; } }
  return memory || (memory = {});
}
function writeAll(all) {
  const s = store();
  if (s) { try { s.setItem(STORAGE_KEY, JSON.stringify(all)); return true; } catch (_) { /* voll/privat */ } }
  memory = all; return false;
}
function figData(all, figureId) {
  const f = all[figureId] || (all[figureId] = { unlocked: [], flags: {} });
  f.unlocked = Array.isArray(f.unlocked) ? f.unlocked : [];
  f.flags = f.flags || {};
  return f;
}

// ---------- API ----------
export function isUnlocked(figureId, chakraId) {
  const all = readAll();
  return !!(all[figureId] && (all[figureId].unlocked || []).includes(chakraId));
}

/**
 * Darf die Figur dieses Chakra jetzt öffnen?
 * Regeln: Chakra existiert, gehört zur Teilmenge der Figur, ist noch nicht offen,
 * und alle vorherigen Chakren aus ihrer Teilmenge sind schon offen (Reihenfolge).
 */
export function canUnlock(figureId, chakraId) {
  if (!byId[chakraId]) return false;
  const allowed = allowedChakras(figureId);
  if (!allowed.includes(chakraId)) return false;
  if (isUnlocked(figureId, chakraId)) return false;
  const idx = allowed.indexOf(chakraId);
  return allowed.slice(0, idx).every((c) => isUnlocked(figureId, c));
}

/**
 * Chakra freischalten.
 * @returns {{ok:boolean, reason?:string, chakra?:object, flags?:object}}
 */
export function unlock(figureId, chakraId) {
  if (!figureId) return { ok: false, reason: 'keine Figur' };
  if (!byId[chakraId]) return { ok: false, reason: 'unbekanntes Chakra' };
  if (!allowedChakras(figureId).includes(chakraId)) return { ok: false, reason: 'nicht für diese Figur' };
  if (isUnlocked(figureId, chakraId)) return { ok: false, reason: 'schon offen' };
  if (!canUnlock(figureId, chakraId)) return { ok: false, reason: 'vorheriges Chakra fehlt' };
  const all = readAll();
  const f = figData(all, figureId);
  f.unlocked.push(chakraId);
  const c = byId[chakraId];
  if (c.masterFlag && isMaster(figureId)) f.flags[c.masterFlag] = true;
  writeAll(all);
  return { ok: true, chakra: c, flags: { ...f.flags } };
}

/**
 * Für Schreine: öffnet das nächste passende Chakra, das an diesen Schrein gebunden ist.
 * Beispiel: unlockAtShrine('robinhood', 'shrine_1') -> öffnet 'wurzel', falls erlaubt und an der Reihe.
 * @returns {{ok:boolean, chakraId?:string, reason?:string, flags?:object}}
 */
export function unlockAtShrine(figureId, shrineId, world) {
  const bound = CHAKRAS.filter((c) => c.unlock && c.unlock.type === 'shrine' && c.unlock.ref === shrineId && (!world || c.unlock.world === world));
  if (!bound.length) return { ok: false, reason: 'kein Chakra an diesem Schrein' };
  const allowed = allowedChakras(figureId);
  const next = allowed.find((c) => !isUnlocked(figureId, c));
  if (!next) return { ok: false, reason: allowed.length ? 'alle Chakren dieser Figur sind offen' : 'keine Chakren für diese Figur' };
  if (!bound.some((c) => c.id === next)) return { ok: false, reason: `nächstes Chakra ist ${byId[next].name}, nicht an diesem Schrein`, nextChakra: next };
  const r = unlock(figureId, next);
  return { ...r, chakraId: next };
}

/** Summe der Boni aller offenen Chakren für einen Wert (z. B. 'stamina'). 0, wenn nichts offen. */
export function getChakraBonus(figureId, stat) {
  let sum = 0;
  for (const c of CHAKRAS) if (isUnlocked(figureId, c.id) && c.bonus && Number.isFinite(c.bonus[stat])) sum += c.bonus[stat];
  return Math.round(sum * 1000) / 1000;
}

export function getFlags(figureId) {
  const all = readAll();
  return { ...((all[figureId] || {}).flags || {}) };
}

/** Zustand einer Figur für Anzeige/Debug. */
export function getChakraState(figureId) {
  const allowed = allowedChakras(figureId);
  return {
    figureId,
    master: isMaster(figureId),
    title: FIGURE_TITLES[figureId] || null,
    elements: (FIGURE_ELEMENTS[figureId] || []).slice(),
    chakras: CHAKRAS.map((c) => ({
      id: c.id, name: c.name, color: c.color,
      allowed: allowed.includes(c.id),
      unlocked: isUnlocked(figureId, c.id),
      canUnlock: canUnlock(figureId, c.id),
    })),
    flags: getFlags(figureId),
  };
}

/** Gesamten Chakra-Stand lesen (für Sicherung). */
export function load() { return JSON.parse(JSON.stringify(readAll())); }
/** Gesamten Chakra-Stand schreiben (für Sicherung). Ohne Argument: nichts. */
export function save(all) { if (all && typeof all === 'object') writeAll(all); return load(); }
/** Fortschritt einer Figur (oder aller) löschen. */
export function reset(figureId) {
  if (!figureId) { writeAll({}); return; }
  const all = readAll(); delete all[figureId]; writeAll(all);
}

export default { CHAKRAS, FIGURE_ELEMENTS, ELEMENT_CHAKRAS, FIGURE_TITLES, STORAGE_KEY, isMaster, allowedChakras, isUnlocked, canUnlock, unlock, unlockAtShrine, getChakraBonus, getFlags, getChakraState, load, save, reset };
