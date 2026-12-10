// V6 · Anmeldung und Spielstand-Sync verdrahtet (Robin, 10.12.2026). Nur Google. Cloud gewinnt bei Konflikt (Dialog PC-/Handy-Stand).
// Ohne echte Konfiguration (supabase.json: Platzhalter, enabled=false) tut dieses Modul NICHTS: kein Knopf, keine Netzaufrufe, kein Eingriff.
import { createSupabase, bereit, KONFIG } from './supabase.js';
import { createSpielstand, konfliktDialog } from './index.js';

// Bestehende Speicherstellen des Spiels (keine neuen Schlüssel für den Spielstand selbst; die Sitzung liegt unter universal-sitzung-1)
export const SCHLUESSEL = { welt: 'universal-welt-1', figur: 'universal-v2-figur', erde: 'universal-v4-save-1', antike: 'universal-v31-antike-save-1' };

const lies = (store, k) => { try { return store.getItem(k); } catch (_) { return null; } };
const json = (t) => { try { return t == null ? null : JSON.parse(t); } catch (_) { return null; } };

/** Aktuellen lokalen Spielstand einsammeln (für die Cloud). */
export function sammle(store) {
  return { welt: lies(store, SCHLUESSEL.welt), figur: lies(store, SCHLUESSEL.figur),
    quests: { erde: json(lies(store, SCHLUESSEL.erde)), antike: json(lies(store, SCHLUESSEL.antike)) } };
}

/** Cloud-Stand zurück in die Speicherstellen des Spiels schreiben. Gibt true, wenn sich etwas geändert hat (dann Seite neu laden). */
export function uebernehme(store, stand) {
  let geaendert = false;
  const setze = (k, v) => { if (v == null) return; const t = typeof v === 'string' ? v : JSON.stringify(v); if (lies(store, k) !== t) { try { store.setItem(k, t); geaendert = true; } catch (_) { /* voll/privat */ } } };
  setze(SCHLUESSEL.welt, stand.welt); setze(SCHLUESSEL.figur, stand.figur);
  if (stand.quests) { setze(SCHLUESSEL.erde, stand.quests.erde); setze(SCHLUESSEL.antike, stand.quests.antike); }
  return geaendert;
}

/** Der Knopf (nur wenn bereit, oder in der lokalen Vorschau ?test&login-vorschau). doc ist austauschbar für Tests.
 * V7: sitzt oben rechts neben „Welt“ und „Figur“ (.uvt-acts), damit er den Touch-Joystick unten links nie verdeckt. Schrift Philosopher (lokal). */
export function knopf(doc, { eingeloggt, onAnmelden, onAbmelden }) {
  const b = doc.createElement('button'); b.type = 'button'; b.id = 'v6-login'; b.className = 'v6-login v7-login';
  b.textContent = eingeloggt ? 'Abmelden' : 'Mit Google anmelden';
  b.addEventListener('click', () => (eingeloggt ? onAbmelden() : onAnmelden()));
  const leiste = typeof doc.querySelector === 'function' ? doc.querySelector('.uvt-acts') : null;
  if (leiste) { leiste.appendChild(b); return b; }
  // Ohne V7-Leiste: oben rechts (nie unten links, dort liegt der Joystick)
  b.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right,0px) + 12px);top:calc(env(safe-area-inset-top,0px) + 76px);z-index:20;min-height:36px;padding:4px 12px;border-radius:10px;border:3px solid #1b1410;background:#fff8e8;color:#1b1410;font:800 13px "Philosopher",serif;cursor:pointer';
  doc.body.appendChild(b); return b;
}

/** Lokale Vorschau nur zum Prüfen der Lage: ?test&login-vorschau. Ohne echte Konfiguration; der Knopf tut nichts, keine Netzaufrufe. */
export const vorschauGewuenscht = (loc) => { const q = (loc && loc.search) || ''; return /[?&]test(&|=|$)/.test(q) && /[?&]login-vorschau(&|=|$)/.test(q); };

