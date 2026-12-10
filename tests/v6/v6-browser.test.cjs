// V6 · Browser-Test (lokal, Chrome mit Software-WebGL): Weltwahl (Normale Welt/Antike Welt, lokal gespeichert), Figurwahl mit sechs Karten (Doris, Robin Hood, Simon, Christine Fee, Magic Eric, Maya), Sokrates auf der Akropolis
// mit freier Darstellung, Konturen und Cel-Shading aktiv, Ereignisvertrag der Reise, 0 Konsolenfehler, Budget gegen V5 (BASE=<gebauter V5-Stand>).
// Aufruf (Repo-Root): node tests/v6/v6-browser.test.cjs   Optional: BASE=/pfad/v5  ONLY=wahl,sokrates,reise,budget
const path = require('path'), fs = require('fs'), http = require('http');
let pw; for (const c of [process.env.PLAYWRIGHT_CORE, 'playwright-core', '/workspace/universal-iter1-ap11/tests/ap11/node_modules/playwright-core'].filter(Boolean)) { try { pw = require(c); break; } catch (_) { /* weiter */ } }
if (!pw) { console.error('playwright-core nicht gefunden (PLAYWRIGHT_CORE setzen)'); process.exit(2); }
const ROOT = path.resolve(__dirname, '../..'); const BASE = process.env.BASE || '';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean); const want = (k) => !ONLY.length || ONLY.includes(k);
const fails = []; let nOk = 0; const report = {};
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const serve = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(root, path.normalize(u)); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });

