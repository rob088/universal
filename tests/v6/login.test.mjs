// V6 · Google-Anmeldung und Spielstand-Sync (Verdrahtung) ohne Browser: Fake-DOM, Fake-Speicher, Fake-Server.
// Prüft: Platzhalter = nichts passiert; echte Werte = Knopf, nur Google, Weiterleitung auf die Pages-Adresse, Cloud gewinnt.
// Aufruf: node tests/v6/login.test.mjs
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const L = await import(pathToFileURL(path.join(ROOT, 'src/save/start.js')).href);
const SB = await import(pathToFileURL(path.join(ROOT, 'src/save/supabase.js')).href);
let ok = 0; const fails = []; const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const fakeDoc = () => { const d = { kinder: [], listeners: {}, visibilityState: 'visible',
  createElement: () => { const e = { style: {}, listeners: {}, addEventListener(t, f) { e.listeners[t] = f; }, remove() { d.kinder = d.kinder.filter((x) => x !== e); }, click() { e.listeners.click && e.listeners.click(); } }; return e; },
  body: { appendChild: (e) => d.kinder.push(e) }, addEventListener(t, f) { d.listeners[t] = f; } }; return d; };
globalThis.history = { replaceState() {} };
const echt = { ...SB.KONFIG, enabled: true, url: 'https://projekt.supabase.test', anonKey: 'anon-test-schluessel' };
const server = (rows) => { const log = []; const f = async (u, o = {}) => { log.push({ u, m: o.method || 'GET', body: o.body }); if (/\/auth\/v1\/user/.test(u)) return { ok: true, json: async () => ({ id: 'u1' }) };
  if ((o.method || 'GET') === 'POST') { rows.length = 0; rows.push({ stand: JSON.parse(o.body).stand }); return { ok: true, json: async () => [] }; }
  return { ok: true, json: async () => rows }; }; f.log = log; return f; };
const warte = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const gespeichert = (u, rows) => rows[0] && rows[0].stand;

// 1) Platzhalter: nichts passiert
{ const doc = fakeDoc(); const fetcher = server([]); const store = mem();
  const r = L.starteAnmeldung({ konfig: SB.KONFIG, doc, store, loc: { origin: 'https://x', pathname: '/', hash: '', hostname: 'x' }, fetcher });
  check(r.aktiv === false && doc.kinder.length === 0 && fetcher.log.length === 0 && store.m.size === 0, 'Platzhalter in supabase.json: kein Knopf, keine Netzaufrufe, nichts gespeichert (Spiel läuft wie vorher)'); }
check(SB.bereit() === false && SB.KONFIG.url.includes('PLATZHALTER'), 'Ausgelieferte Konfiguration ist weiter Platzhalter, Schalter aus');

// 2) Echte Werte, nicht angemeldet: Knopf, nur Google, Weiterleitung auf Pages-Adresse
{ const doc = fakeDoc(); let ziel = null; const store = mem();
  const loc = { origin: 'https://rob088.github.io', pathname: '/universal/', hash: '', hostname: 'rob088.github.io', assign: (u) => { ziel = u; } };
  const r = L.starteAnmeldung({ konfig: echt, doc, store, loc, fetcher: server([]), geraet: 'pc' });
  check(r.aktiv && doc.kinder.length === 1 && doc.kinder[0].textContent === 'Mit Google anmelden' && doc.kinder[0].id === 'v6-login', 'Echte Werte: Knopf „Mit Google anmelden“ erscheint');
  check(await r.fertig === 'abgemeldet', 'Ohne Sitzung kein Sync');
  doc.kinder[0].click();
  check(/\/auth\/v1\/authorize\?provider=google&/.test(ziel) && decodeURIComponent(ziel).endsWith('redirect_to=https://rob088.github.io/universal/') && (ziel.match(/provider=/g) || []).length === 1, 'Klick leitet nur zu Google, Rückkehr auf https://rob088.github.io/universal/ → ' + ziel);
  clearInterval(r.takt); }

// 3) Rückkehr mit Token, Cloud hat einen Stand: Cloud gewinnt, lokaler Stand wird ersetzt, Seite lädt neu
{ const doc = fakeDoc(); const store = mem(); store.setItem('universal-welt-1', 'erde'); store.setItem('universal-v2-figur', 'doris');
  const cloud = { schema_version: 1, user_id: 'u1', updated_at: '2026-12-10T12:00:00.000Z', device: 'handy', welt: 'antike', figur: 'maya', position: null, chakren: [], elemente: {}, quests: { erde: { v: 1, total: { oliven: 2 } }, antike: null }, inventar: {}, einstellungen: {} };
  const rows = [{ stand: cloud }]; let neu = 0;
  const loc = { origin: 'https://rob088.github.io', pathname: '/universal/', search: '', hash: '#access_token=tok&refresh_token=r&expires_in=3600', hostname: 'rob088.github.io', assign() {} };
  const r = L.starteAnmeldung({ konfig: echt, doc, store, loc, fetcher: server(rows), neuLaden: () => { neu++; }, geraet: 'pc' });
  check(doc.kinder[0].textContent === 'Abmelden', 'Nach der Rückkehr: angemeldet, Knopf zeigt „Abmelden“');
  const res = await r.fertig;
  check(res === 'runter' && store.getItem('universal-welt-1') === 'antike' && store.getItem('universal-v2-figur') === 'maya' && neu === 1, 'Cloud gewinnt: Welt und Figur aus der Cloud, Seite lädt neu → ' + res);
  check(JSON.parse(store.getItem('universal-v4-save-1')).total.oliven === 2, 'Cloud-Spielstand der Erde wird übernommen');
  // Abmelden
  doc.kinder[0].click(); check(doc.kinder[0].textContent === 'Mit Google anmelden' && store.getItem('universal-sitzung-1') === null, 'Abmelden löscht die Sitzung, Knopf wechselt zurück');
  clearInterval(r.takt); }

