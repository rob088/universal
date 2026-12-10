// Andockpunkte der Antike für Module anderer Bauteile (ohne window-Globals):
//  - Händler-Dialog (Gesprächsbaum): setTraderDialog(fn). Ohne Dialog öffnet der Marktstand direkt.
//  - Schreine im Tempel: setShrineHandler(fn) bzw. onShrineActivate(id, ctx). Standard: kurzer Hinweistext.
//  - Fortschrittsmodul (chakras.js mit unlockAtShrine/getChakraBonus): setChakraApi(api). Wird nur aufgerufen, wenn gesetzt.
// Diese Datei baut bewusst KEIN eigenes Fortschrittssystem.

let traderDialog = null;
let shrineHandler = null;
let chakraApi = null;

/**
 * Dialog am Forum-Händler einhängen.
 * fn(ctx) bekommt { npcId:'forum-haendler', world:'antike', state, openMarket(), close(), toast(msg) } und gibt true zurück,
 * wenn er den Dialog selbst zeigt. Gibt er false/undefined zurück, öffnet sich der Marktstand wie bisher.
 */
export function setTraderDialog(fn) { traderDialog = typeof fn === 'function' ? fn : null; }
export function hasTraderDialog() { return !!traderDialog; }
export function openTraderDialog(ctx) {
  if (traderDialog) { try { if (traderDialog(ctx)) return true; } catch (e) { console.warn('Händler-Dialog fehlgeschlagen, Marktstand öffnet direkt', e); } }
  ctx.openMarket(); return false;
}

/** Schrein-Aktion ersetzen: fn(shrineId, ctx) mit ctx = { world, state, toast(msg), chakra: api|null }. */
export function setShrineHandler(fn) { shrineHandler = typeof fn === 'function' ? fn : null; }
/** Fortschritts-API (optional) bekannt machen, z. B. setChakraApi(await import('./chakras.js')): { unlockAtShrine?(shrineId), getChakraBonus?(stat) }. */
export function setChakraApi(api) { chakraApi = api || null; }
export function getChakraApi() { return chakraApi; }
/** Bonus lesen (für die spätere Fähigkeitsleiste): ohne Fortschrittsmodul immer 0. */
export function getChakraBonus(stat) { try { return chakraApi && typeof chakraApi.getChakraBonus === 'function' ? (chakraApi.getChakraBonus(stat) || 0) : 0; } catch (_) { return 0; } }

/** Wird beim Benutzen eines Schreins aufgerufen (E / Antippen). */
export function onShrineActivate(shrineId, ctx = {}) {
  const c = { ...ctx, chakra: chakraApi };
  if (shrineHandler) return shrineHandler(shrineId, c);
  // Standard: nur Text. Ist ein Fortschrittsmodul gesetzt, meldet der Schrein sich dort (ohne eigene Logik).
  if (chakraApi && typeof chakraApi.unlockAtShrine === 'function') {
    try { return chakraApi.unlockAtShrine(shrineId); } catch (e) { console.warn('unlockAtShrine fehlgeschlagen', e); }
  }
  if (c.toast) c.toast(shrineId === 'shrine_1' ? 'Der östliche Schrein ruht noch. Bald erwacht hier etwas.' : 'Der westliche Schrein ruht noch. Bald erwacht hier etwas.', 2800);
  return null;
}