(async () => {
  const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const srv = await serve(ROOT); const U = `http://127.0.0.1:${srv.address().port}/`;
  const srvB = BASE ? await serve(path.resolve(BASE)) : null; const UB = srvB ? `http://127.0.0.1:${srvB.address().port}/` : null;
  async function open(url0, q, { lite = false, fig = null } = {}) {
    const ctx = await browser.newContext(lite ? { ...pw.devices['iPhone 13'] } : { viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text().slice(0, 300)); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    await p.addInitScript(() => { let a = 12345; Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await p.addInitScript((f) => { if (!sessionStorage.getItem('v6init')) { sessionStorage.setItem('v6init', '1'); localStorage.clear(); if (f) localStorage.setItem('universal-character-1', f); localStorage.setItem('universal-howto-seen', '1'); } }, fig);
    await p.goto(url0 + '?test=1&gottheiten=0&reisetempo=0.05&lite=' + (lite ? 1 : 0) + (q ? '&' + q : ''));
    const ok = await p.waitForFunction(() => window.__uvt && window.__uvt.stats().frames > 5, null, { timeout: 180000 }).then(() => true).catch(() => false);
    return { ctx, p, errs, ok };
  }
  const frames = (p, n) => p.evaluate((n) => new Promise((r) => { const f0 = window.__uvt.stats().frames; const t = () => (window.__uvt.stats().frames - f0 >= n ? r() : requestAnimationFrame(t)); t(); }), n);
  const heroReady = (p) => p.waitForFunction(() => window.__uv4 && window.__uv4.hero.model, null, { timeout: 120000 }).catch(() => {});

  if (want('wahl')) {
    // Erststart: Weltwahl vor der Figurwahl
    let { ctx, p, errs, ok } = await open(U, 'weltwahl=1');
    check(ok, 'Weltwahl: Spiel startet');
    const s0 = await p.evaluate(() => ({ ww: !!document.getElementById('weltwahl') && !document.getElementById('weltwahl').hidden, karten: [...document.querySelectorAll('#weltwahl button .ww-titel')].map((x) => x.textContent), input: window.__uvt.input.enabled, banner: document.getElementById('banner').textContent }));
    check(s0.ww && s0.karten.join('|') === 'Normale Welt|Antike Welt' && !s0.input, `Weltwahl sichtbar mit „${s0.karten.join('“, „')}“, Steuerung gesperrt`);
    check(s0.banner === 'Prototyp V6', 'Banner „Prototyp V6“');
    await p.click('#weltwahl button[data-welt="antike"]'); await frames(p, 4); await T(500);
    const s1 = await p.evaluate(() => ({ welt: window.__uvt.welt, ww: document.getElementById('weltwahl').hidden, sel: !document.getElementById('select').hidden, karten: [...document.querySelectorAll('#select [data-fig] h3')].map((x) => x.textContent), dlg: !!document.querySelector('.udlg.on'), pos: window.__uvt.player.position.toArray().map((v) => +v.toFixed(1)) }));
    check(s1.welt === 'antike' && s1.ww, `Antike gewählt: Welt antike (Figur bei ${s1.pos.join(', ')})`);
    check(s1.sel && s1.karten.length === 6 && s1.karten.join('|') === 'Doris|Robin Hood|Simon|Christine Fee|Magic Eric|Maya', 'Danach Figurwahl mit sechs Karten: ' + s1.karten.join(', '));
    check(!s1.dlg, 'Start in der Antike: kein Gespräch offen (Geschichte startet am Kapitän)');
    // Figurwahl: Tippen zeigt die 3D-Vorschau, „Mit dieser Figur starten“ bestätigt (Maya)
    await p.click('#select [data-fig="maya"]'); await T(400);
    check(await p.evaluate(() => !document.querySelector('#select .sel-vorschau').hidden && /Mit dieser Figur starten/.test(document.querySelector('#select .sel-start').textContent)), 'Karte antippen: 3D-Vorschau mit „Mit dieser Figur starten“');
    await p.waitForFunction(() => window.__uv4.char.vorschau.geladen, null, { timeout: 90000 }).catch(() => {});
    check(await p.evaluate(() => window.__uv4.char.vorschau.geladen), 'Vorschau geladen: ' + await p.evaluate(() => window.__uv4.char.vorschau.quelle));
    const mk = await p.evaluate(() => document.querySelector('#select [data-fig="maya"]').innerText.trim().replace(/\s+/g, ' '));
    check(mk.toLowerCase() === 'herrin der vier elemente maya', 'Maya-Karte: „Maya“ mit Titel „Herrin der vier Elemente“ (+ Element-Zeichen): ' + mk);
    await p.click('#select .sel-start'); await T(600); await heroReady(p);
    check(await p.evaluate(() => document.getElementById('select').hidden && localStorage.getItem('universal-character-1') === 'maya' && localStorage.getItem('universal-welt-1') === 'antike'), 'Gespeichert: Figur maya, Welt antike');
    // Welt erneut wählen (Knopf „Welt“): nur der Schauplatz wechselt, Figur bleibt
    await p.click('.uvt-acts [data-v6="welt"]'); await T(300);
    check(await p.evaluate(() => !document.getElementById('weltwahl').hidden), 'Knopf „Welt“ öffnet die Weltwahl erneut');
    await p.click('#weltwahl button[data-welt="normal"]'); await frames(p, 4); await T(800);
    check(await p.evaluate(() => window.__uvt.welt === 'erde' && window.__uworld.chakraFigure() === 'maya' && localStorage.getItem('universal-welt-1') === 'normal'), 'Wechsel zur Normalen Welt: Erde, Figur bleibt Maya, gespeichert');
    check(errs.length === 0, 'Weltwahl Antike: 0 Konsolenfehler' + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
    ({ ctx, p, errs, ok } = await open(U, 'weltwahl=1', { fig: 'robinhood' }));
    await p.click('#weltwahl button[data-welt="normal"]'); await frames(p, 3);
    const s2 = await p.evaluate(() => ({ welt: window.__uvt.welt, input: window.__uvt.input.enabled, ww: document.getElementById('weltwahl').hidden }));
    check(s2.welt === 'erde' && s2.ww && s2.input, 'Normale Welt gewählt: Erde, Steuerung frei (Figur schon gewählt)');
    await heroReady(p); await T(1200); await frames(p, 3);
    const k = await p.evaluate(() => { window.__uv6.konturen.pflegen(); return { cel: window.__uv6.cel, comic: window.__uv6.comic, n: window.__uv6.konturen.anzahl, s: window.__uv6.konturen.sichtbar }; });
    check(k.cel && k.comic, 'Comic-Look: Cel-Shading aktiv');
    check(k.n >= 1 && k.s >= 1, `Konturen an animierten Figuren (${k.n} Hüllen, ${k.s} sichtbar)`);
    check(errs.length === 0, 'Weltwahl Normale Welt: 0 Konsolenfehler' + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
    ({ ctx, p, errs, ok } = await open(U, 'start=antike', { fig: 'doris' })); await frames(p, 4); await T(300);
    check(await p.evaluate(() => window.__uvt.welt === 'antike'), '?start=antike: direkt in der Antike');
    await ctx.close();
  }

  if (want('sokrates') || want('reise')) {
    const { ctx, p, errs } = await open(U, '', { fig: 'robinhood' });
    await heroReady(p);
    await p.evaluate(() => { const log = window.__v6log = []; for (const n of ['reise:start', 'reise:ankunft', 'quest:update', 'tempel:oben']) window.__uvt.events.on(n, (e) => log.push([n, JSON.parse(JSON.stringify(e || {}))])); });
    if (want('reise')) {
      // Kapitän-Gespräch: Dialog-Aktion schiffReise -> reise:start { nach, von, quelle:'dialog' } -> reise:ankunft { welt }
      await p.evaluate(() => window.__uvt.events.emit('schiff:reise', { ziel: 'antike', quelle: 'dialog' }));
      // Bordgespräch wie ein Spieler schließen (Esc), sonst wartet die Fahrt im Nebel
      for (let i = 0; i < 240; i++) { const done = await p.evaluate(() => { for (const d of [window.__uworld.dialog, window.__uv5.antike && window.__uv5.antike.dialog]) if (d && d.isOpen) d.close(); return window.__v6log.some((e) => e[0] === 'reise:ankunft'); }); if (done) break; await T(500); }
      const lg = await p.evaluate(() => window.__v6log.filter((e) => /^reise/.test(e[0])));
      const st = lg.filter((e) => e[0] === 'reise:start'), an = lg.filter((e) => e[0] === 'reise:ankunft');
      check(st.length === 1 && st[0][1].nach === 'antike' && st[0][1].von === 'erde' && st[0][1].quelle === 'dialog', 'reise:start { nach:antike, von:erde, quelle:dialog } (Alias schiff:reise, einmal)');
      check(an.length === 1 && an[0][1].welt === 'antike', 'reise:ankunft { welt:antike }');
    } else { await p.evaluate(() => window.__uv5.reise('antike', { sofort: true })); }
    await p.evaluate(() => { const d = window.__uv5.antike.dialog; if (d && d.isOpen) d.close(); });
    await frames(p, 3);
    if (want('sokrates')) {
      const a = await p.evaluate(() => { const ag = window.__uv5.antike.agora; const it = window.__uvt.interact.items.get('v5-sokrates'); const P = ag.lage.tempel;
        const y = it && window.__uvt.terrain.getHeightAt(it.x, it.z); return { it: it && { x: it.x, z: it.z }, auf: it && Math.hypot(it.x - P.x, it.z - P.z) < P.huegelR * 0.62 && y >= ag.top - 0.05, stylo: ag.stylo }; });
      check(a.it && a.auf, `Sokrates steht oben auf dem Tempelhügel vor dem Tempel (${a.it && a.it.x}, ${a.it && a.it.z})`);
      const d0 = await p.evaluate(() => window.__uvt.cam.distance);
      await p.evaluate(() => { const k = window.__uvt; k.controller.teleport(-76, 8); });
      await frames(p, 4);
      await p.evaluate(() => { for (const d of [window.__uworld.dialog, window.__uv5.antike.dialog]) if (d && d.isOpen) d.close(); }); await T(400);
      await p.evaluate(() => window.__uvt.interact.items.get('v5-sokrates').onInteract()); await T(700);
      const s = await p.evaluate(() => { const el = document.querySelector('.udlg.udlg-frei.on'); const cs = el && getComputedStyle(el); const pan = el && getComputedStyle(el.querySelector('.udlg-panel'));
        return { offen: !!el, frei: !!el && el.classList.contains('udlg-frei'), blur: cs && (cs.backdropFilter || cs.webkitBackdropFilter || ''), rand: pan && pan.borderTopWidth, bg: pan && pan.backgroundColor, text: el && el.querySelector('.udlg-typed').textContent, sp: el && el.querySelector('.udlg-speaker').textContent, dist: window.__uvt.cam.distance }; });
      check(s.offen && s.frei, 'Sokrates-Gespräch offen, freie Darstellung');
      check(/blur/.test(s.blur) && s.rand === '0px' && /rgba\(0, 0, 0, 0\)|transparent/.test(s.bg), `Hintergrund weich (${s.blur}), Text ohne Box (Rand ${s.rand})`);
      await T(2500);
      const tx = await p.evaluate(() => document.querySelector('.udlg.udlg-frei.on .udlg-typed').textContent);
      check(/Sei gegrüßt, Fremder\./.test(tx) && s.sp === 'Sokrates', `Sokrates zeigt nur die neutrale Zeile („${tx}“)`);
      check(s.dist < d0, `Kamera fährt heran (${d0.toFixed(1)} → ${s.dist.toFixed(1)})`);
      const q = await p.evaluate(() => window.__v6log.filter((e) => e[0] === 'quest:update').map((e) => e[1].id + ':' + e[1].status));
      check(q.includes('v5_sokrates:done') && q.includes('v5_geister:aktiv') && q.includes('v5_tempel:aktiv'), 'V5-Aufträge laufen weiter (v5_sokrates erledigt, Geister und Tempel aktiv)');
      await p.keyboard.press('Escape'); await T(800);
      const after = await p.evaluate(() => ({ offen: !!document.querySelector('.udlg.udlg-frei.on'), dist: window.__uvt.cam.distance }));
      check(!after.offen && Math.abs(after.dist - d0) < 0.01, 'Gespräch beendet, Kamera zurück');
      // Leichtmodus: ohne Unschärfe
      const lite = await p.evaluate(() => { document.body.classList.add('v6-lite'); const el = document.querySelector('.udlg'); el.classList.add('udlg-frei'); const v = getComputedStyle(el).backdropFilter; document.body.classList.remove('v6-lite'); return v; });
      check(!/blur/.test(lite || ''), 'Leichtmodus: Sokrates-Gespräch ohne Unschärfe');
    }
    check(errs.length === 0, 'Reise/Sokrates: 0 Konsolenfehler' + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }

  if (want('elemente')) {
    // Vier-Elemente-System: Worker-Kanal, Zuordnung je Figur, Erde Stufe 1 (heben, werfen, Wand), Ereignis element:gebaendigt
    for (const lite of [false, true]) {
      const N = lite ? 'Leicht: ' : 'Desktop: ';
      const { ctx, p, errs, ok } = await open(U, '', { lite, fig: 'christine' });
      check(ok, N + 'Spiel startet (Christine Fee)'); await heroReady(p); await frames(p, 10);
      await p.waitForFunction(() => window.__uv6.kanal.modus === 'lokal' || window.__uv6.kanal.bereit >= window.__uv6.kanal.worker.length, null, { timeout: 20000 }).catch(() => {});
      const k = await p.evaluate(() => ({ modus: window.__uv6.kanal.modus, worker: window.__uv6.kanal.worker, bereit: window.__uv6.kanal.bereit }));
      check(lite ? k.modus === 'kombi' && k.worker.length === 1 : k.modus === 'getrennt' && k.worker.join() === 'welt,baendigen,physik', N + `Worker: ${k.modus} (${k.worker.join(', ')}), bereit ${k.bereit}`);
      await p.evaluate(() => { window.__ev = []; window.__uvt.events.on('element:gebaendigt', (d) => window.__ev.push(d)); });
      const st = await p.evaluate(() => window.__uv6.elemente.stand);
      check(st && st.elemente.join() === 'erde' && st.stufen.erde === 1, N + `Christine Fee: Erde Stufe 1 (${st && st.elemente.join()} / ${st && JSON.stringify(st.stufen)})`);
      await p.keyboard.press('KeyG'); await frames(p, 6); await p.waitForTimeout(300);
      check(await p.evaluate(() => !!window.__uv6.elemente.gehoben), N + 'G hebt einen Stein');
      await p.keyboard.press('KeyG'); await frames(p, 4); await p.waitForTimeout(300);
      const flug = await p.evaluate(() => window.__uv6.elemente.koerper.size);
      await p.keyboard.press('KeyH'); await frames(p, 20); await p.waitForTimeout(500);
      const ev = await p.evaluate(() => window.__ev.map((e) => e.faehigkeit).join(','));
      check(ev === 'stein_heben,stein_werfen,erdwand' && flug >= 1, N + 'element:gebaendigt: ' + ev + ` (Stein im Flug: ${flug})`);
      check(await p.evaluate(() => window.__ev.every((e) => e.figur === 'christine' && e.element === 'erde')), N + 'Ereignisdaten { figur, element, faehigkeit }');
      check(await p.evaluate(() => window.__uv6.elemente.waende.length === 1), N + 'H baut eine Erdwand');
      check(await p.evaluate(() => window.__uv6.kanal.stats.verworfen === 0), N + 'Netcode: keine verworfenen Nachrichten');
      check(!errs.length, N + 'keine Konsolenfehler ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    // Zuordnung je Figur (figuren.json, Robin 09:57)
    const { ctx, p, ok } = await open(U, '', { fig: 'simon' }); check(ok, 'Simon startet'); await heroReady(p); await frames(p, 5);
    const z = await p.evaluate(() => { const ch = window.__uworld.chakras; const r = {}; for (const f of ['doris', 'robinhood', 'simon', 'christine', 'magiceric', 'siva', 'maya']) { window.__uv4.look; r[f] = window.__uv6.regeln(f); } return r; });
    check(z.doris.join() === 'erde,wasser' && z.robinhood.join() === 'luft' && z.simon.join() === 'luft,feuer' && z.christine.join() === 'erde' && z.magiceric.join() === 'erde' && z.siva.join() === 'erde' && z.maya.join() === '',
      'Elemente: ' + Object.entries(z).map(([f, e]) => f + '=' + (e.join('+') || '–')).join(' '));
    await p.evaluate(() => window.__uv6.elemente.waehle('feuer')); await p.keyboard.down('KeyQ'); await p.keyboard.press('Digit2'); await p.keyboard.up('KeyQ');
    check(await p.evaluate(() => window.__uv6.elemente.aktiv === 'feuer' && window.__uv4v.weap.equipped !== 'schwert'), 'Simon: Q-Rad, Taste 2 belegt (Wasser) ist gesperrt, Waffe 2 nicht gewählt');
    await p.keyboard.down('KeyQ'); await p.keyboard.press('Digit4'); await p.keyboard.up('KeyQ');
    check(await p.evaluate(() => window.__uv6.elemente.aktiv === 'luft'), 'Simon: Q + 4 wählt Luft');
    await ctx.close();
  }
  if (want('budget')) {
    const VIEWS = [['dorf', 'erde', 0, 34, 0, 0.15], ['agora', 'antike', -30, 2, 1.5708, 0.12]];
    async function measure(url0, lite) {
      const { ctx, p } = await open(url0, '', { lite, fig: 'robinhood' }); await heroReady(p); await T(1500);
      await p.evaluate(() => { const k = window.__uvt; if (k.animals) k.animals.update = () => {}; });
      const out = {};
      for (const [id, welt, x, z, yaw, pi] of VIEWS) {
        if (welt === 'antike') { await p.evaluate(() => window.__uv5.reise('antike', { sofort: true })); await p.evaluate(() => { const d = window.__uv5.antike.dialog; if (d && d.isOpen) d.close(); }); }
        await p.evaluate(([x, z, yaw, pi]) => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(x, z); k.cam.yaw = yaw; k.cam.pitch = pi; k.cam.first = true; if (window.__uv6) window.__uv6.konturen.pflegen && window.__uv6.konturen.pflegen(); }, [x, z, yaw, pi]);
        await T(1500); await frames(p, 4);
        let a = await p.evaluate(() => window.__uvt.stats());
        for (let i = 0; i < 15; i++) { await T(400); await frames(p, 2); const b = await p.evaluate(() => window.__uvt.stats()); if (b.drawCalls === a.drawCalls && b.triangles === a.triangles) break; a = b; }
        out[id] = { drawCalls: a.drawCalls, triangles: a.triangles };
      }
      await ctx.close(); return out;
    }
    for (const lite of [false, true]) {
      const tag = lite ? 'Lite' : 'Desktop';
      const v6 = await measure(U, lite); const v5 = UB ? await measure(UB, lite) : null; report[tag] = { v6, v5 };
      for (const id of Object.keys(v6)) {
        const a = v5 && v5[id], b = v6[id];
        // Zuschlag für Konturen (nur Desktop): je umrandetem Netz +1 Draw Call und seine Dreiecke noch einmal
        // (Spielfigur 3 Netze, Pferd, Adler, nächste Figuren, höchstens 6 weitere). Lite: keine Konturen, Budget exakt wie V5.
        const dc = lite ? 0 : 6, tri = lite ? 1.0 : 1.08;
        if (a) check(b.drawCalls <= a.drawCalls + dc && b.triangles <= a.triangles * tri, `Budget ${tag} ${id}: V5 ${a.drawCalls} DC / ${a.triangles} → V6 ${b.drawCalls} DC / ${b.triangles}`);
        else console.log(`INFO  Budget ${tag} ${id}: V6 ${b.drawCalls} DC / ${b.triangles}`);
      }
    }
    fs.mkdirSync(path.join(__dirname, 'ergebnis'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'ergebnis/budget.json'), JSON.stringify(report, null, 1));
  }
  await browser.close(); srv.close(); if (srvB) srvB.close();
  console.log(`\n${nOk} OK, ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
