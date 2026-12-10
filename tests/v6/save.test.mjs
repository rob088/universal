// V6 · Spielstand ohne Browser: Schema, lokaler Adapter, Offline-Warteschlange, Cloud gewinnt, Konflikt PC/Handy.
// Aufruf: node tests/v6/save.test.mjs
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const S = await import(pathToFileURL(path.join(ROOT, 'src/save/index.js')).href);
let ok = 0; const fails = []; const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
let t = 0; const uhr = () => new Date(Date.UTC(2026, 11, 10, 10, 0, t++)).toISOString();

const cloudStore = mem(); const cloud = S.lokalerAdapter(cloudStore);
check(S.pruefe(S.leererStand()) === null, 'Leerer Stand erfüllt schema_version 1');
check(S.pruefe({ schema_version: 2 }) !== null, 'Fremde schema_version wird erkannt');

const pcStore = mem(); pcStore.setItem('universal-character-1', 'maya'); pcStore.setItem('universal-welt-1', 'antike');
let online = false;
const pc = S.createSpielstand({ adapter: cloud, store: pcStore, geraet: 'pc', jetzt: uhr, online: () => online });
check(pc.stand.figur === 'maya' && pc.stand.welt === 'antike', 'Alte Schlüssel (Figur, Welt) werden übernommen');
pc.aendern({ chakren: ['wurzel'] });
check(await pc.sync('u1') === 'offline' && pc.warteschlange.length === 1, 'Offline: Änderung wartet in der Warteschlange');
online = true;
check(await pc.sync('u1') === 'hoch' && pc.warteschlange.length === 0, 'Wieder online: Warteschlange geht hoch');

const hStore = mem(); const handy = S.createSpielstand({ adapter: cloud, store: hStore, geraet: 'handy', jetzt: uhr });
check(await handy.sync('u1') === 'runter' && handy.stand.chakren[0] === 'wurzel', 'Handy holt den Cloud-Stand (Cloud ist die Wahrheit)');
handy.aendern({ chakren: ['wurzel', 'sakral'] }); await handy.sync('u1');
pc.aendern({ inventar: { oliven: 3 } });
let gefragt = null;
const pc2 = S.createSpielstand({ adapter: cloud, store: pcStore, geraet: 'pc', jetzt: uhr, onKonflikt: async (l, c) => { gefragt = [l.device, c.device]; return 'cloud'; } });
const r = await pc2.sync('u1');
check(r === 'konflikt:cloud' && gefragt && gefragt.join() === 'pc,handy' && pc2.stand.chakren.length === 2, 'Konflikt PC/Handy wird gefragt; Wahl Handy-Stand übernimmt die Cloud');
// Supabase-Adapter (aus, Platzhalter, nur Google, keine Geheimnisse)
const SB = await import(pathToFileURL(path.join(ROOT, 'src/save/supabase.js')).href);
check(SB.KONFIG.enabled === false && !SB.bereit(), 'Supabase-Adapter aus (Schalter + Platzhalter)');
check(!/service_role|eyJ[A-Za-z0-9_-]{20,}/.test(JSON.stringify({ ...SB.KONFIG, _hinweis: 0 })), 'Keine Schlüssel oder Geheimnisse in der Konfiguration');
const loc = { origin: 'https://beispiel.test', pathname: '/vorschau/', search: '', hash: '#access_token=abc&expires_in=60', assign() {} };
const fk = SB.createSupabase({ ...SB.KONFIG, enabled: true, url: 'https://x.test', anonKey: 'k' }, { store: mem(), loc, fetcher: async (u, o) => ({ ok: true, json: async () => [{ stand: { schema_version: 1, u, o } }] }) });
check(/provider=google&/.test(fk.anmeldeUrl()) && !/apple/.test(fk.anmeldeUrl()), 'Anmeldung nur mit Google');
globalThis.history = { replaceState() {} };
check(fk.rueckkehr().access_token === 'abc' && (await fk.laden('u1')).u.includes('user_id=eq.u1'), 'Rückkehr übernimmt das Token, Laden fragt nur den eigenen Stand');
console.log(`\n${ok} OK, ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
