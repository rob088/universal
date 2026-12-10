// V6 · Spielstand (Robin, 10.12.2026): Cloud ist die Wahrheit, lokal ist Zwischenspeicher. Hier nur Client-Seite, nur lokaler Adapter.
// Ein versioniertes JSON (schema_version 1). Austauschbarer SyncAdapter (später Supabase mit Google-Anmeldung; GitHub-Pages-tauglich, nur statisch).
// Offline: Änderungen landen in einer Warteschlange (dirty queue) und gehen beim nächsten Sync raus. Konflikt: Wahl „PC-Stand“ oder „Handy-Stand“.
export const SCHEMA_VERSION = 1;
export const SPEICHER = 'universal-save-1';
export const WARTESCHLANGE = 'universal-save-queue-1';
// Bestehende Schlüssel des Spiels (werden beim ersten Laden übernommen)
const ALT = { welt: 'universal-welt-1', figur: 'universal-character-1' };

export function leererStand(geraet = 'pc') {
  return { schema_version: SCHEMA_VERSION, user_id: null, updated_at: new Date(0).toISOString(), device: geraet,
    welt: null, figur: null, position: null, chakren: [], elemente: {}, quests: {}, inventar: {}, einstellungen: {} };
}

/** Prüft die Form; gibt Fehlertext oder null. */
export function pruefe(s) {
  if (!s || typeof s !== 'object') return 'kein Objekt';
  if (s.schema_version !== SCHEMA_VERSION) return 'schema_version ' + s.schema_version;
  for (const k of ['updated_at', 'device']) if (typeof s[k] !== 'string') return k + ' fehlt';
  if (!Array.isArray(s.chakren)) return 'chakren';
  for (const k of ['elemente', 'quests', 'inventar', 'einstellungen']) if (!s[k] || typeof s[k] !== 'object') return k;
  return null;
}

/** Ältere Stände anheben (heute: nur Version 1). */
export function migriere(s) { if (s && s.schema_version == null) return { ...leererStand(s.device || 'pc'), ...s, schema_version: 1 }; return s; }

/** Lokaler Adapter: speichert einen Stand pro Nutzer im Browser. Gleiche Schnittstelle wie ein späterer Cloud-Adapter. */
export function lokalerAdapter(store = globalThis.localStorage) {
  const key = (uid) => 'universal-cloud-sim-' + (uid || 'gast');
  return {
    name: 'lokal',
    async laden(uid) { try { const v = store.getItem(key(uid)); return v ? JSON.parse(v) : null; } catch (_) { return null; } },
    async speichern(uid, stand) { store.setItem(key(uid), JSON.stringify(stand)); return { ok: true, updated_at: stand.updated_at }; },
  };
}

/** Spielstand-Dienst. adapter: { laden(uid), speichern(uid, stand) }. onKonflikt(lokal, cloud) -> 'lokal' | 'cloud' (Dialog). */
export function createSpielstand({ adapter, store = globalThis.localStorage, geraet = 'pc', jetzt = () => new Date().toISOString(), online = () => true, onKonflikt = null } = {}) {
  const lies = (k, f) => { try { const v = store.getItem(k); return v ? JSON.parse(v) : f; } catch (_) { return f; } };
  const schreib = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch (_) { /* voll/privat */ } };
  let stand = migriere(lies(SPEICHER, null));
  if (!stand || pruefe(stand)) { stand = leererStand(geraet); try { stand.welt = store.getItem(ALT.welt); stand.figur = store.getItem(ALT.figur); } catch (_) { /* */ } }
  const api = {
    get stand() { return stand; },
    get warteschlange() { return lies(WARTESCHLANGE, []); },
    /** Lokale Änderung: sofort lokal speichern, als „dirty“ vormerken. */
    aendern(teil) { stand = { ...stand, ...teil, updated_at: jetzt(), device: geraet }; schreib(SPEICHER, stand); const q = lies(WARTESCHLANGE, []); q.push(stand.updated_at); schreib(WARTESCHLANGE, q); return stand; },
    /** Abgleich mit der Cloud (Cloud ist die Wahrheit). Ergebnis: 'offline' | 'hoch' | 'runter' | 'gleich' | 'konflikt:lokal' | 'konflikt:cloud'. */
    async sync(uid) {
      if (!online()) return 'offline';
      const cloud = migriere(await adapter.laden(uid)); const dirty = lies(WARTESCHLANGE, []).length > 0;
      if (!cloud) { await adapter.speichern(uid, { ...stand, user_id: uid }); schreib(WARTESCHLANGE, []); schreib(SPEICHER + '-basis', stand.updated_at); return 'hoch'; }
      if (!dirty) { schreib(SPEICHER + '-basis', cloud.updated_at); if (cloud.updated_at !== stand.updated_at) { stand = cloud; schreib(SPEICHER, stand); return 'runter'; } return 'gleich'; }
      // Lokal geändert. Hat sich die Cloud seit dem letzten gemeinsamen Stand auch geändert (anderes Gerät)? Dann Konflikt.
      const basis = lies(SPEICHER + '-basis', null);
      if (basis && cloud.updated_at !== basis && cloud.device !== geraet) {
        const wahl = onKonflikt ? await onKonflikt(stand, cloud) : 'cloud';
        if (wahl === 'cloud') { stand = cloud; schreib(SPEICHER, stand); schreib(WARTESCHLANGE, []); schreib(SPEICHER + '-basis', cloud.updated_at); return 'konflikt:cloud'; }
        await adapter.speichern(uid, { ...stand, user_id: uid }); schreib(WARTESCHLANGE, []); schreib(SPEICHER + '-basis', stand.updated_at); return 'konflikt:lokal';
      }
      await adapter.speichern(uid, { ...stand, user_id: uid }); schreib(WARTESCHLANGE, []); schreib(SPEICHER + '-basis', stand.updated_at); return 'hoch';
    },
    /** Nach einem Sync ohne Änderungen: gemeinsamen Stand merken. */
    basisSetzen() { schreib(SPEICHER + '-basis', stand.updated_at); },
  };
  return api;
}

/** Konflikt-Dialog (Deutsch): „PC-Stand“ oder „Handy-Stand“ behalten. Gibt 'lokal' | 'cloud' zurück. */
export function konfliktDialog(lokal, cloud) {
  return new Promise((ok) => {
    const n = (s) => (s.device === 'handy' ? 'Handy-Stand' : 'PC-Stand');
    const zeit = (s) => new Date(s.updated_at).toLocaleString('de-DE');
    const el = document.createElement('div'); el.id = 'v6konflikt';
    el.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.7);font-family:system-ui,sans-serif;color:#f3efe4;padding:16px';
    el.innerHTML = `<div style="max-width:440px;background:rgba(18,22,32,.95);border:1px solid rgba(201,167,90,.45);border-radius:18px;padding:20px;text-align:center"><p>Es gibt zwei Spielstände. Welchen willst du behalten?</p>
<button type="button" data-w="lokal" style="min-height:46px;margin:6px;padding:10px 18px;border-radius:999px">${n(lokal)} (${zeit(lokal)})</button>
<button type="button" data-w="cloud" style="min-height:46px;margin:6px;padding:10px 18px;border-radius:999px">${n(cloud)} (${zeit(cloud)})</button></div>`;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) { el.remove(); ok(b.dataset.w); } });
    document.body.appendChild(el);
  });
}
