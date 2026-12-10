// V5 · Weltwechsel Erde <-> alte Antike-Welt (src/world/welten-v5.js). Browser-Test, nur lokal (eigener statischer Server, Chrome mit Software-WebGL).
// Prüft: Hin- und Rückfahrt OHNE Neuladen, Spielstand (Gold, Holz, Felle, Pfeile, Figur, visited) bleibt, Anzeige in beiden Welten,
// AP1.1-Orte/-Bewohner und Wasser-Shader in der Antike, reise:start/reise:ankunft (+ Zweitname schiff:reise mit Dedupe), kein welt:wandel vom Schiff,
// 0 Konsolenfehler, Budget (renderer.info) gegen V4 (BASE=<Ordner mit gebautem V4-Stand>).
// Aufruf (Repo-Root): node tests/v5welten/v5welten.test.cjs   Optional: FIGS=robinhood,magiceric  ONLY=reise,budget  BASE=/pfad/v4  LITE=0|1|beide
const path = require('path'), fs = require('fs'), http = require('http');
let pw; for (const c of [process.env.PLAYWRIGHT_CORE, 'playwright-core', '/workspace/universal-iter1-ap11/tests/ap11/node_modules/playwright-core'].filter(Boolean)) { try { pw = require(c); break; } catch (_) { /* weiter */ } }
if (!pw) { console.error('playwright-core nicht gefunden (PLAYWRIGHT_CORE setzen)'); process.exit(2); }
const ROOT = path.resolve(__dirname, '../..');
const BASE = process.env.BASE || '';
// Ross auf Robins Wunsch: das weiße Pferd (src/v4/ross.js, ein zusammengeführtes Netz) kostet im Dorf +1 Draw Call / +1.088 Dreiecke; vom Lead freigegeben, Basislinie entsprechend angehoben
const ROSS = { drawCalls: 1, triangles: 1088 };
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean); const want = (k) => !ONLY.length || ONLY.includes(k);
const FIGS = (process.env.FIGS || 'robinhood,magiceric,christine,doris,siva').split(',');
const LITES = process.env.LITE === '0' ? [false] : process.env.LITE === '1' ? [true] : [false, true];
const fails = []; let nOk = 0; const report = { budget: {} };
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
function serve(root) {
  return new Promise((res) => {
    const s = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
      const f = path.join(root, path.normalize(u)); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
      fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}
// Messpunkte [id, Name, x, z, yaw, pitch] – wie tests/antikeplus/lib.cjs (Erde) bzw. Antike-Welt
const VIEWS_ERDE = [['dorf', 'Dorf (0,34)', 0, 34, 0, 0.15], ['aussicht', 'Aussichtspunkt (75,103)', 75, 103, 3.1416, 0.1], ['landeplatz', 'Landeplatz (-115,138)', -115, 138, 0, 0.15],
  ['wald', 'Waldrand (-50,-30)', -50, -30, 1.5708, 0.12], ['jagd', 'Jagdgebiet (100,-40)', 100, -40, 0, 0.12]];
const VIEWS_ANTIKE = [['land', 'Landeplatz (3,95)', 3, 95, 0, 0.15], ['forum', 'Forum (0,22)', 0, 22, 0, 0.15], ['tempel', 'Tempel/Altar (0,-14)', 0, -14, 0, 0.15],
  ['hain', 'Olivenhain (-78,34)', -78, 34, 1.5708, 0.12], ['kueste', 'Küste (96,10)', 96, 10, -1.5708, 0.08], ['hafen', 'Hafen (122,100) Blick Ost', 122, 100, -1.5708, 0.1],
  ['agora', 'Agora (-30,2) Blick West zum Hephaistos-Tempel', -30, 2, 1.5708, 0.12]];

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const srv = await serve(ROOT); const U = `http://127.0.0.1:${srv.address().port}/`;
  const srvB = BASE ? await serve(path.resolve(BASE)) : null; const UB = srvB ? `http://127.0.0.1:${srvB.address().port}/` : null;
  async function open(url0, { lite, fig }) {
    const ctx = await browser.newContext(lite ? { ...pw.devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text().slice(0, 300)); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    await p.addInitScript(() => { let a = 12345; Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await p.addInitScript((f) => { if (!sessionStorage.getItem('v5init')) { sessionStorage.setItem('v5init', '1'); localStorage.clear(); localStorage.setItem('universal-character-1', f); localStorage.setItem('universal-howto-seen', '1'); } }, fig);
    await p.goto(url0 + `?test=1&gottheiten=0&reisetempo=0.05&lite=${lite ? 1 : 0}`);
    const ok = await p.waitForFunction(() => window.__uvt && window.__uvt.stats().frames > 5, null, { timeout: 180000 }).then(() => true).catch(() => false);
    // Figur geladen?
    await p.waitForFunction(() => { let n = 0; window.__uvt.player.traverse((o) => { if (o.isSkinnedMesh || (o.isMesh && o.visible && o.parent && o.parent.type !== 'Group')) n++; }); return n > 0; }, null, { timeout: 60000 }).catch(() => {});
    return { ctx, p, errs, ok };
  }
  const tp = (p, x, z, yaw, pitch) => p.evaluate(([x, z, yaw, pitch]) => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(x, z); k.cam.yaw = yaw; k.cam.pitch = pitch; k.cam.first = true; }, [x, z, yaw, pitch]);
  const frames = (p, n) => p.evaluate((n) => new Promise((r) => { const f0 = window.__uvt.stats().frames; const t = () => (window.__uvt.stats().frames - f0 >= n ? r() : requestAnimationFrame(t)); t(); }), n);
  async function settle(p) {
    await p.waitForFunction(() => { const k = window.__uvt; return (!k.animals || k.animals.ready) && (!k.vegetation || !k.vegetation.state || k.vegetation.state.ready); }, null, { timeout: 120000 }).catch(() => {});
    await p.evaluate(() => { const k = window.__uvt; if (k.animals && !k.animals.__frozen) { k.animals.__frozen = true; k.animals.update = () => {}; } });
  }
  async function stable(p) {
    const get = () => p.evaluate(() => { const s = window.__uvt.stats(); return { triangles: s.triangles, drawCalls: s.drawCalls }; });
    let a = await get();
    for (let i = 0; i < 20; i++) { await T(400); await frames(p, 2); const b = await get(); if (b.triangles === a.triangles && b.drawCalls === a.drawCalls) return b; a = b; }
    return { ...a, unstabil: true };
  }
  async function measure(p, views) {
    const out = {};
    for (const [id, , x, z, yaw, pi] of views) { await tp(p, x, z, yaw, pi); await T(1200); await frames(p, 4); out[id] = await stable(p); }
    return out;
  }
  const waitEvent = (p, name, ms = 90000) => p.evaluate(([name, ms]) => new Promise((res) => { const k = window.__uvt; const to = setTimeout(() => res(null), ms); k.events.on(name, (e) => { clearTimeout(to); res(e || {}); }); }), [name, ms]);
  const snap = (p) => p.evaluate(() => {
    const k = window.__uvt, g = window.__ugame.state(), r = g.res;
    const res = document.querySelector('.ug-res:not(.ug-antike)'), ant = document.querySelector('.ug-res.ug-antike');
    const vis = (e) => !!(e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'); // fixed-Elemente haben kein offsetParent
    return { welt: k.welt, gold: r.gold, holz: r.holz, fell: r.fell, pfeile: r.pfeile, upg: g.upg.slice(), visited: { ...g.visited }, figur: window.__uworld.chakraFigure(),
      resText: res ? res.textContent : '', resVis: vis(res), antVis: vis(ant), antText: ant ? ant.textContent : '', marker: window.__v5marker || 0, nav: performance.getEntriesByType('navigation').length,
      bodyCls: document.body.className, weltort: document.body.dataset.weltort || '', prompt: document.querySelector('.uvt-prompt') ? document.querySelector('.uvt-prompt').textContent : '' };
  });

  // ===================== Hin- und Rückfahrt =====================
  if (want('reise')) for (const lite of LITES) {
    const fig = 'robinhood', tag = lite ? 'Leicht' : 'Desktop';
    const { ctx, p, errs, ok } = await open(U, { lite, fig });
    check(ok, `${tag}: Spiel startet`);
    if (!ok) { await ctx.close(); continue; }
    await settle(p);
    // Spielstand setzen (vorhandene Felder) und Ereignisse mitschreiben
    await p.evaluate(() => {
      window.__v5marker = 42; const g = window.__ugame; const s = g.state(); s.res.gold = 123; s.res.holz = 77; s.res.fell = 5; s.res.pfeile = 9; s.visited.v5_ueberfahrt_aktiv = true; s.m = { trade: true, hit: true, holz: true, choice: null }; g.give(0, 0);
      const log = window.__v5log = []; const k = window.__uvt;
      for (const n of ['reise:start', 'reise:abfahrt', 'reise:wechsel', 'reise:ankunft', 'welt:wandel', 'welt:gewandelt']) k.events.on(n, (e) => log.push([n, JSON.parse(JSON.stringify(e || {}))]));
    });
    const s0 = await snap(p);
    check(s0.welt === 'erde' && /123/.test(s0.resText) && /77/.test(s0.resText), `${tag}: Erde aktiv, Anzeige Gold 123 / Holz 77`);
    // Galeere am Anleger: Interaktion vorhanden
    await tp(p, 35, 29, 1.5708 * -1, 0.15); await T(800); await frames(p, 4);
    const g0 = await p.evaluate(() => { const k = window.__uvt; const it = k.interact.items.get('v5-galeere-erde'); const d = window.__uv5.docks.erde; return { item: !!it, label: it && (typeof it.label === 'function' ? it.label(it) : it.label), sichtbar: d.visible, cur: k.interact.current && k.interact.current.id }; });
    check(g0.item && g0.sichtbar && g0.cur === 'v5-galeere-erde', `${tag}: Galeere am Anleger sichtbar, Interaktion „${g0.label}“`);
    // Hinfahrt über die eigene Interaktion (E), echte Animation
    const arrive1 = waitEvent(p, 'reise:ankunft');
    // V5-Geschichte: E am Anleger öffnet das Kapitän-Gespräch (nach den drei Erde-Schritten); die Fahrt startet mit „Leinen los!“
    await p.evaluate(() => window.__uvt.interact.interact());
    await p.waitForFunction(() => document.querySelector('.udlg-opt'), null, { timeout: 15000 }).catch(() => {});
    for (const t of ['Wohin soll es gehen', 'Ich komme mit', 'Leinen los']) {
      await p.waitForFunction((t) => [...document.querySelectorAll('.udlg-opt')].some((b) => b.textContent.includes(t)), t, { timeout: 15000 }).catch(() => {});
      await p.evaluate((t) => { const b = [...document.querySelectorAll('.udlg-opt')].find((x) => x.textContent.includes(t)); if (b) b.click(); }, t); await T(200);
    }
    await T(600);
    // an Bord läuft das Reise-Gespräch; die Fahrt wartet im Nebel, bis es beendet ist (Esc wie beim Spieler)
    await p.keyboard.press('Escape'); await T(300);
    const mid = await p.evaluate(() => ({ state: window.__uv5.state, phase: window.__uv5.phase, veh: !!window.__uvt.vehicle, ship: window.__uv5.reiseSchiff.visible }));
    check(mid.state === 'unterwegs' && mid.veh && mid.ship, `${tag}: Galeere legt ab (Figur an Bord, Phase ${mid.phase})`);
    const a1 = await arrive1;
    await T(500); await p.keyboard.press('Escape'); await T(300); // Ankunfts-Gespräch schließen
    check(!!a1 && a1.welt === 'antike', `${tag}: reise:ankunft { welt: 'antike' } kommt`);
    await frames(p, 6);
    const s1 = await snap(p);
    check(s1.marker === 42 && s1.nav === 1, `${tag}: kein Neuladen (Seitenmarke erhalten, 1 Navigation)`);
    check(s1.welt === 'antike' && s1.weltort === 'antike' && /v5-antike-welt/.test(s1.bodyCls), `${tag}: Antike-Welt aktiv`);
    check(s1.gold === 123 && s1.holz === 77 && s1.fell === 5 && s1.pfeile === 9 && s1.figur === fig, `${tag}: Spielstand mitgenommen (Gold ${s1.gold}, Holz ${s1.holz}, Felle ${s1.fell}, Pfeile ${s1.pfeile}, Figur ${s1.figur})`);
    check(s1.resVis && /123/.test(s1.resText) && s1.antVis && /Antike/.test(s1.antText), `${tag}: Anzeige Antike: Vorräte der Figur + Antike-Leiste sichtbar`);
    const w1 = await p.evaluate(() => {
      const k = window.__uvt, a = window.__uv5.antike, A = window.__uantike; const pos = k.player.position;
      const sea = k.terrain.sea; let erdeSichtbar = 0; for (const c of k.scene.children) if (c.visible && c.userData.v5welt === 'erde') erdeSichtbar++;
      return { terrainSea: !!sea, shader: !!(sea && sea.material && sea.material.isShaderMaterial), bewohner: a.bewohner && a.bewohner.list ? a.bewohner.list.length : (a.bewohner ? -1 : 0), places: !!a.places,
        city: !!(A && A.city), pos: [pos.x, pos.z], land: !k.terrain.isWater(pos.x, pos.z), versteckt: window.__uv5.hidden.size, erdeSichtbar,
        visited: { ...A.state().visited }, items: k.interact.items.has('markt') && k.interact.items.has('v5-galeere-antike') && !k.interact.items.has('v5-galeere-erde') };
    });
    check(w1.terrainSea && w1.shader, `${tag}: Antike-Meer mit Wasser-Shader`);
    check(w1.city && w1.places && w1.bewohner !== 0, `${tag}: AP1.1-Orte und Bewohner in der Antike (${w1.bewohner})`);
    check(w1.land && Math.abs(w1.pos[0] - 122) < 1 && Math.abs(w1.pos[1] - 100) < 1, `${tag}: Landung an der Küste (${w1.pos.map((v) => v.toFixed(1)).join(', ')}), an Land`);
    check(w1.items && w1.erdeSichtbar === 0 && w1.versteckt > 5, `${tag}: Erde ausgeblendet (${w1.versteckt} Objekte), Antike-Interaktionen aktiv`);
    check(!!w1.visited.v5_ueberfahrt_aktiv, `${tag}: visited.v5_* in den Antike-Spielstand übernommen`);
    // Ort-Ereignis: zum Forum
    const pl = p.evaluate(() => new Promise((res) => { const to = setTimeout(() => res(null), 8000); window.__uvt.events.on('place:enter', (e) => { if (e && e.world === 'antike') { clearTimeout(to); res(e); } }); }));
    await tp(p, 0, 12, 0, 0.15); const pe = await pl;
    check(!!pe, `${tag}: place:enter in der Antike (${pe && pe.id})`);
    // In der Antike erledigt: visited-Flag in der Antike setzen -> muss zurück auf die Erde
    await p.evaluate(() => { window.__uantike.state().visited.v5_ankunft = true; window.__uvt.events.emit('quest:update', { id: 'v5_ankunft', status: 'done' }); });
    // Rückfahrt: primär reise:start + Zweitname schiff:reise gleichzeitig -> nur EINE Fahrt
    const arrive2 = waitEvent(p, 'reise:ankunft');
    await p.evaluate(() => { const k = window.__uvt; k.events.emit('reise:start', { nach: 'erde', von: 'antike', quelle: 'dialog' }); k.events.emit('schiff:reise', { ziel: 'erde', von: 'antike', quelle: 'dialog' }); });
    const a2 = await arrive2;
    check(!!a2 && a2.welt === 'erde', `${tag}: Rückfahrt, reise:ankunft { welt: 'erde' }`);
    await frames(p, 6);
    const s2 = await snap(p);
    const log = await p.evaluate(() => window.__v5log);
    const n = (name) => log.filter((x) => x[0] === name).length;
    check(n('reise:abfahrt') === 2 && n('reise:ankunft') === 2 && n('reise:start') === 2, `${tag}: genau 2 Fahrten (Dedupe Alias), reise:start ${n('reise:start')}×`);
    check(n('welt:wandel') === 0 && n('welt:gewandelt') === 0, `${tag}: kein welt:wandel / welt:gewandelt vom Schiff`);
    check(s2.marker === 42 && s2.nav === 1 && s2.welt === 'erde' && !/v5-antike-welt/.test(s2.bodyCls), `${tag}: zurück auf der Erde ohne Neuladen`);
    check(s2.gold === 123 && s2.holz === 77 && s2.fell === 5 && s2.figur === fig, `${tag}: Spielstand nach Rückfahrt gleich`);
    check(!!s2.visited.v5_ankunft && !!s2.visited.v5_ueberfahrt_aktiv, `${tag}: visited aus der Antike zurück auf der Erde (v5_ankunft)`);
    check(s2.resVis && !s2.antVis && /123/.test(s2.resText), `${tag}: Anzeige Erde (Antike-Leiste weg)`);
    const w2 = await p.evaluate(() => { const k = window.__uvt; const pos = k.player.position; return { versteckt: window.__uv5.hidden.size, rootVis: window.__uv5.antike.root.visible, terrainErde: !k.terrain.sea, pos: [pos.x, pos.z], items: k.interact.items.has('haendler') && !k.interact.items.has('markt') }; });
    check(w2.versteckt === 0 && !w2.rootVis && w2.terrainErde && w2.items, `${tag}: Erde vollständig zurück (Gelände, Objekte, Interaktionen)`);
    // zweite Runde schnell (Antike schon gebaut)
    const r3 = await p.evaluate(async () => { const a = await window.__uv5.reise('antike', { sofort: true }); const w = window.__uvt.welt; const b = await window.__uv5.reise('erde', { sofort: true }); return { a, b, w, w2: window.__uvt.welt }; });
    check(r3.a && r3.b && r3.w === 'antike' && r3.w2 === 'erde', `${tag}: zweite Runde (sofort) hin und zurück`);
    await T(500);
    check(errs.length === 0, `${tag}: 0 Konsolenfehler` + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }

  // ===================== Commit 2: Agora, Hephaistos-Tempel, Sokrates, Geister =====================
  if (want('agora')) for (const lite of LITES) {
    const tag = (lite ? 'Leicht' : 'Desktop') + ' Agora';
    const { ctx, p, errs, ok } = await open(U, { lite, fig: 'robinhood' });
    check(ok, `${tag}: Spiel startet`); if (!ok) { await ctx.close(); continue; }
    await settle(p);
    await p.evaluate(() => { const log = window.__v5log = []; const k = window.__uvt; for (const n of ['tempel:oben', 'geist:begegnet', 'rolle:gewaehlt', 'gold:gesammelt', 'quest:update']) k.events.on(n, (e) => log.push([n, JSON.parse(JSON.stringify(e || {}))])); });
    await p.evaluate(() => window.__uv5.reise('antike', { sofort: true })); await frames(p, 4);
    const a0 = await p.evaluate(() => { const a = window.__uv5.antike.agora; const it = window.__uvt.interact.items; return { da: !!a, ids: ['v5-sokrates', 'v5-rolle-agora', 'v5-geist-stoa', 'v5-geist-tempel'].filter((i) => it.has(i)), st: a && a.stats(), stylo: a && a.stylo }; });
    await T(900); await frames(p, 3);
    const hud = await p.evaluate(() => ({ g: window.__ugame.state().res.gold, t: (document.querySelector('.ug-res.ug-antike [data-res="muenzen"]') || {}).textContent || '' }));
    check(hud.t.trim() === String(hud.g), `${tag}: Antike-Leiste zeigt den gemeinsamen Beutel (${hud.g} Münzen)`);
    check(a0.da && a0.ids.length === 4, `${tag}: Agora gebaut, Interaktionen ${a0.ids.join(', ')} (${a0.st && a0.st.drawCalls} Draw-Calls, ${a0.st && a0.st.dreiecke} Dreiecke)`);
    // zu Fuß den Hügel hinauf (Ostflanke), dann oben auf dem Stufenbau
    await tp(p, -58, -2, 1.5708, 0.1); await frames(p, 3);
    const h = await p.evaluate(() => { const k = window.__uvt; const r = []; for (const x of [-58, -64, -67, -70, -74]) r.push(+k.terrain.getHeightAt(x, -2).toFixed(2)); return r; });
    check(h.every((v, i) => !i || v >= h[i - 1]) && h[2] > h[0] + 1 && h[4] > 6.5, `${tag}: Hügel begehbar (Höhen ${h.join(' → ')})`);
    await tp(p, -74, -2, 1.5708, 0.1); await frames(p, 6); await T(400); await frames(p, 3);
    const up = await p.evaluate(() => ({ y: window.__uvt.player.position.y, log: window.__v5log.filter((e) => e[0] === 'tempel:oben') }));
    check(up.log.length === 1 && up.log[0][1].ort === 'hephaistos' && up.y > a0.stylo - 0.4, `${tag}: tempel:oben { ort:'hephaistos' } oben auf dem Tempel (y ${up.y.toFixed(2)})`);
    const r = await p.evaluate(() => { const k = window.__uvt, it = k.interact.items; it.get('v5-geist-stoa').onInteract(); it.get('v5-geist-stoa').onInteract(); it.get('v5-geist-tempel').onInteract();
      window.__uv5.antike.hooks.quest({ action: 'quest', id: 'v5_rolle_haendler', status: 'aktiv' }); window.__uv5.antike.hooks.quest({ action: 'quest', id: 'v5_rolle_schueler', status: 'pausiert' });
      const A = window.__uv5.antike.game.state(); const g0 = window.__ugame.state().res.gold; window.__uv5.antike.hooks.barter({ action: 'barter', give: {}, get: { gold: 5 } });
      return { log: window.__v5log.slice(), g0 }; });
    await frames(p, 3); await T(700); await frames(p, 2);
    const r2 = await p.evaluate(() => ({ log: window.__v5log.slice(), gold: window.__ugame.state().res.gold, m: window.__uv5.antike.game.state().res.muenzen }));
    const gb = r.log.filter((e) => e[0] === 'geist:begegnet').map((e) => e[1].id);
    check(gb.length === 2 && gb[0] === 'geist_stoa' && gb[1] === 'geist_tempel', `${tag}: geist:begegnet geist_stoa, geist_tempel (je einmal)`);
    const rg = r.log.filter((e) => e[0] === 'rolle:gewaehlt');
    check(rg.length === 1 && rg[0][1].rolle === 'haendler', `${tag}: rolle:gewaehlt { rolle:'haendler' } aus Dialog-Aktion quest v5_rolle_haendler aktiv`);
    const gg = r2.log.filter((e) => e[0] === 'gold:gesammelt');
    check(r2.gold === r.g0 + 5 && r2.m === r2.gold && gg.length >= 1 && gg[gg.length - 1][1].menge === 5, `${tag}: Goldgabe (barter gold 5) -> Beutel ${r.g0} → ${r2.gold}, gold:gesammelt { menge:5 }`);
    const w = await p.evaluate(() => { window.__uv5.reise('erde', { sofort: true }); const a = window.__uv5.antike.agora; return { welt: window.__uvt.welt, it: window.__uvt.interact.items.has('v5-sokrates'), root: window.__uv5.antike.root.visible }; });
    check(w.welt === 'erde' && !w.it && !w.root, `${tag}: zurück auf der Erde: Agora und ihre Interaktionen weg`);
    check(errs.length === 0, `${tag}: 0 Konsolenfehler` + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }

  // ===================== Budget je Figur: V4 (BASE) gegen V5-Paket =====================
  if (want('budget')) for (const lite of LITES) for (const fig of FIGS) {
    const tag = (lite ? 'Leicht' : 'Desktop') + ' ' + fig;
    const row = report.budget[tag] = {};
    if (UB) {
      const { ctx, p, ok } = await open(UB, { lite, fig }); if (ok) { await settle(p); await measure(p, VIEWS_ERDE); row.v4erde = await measure(p, VIEWS_ERDE); } await ctx.close();
    }
    const { ctx, p, ok, errs } = await open(U, { lite, fig });
    if (ok) {
      await settle(p); await measure(p, VIEWS_ERDE); row.v5erde = await measure(p, VIEWS_ERDE);
      await p.evaluate(() => window.__uv5.reise('antike', { sofort: true })); await T(3000);
      await measure(p, VIEWS_ANTIKE); row.v5antike = await measure(p, VIEWS_ANTIKE);
      await p.evaluate(() => window.__uv5.reise('erde', { sofort: true })); await T(2000);
      row.v5erdeZurueck = await measure(p, VIEWS_ERDE.slice(0, 1));
    }
    if (row.v4erde && row.v5erde) for (const [id] of VIEWS_ERDE) { const a = row.v4erde[id], b = row.v5erde[id]; check(b.drawCalls <= a.drawCalls + ROSS.drawCalls && b.triangles <= a.triangles + ROSS.triangles, `Budget ${tag} Erde ${id} (inkl. Ross-Zuschlag +${ROSS.drawCalls} DC / +${ROSS.triangles} Dreiecke): V4 ${a.drawCalls} DC / ${a.triangles} → V5 ${b.drawCalls} DC / ${b.triangles}`); }
    if (row.v5erdeZurueck && row.v5erde) { const a = row.v5erde.dorf, b = row.v5erdeZurueck.dorf; check(b.drawCalls <= a.drawCalls + 1 && b.triangles <= a.triangles * 1.02, `Budget ${tag} Erde nach Rückfahrt Dorf: ${b.drawCalls} DC / ${b.triangles} (vorher ${a.drawCalls} / ${a.triangles})`); }
    if (row.v5antike) console.log(`  ${tag} Antike: ` + Object.entries(row.v5antike).map(([k, v]) => `${k} ${v.drawCalls}/${v.triangles}`).join(' · '));
    check(errs.length === 0, `Budget ${tag}: 0 Konsolenfehler` + (errs.length ? ' – ' + errs.slice(0, 2).join(' | ') : ''));
    await ctx.close();
  }

  fs.mkdirSync(path.join(ROOT, 'tests/v5welten/ergebnis'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'tests/v5welten/ergebnis/budget.json'), JSON.stringify(report, null, 1));
  await browser.close(); srv.close(); if (srvB) srvB.close();
  console.log(`\n${nOk} OK, ${fails.length} FEHL`); if (fails.length) { for (const f of fails) console.log('  - ' + f); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
