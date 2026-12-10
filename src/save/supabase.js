// V6 · Spielstand-Adapter für Supabase (hinter Schalter supabase.json enabled=false). Nur Google-Anmeldung.
// Ohne Client-Bibliothek: reine fetch-Aufrufe an Auth (GoTrue) und REST (PostgREST), damit es statisch auf GitHub Pages läuft
// (relative Pfade, kein Server). Schnittstelle wie lokalerAdapter: laden(uid), speichern(uid, stand).
import KONFIG from './supabase.json' with { type: 'json' };

export { KONFIG };
const SITZUNG = 'universal-sitzung-1';

/** Ist der Adapter nutzbar? (Schalter an und echte Werte statt Platzhalter) */
export function bereit(k = KONFIG) { return !!(k.enabled && k.url && k.anonKey && !/PLATZHALTER/.test(k.url + k.anonKey)); }

export function createSupabase(k = KONFIG, { store = globalThis.localStorage, loc = globalThis.location, fetcher = globalThis.fetch } = {}) {
  const basis = String(k.url).replace(/\/$/, '');
  const lies = () => { try { return JSON.parse(store.getItem(SITZUNG) || 'null'); } catch (_) { return null; } };
  const schreib = (s) => { try { s ? store.setItem(SITZUNG, JSON.stringify(s)) : store.removeItem(SITZUNG); } catch (_) { /* */ } };
  const kopf = (s) => ({ apikey: k.anonKey, Authorization: 'Bearer ' + (s ? s.access_token : k.anonKey), 'Content-Type': 'application/json' });
  const api = {
    name: 'supabase',
    /** URL für „Mit Google anmelden“ (Weiterleitung, zurück auf dieselbe Seite; Pages-tauglich). Nur Google. */
    anmeldeUrl() { const lokal = /^(localhost|127\.|\[::1\])/.test(String(loc.hostname || '')); const zurueck = k.redirect && !lokal ? k.redirect : loc.origin + loc.pathname; return `${basis}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(zurueck)}`; },
    anmelden() { if (!bereit(k)) return false; loc.assign(api.anmeldeUrl()); return true; },
    /** Nach der Rückkehr: Token aus dem #-Teil der Adresse übernehmen und ihn aus der Adresse entfernen. */
    rueckkehr() {
      const h = new URLSearchParams(String(loc.hash || '').replace(/^#/, '')); const t = h.get('access_token'); if (!t) return lies();
      const s = { access_token: t, refresh_token: h.get('refresh_token'), ablauf: Date.now() + Number(h.get('expires_in') || 3600) * 1000 };
      schreib(s); try { history.replaceState(null, '', loc.pathname + loc.search); } catch (_) { /* */ } return s;
    },
    sitzung: lies,
    async nutzer() { const s = lies(); if (!s) return null; const r = await fetcher(`${basis}/auth/v1/user`, { headers: kopf(s) }); return r.ok ? r.json() : null; },
    abmelden() { schreib(null); },
    async laden(uid) {
      const s = lies(); if (!s) return null;
      const r = await fetcher(`${basis}/rest/v1/${k.tabelle}?user_id=eq.${encodeURIComponent(uid)}&select=stand`, { headers: kopf(s) });
      if (!r.ok) throw new Error('laden ' + r.status); const rows = await r.json(); return rows[0] ? rows[0].stand : null;
    },
    async speichern(uid, stand) {
      const s = lies(); if (!s) throw new Error('nicht angemeldet');
      const r = await fetcher(`${basis}/rest/v1/${k.tabelle}?on_conflict=user_id`, { method: 'POST', headers: { ...kopf(s), Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ user_id: uid, stand, updated_at: stand.updated_at }) });
      if (!r.ok) throw new Error('speichern ' + r.status); return { ok: true, updated_at: stand.updated_at };
    },
  };
  return api;
}