/**
 * Startet Anmeldung und Sync. Rückgabe { aktiv, ... }. Bei Platzhaltern sofort { aktiv:false } (nichts angefasst).
 * kit (optional): kit.events für Änderungen (quest:update, welt:wandel).
 */
export function starteAnmeldung({ konfig = KONFIG, doc = globalThis.document, store = globalThis.localStorage, loc = globalThis.location, fetcher = globalThis.fetch, kit = null,
  neuLaden = () => loc.reload(), geraet = null, onKonflikt = konfliktDialog, verzoegerung = 4000 } = {}) {
  if (!bereit(konfig)) {
    if (!vorschauGewuenscht(loc)) return { aktiv: false };
    const b = knopf(doc, { eingeloggt: false, onAnmelden: () => {}, onAbmelden: () => {} }); b.dataset && (b.dataset.vorschau = '1');
    return { aktiv: false, vorschau: true, knopf: b };
  }
  const sb = createSupabase(konfig, { store, loc, fetcher });
  const g = geraet || (globalThis.matchMedia && globalThis.matchMedia('(pointer:coarse)').matches ? 'handy' : 'pc');
  sb.rueckkehr(); // Token aus der Adresse nach „Mit Google anmelden“ übernehmen
  const ergebnis = { aktiv: true, anbieter: 'google', sb, knopf: null, spielstand: null, uid: null, letzter: null };
  const zeigeKnopf = (eingeloggt) => { if (ergebnis.knopf && ergebnis.knopf.remove) ergebnis.knopf.remove(); ergebnis.knopf = knopf(doc, { eingeloggt, onAnmelden: () => sb.anmelden(), onAbmelden: () => { sb.abmelden(); ergebnis.uid = null; ergebnis.spielstand = null; zeigeKnopf(false); } }); };
  const eingeloggt = !!sb.sitzung();
  zeigeKnopf(eingeloggt);
  ergebnis.sync = async (erster = false) => {
    if (!ergebnis.spielstand || !ergebnis.uid) return 'aus';
    const jetzt = sammle(store); const alt = ergebnis.spielstand.stand;
    // Erster Abgleich einer Sitzung: erst die Cloud fragen (Cloud gewinnt), eigene Änderungen erst danach hochladen
    if (!erster && JSON.stringify({ w: alt.welt, f: alt.figur, q: alt.quests }) !== JSON.stringify({ w: jetzt.welt, f: jetzt.figur, q: jetzt.quests })) ergebnis.spielstand.aendern(jetzt);
    let r; try { r = await ergebnis.spielstand.sync(ergebnis.uid); } catch (_) { r = 'fehler'; }
    ergebnis.letzter = r;
    if ((r === 'runter' || r === 'konflikt:cloud') && uebernehme(store, ergebnis.spielstand.stand)) neuLaden();
    return r;
  };
  ergebnis.fertig = (async () => {
    if (!eingeloggt) return 'abgemeldet';
    let nutzer = null; try { nutzer = await sb.nutzer(); } catch (_) { /* offline */ }
    if (!nutzer || !nutzer.id) return 'keine-sitzung';
    ergebnis.uid = nutzer.id;
    ergebnis.spielstand = createSpielstand({ adapter: sb, store, geraet: g, onKonflikt });
    const r = await ergebnis.sync(true);
    return r === 'hoch' || r === 'gleich' ? ergebnis.sync() : r;
  })();
  // Danach: bei Änderungen (entprellt), beim Verlassen und alle 60 Sekunden abgleichen
  let timer = null; const spaeter = () => { if (!ergebnis.uid) return; if (timer && globalThis.clearTimeout) clearTimeout(timer); timer = globalThis.setTimeout ? setTimeout(() => ergebnis.sync(), verzoegerung) : null; };
  if (kit && kit.events && kit.events.on) { kit.events.on('quest:update', spaeter); kit.events.on('welt:wandel', spaeter); }
  if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'hidden') ergebnis.sync(); });
  if (globalThis.setInterval) ergebnis.takt = setInterval(() => ergebnis.sync(), 60000);
  return ergebnis;
}