// 4) Noch kein Cloud-Stand: lokaler Fortschritt geht hoch
{ const doc = fakeDoc(); const store = mem(); store.setItem('universal-welt-1', 'antike'); store.setItem('universal-v2-figur', 'siva'); store.setItem('universal-v4-save-1', JSON.stringify({ v: 1, total: { oliven: 5 } }));
  const rows = []; const f = server(rows);
  const loc = { origin: 'https://rob088.github.io', pathname: '/universal/', search: '', hash: '#access_token=tok&expires_in=3600', hostname: 'rob088.github.io', assign() {} };
  const r = L.starteAnmeldung({ konfig: echt, doc, store, loc, fetcher: f, neuLaden: () => { throw new Error('darf nicht neu laden'); }, geraet: 'handy' });
  const res = await r.fertig; const s = gespeichert('u1', rows);
  check(res === 'hoch' && s && s.welt === 'antike' && s.figur === 'siva' && s.quests.erde.total.oliven === 5 && s.user_id === 'u1', 'Ohne Cloud-Stand: lokaler Spielstand geht hoch (eigener Nutzer) → ' + res);
  check(f.log.every((x) => !/service_role/.test(JSON.stringify(x))) && f.log.some((x) => x.m === 'POST' && /on_conflict=user_id/.test(x.u)), 'Nur Anon-Zugriff, Speichern als Upsert pro Nutzer');
  clearInterval(r.takt); }

// 5) Gebautes Spiel enthält die Verdrahtung, aber keine Schlüssel
{ const m = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  check(m.includes('v6-login') && m.includes('universal-sitzung-1') && m.includes('SUPABASE_URL_PLATZHALTER') && m.includes('https://rob088.github.io/universal/'), 'main.js enthält Anmelde-Verdrahtung und Platzhalter-Konfiguration');
  check(!/eyJ[A-Za-z0-9_-]{20,}|service_role[^"]{0,5}key|sb_secret/.test(m), 'main.js enthält keine Schlüssel'); }
const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
check(/from '\.\/save\/start\.js'/.test(mainSrc) && /starteAnmeldung\(\{ kit \}\)/.test(mainSrc), 'src/main.js bindet die Anmeldung ein');
// 6) V7: Knopf sitzt in der Leiste oben rechts (neben Welt/Figur), nicht unten links beim Joystick
{ const doc = fakeDoc(); const leiste = { kinder: [], appendChild: (e) => leiste.kinder.push(e) }; doc.querySelector = (q) => (q === '.uvt-acts' ? leiste : null);
  const loc = { origin: 'https://rob088.github.io', pathname: '/universal/', search: '', hash: '', hostname: 'rob088.github.io', assign() {} };
  const r = L.starteAnmeldung({ konfig: echt, doc, store: mem(), loc, fetcher: server([]), geraet: 'handy' });
  check(leiste.kinder.length === 1 && leiste.kinder[0].id === 'v6-login' && doc.kinder.length === 0 && !leiste.kinder[0].style.cssText, 'V7: Anmeldeknopf in der Leiste oben rechts neben Welt/Figur (nicht beim Joystick)');
  await r.fertig; clearInterval(r.takt); }
{ const doc = fakeDoc(); const k = L.knopf(doc, { eingeloggt: false, onAnmelden() {}, onAbmelden() {} });
  const css = k.style.cssText || '';
  check(/right:/.test(css) && /top:/.test(css) && !/left:/.test(css) && !/bottom:/.test(css) && /Philosopher/.test(css), 'Ohne Leiste: Knopf oben rechts, Schrift Philosopher, nie unten links'); }
// 7) Lokale Vorschau (?test&login-vorschau): Knopf sichtbar, aber ohne Konfiguration keine Netzaufrufe, nichts gespeichert
{ const doc = fakeDoc(); const fetcher = server([]); const store = mem();
  const r = L.starteAnmeldung({ konfig: SB.KONFIG, doc, store, loc: { origin: 'http://127.0.0.1', pathname: '/', search: '?test&login-vorschau', hash: '', hostname: '127.0.0.1', assign() { throw new Error('keine Weiterleitung'); } }, fetcher });
  doc.kinder[0] && doc.kinder[0].click();
  check(r.aktiv === false && r.vorschau === true && doc.kinder.length === 1 && fetcher.log.length === 0 && store.m.size === 0, 'Vorschau mit Platzhaltern: Knopf nur zur Lageprüfung, keine Netzaufrufe, nichts gespeichert');
  const r2 = L.starteAnmeldung({ konfig: SB.KONFIG, doc: fakeDoc(), store: mem(), loc: { origin: 'https://rob088.github.io', pathname: '/universal/', search: '?login-vorschau', hash: '', hostname: 'rob088.github.io' }, fetcher });
  check(r2.aktiv === false && !r2.vorschau, 'Ohne ?test bleibt die Vorschau aus (live nie sichtbar mit Platzhaltern)'); }
console.log(`\n${ok} OK, ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
