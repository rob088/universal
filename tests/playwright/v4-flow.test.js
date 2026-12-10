// Browser-Tests V4: Start auf der Erde (300 Gold, 500 Holz), Waffen (Axt/Schwert/Bogen mit Zielen), Händler-Tausch, Jagd,
// Auftrag -> Wahl A (Orden-Marker) und Wahl B (Weltwandel Antike, Oliven). Desktop (Maus) und Handy (Zielknopf).
// Aufruf: URL=http://127.0.0.1:PORT/ SHOTS=<Ordner>/ node v4-flow.test.js   ONLY=desktop|iphone|tablet
const { chromium, devices } = require('playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:8811/';
const SHOTS = process.env.SHOTS || '../shots/';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (q) => URL0 + (URL0.includes('?') ? '&' : '?') + q;
const strip = ({ defaultBrowserType, ...o }) => o;
const PROFILES = [
  ['desktop', { viewport: { width: 1440, height: 900 } }, false],
  ['iphone', strip(devices['iPhone 13']), true],
  ['tablet', { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, true],
];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(opts, q, pre) {
    const ctx = await browser.newContext(opts); const page = await ctx.newPage(); const errs = [];
    await page.addInitScript(pre || (() => { try { if (!sessionStorage.getItem('v4seed')) { sessionStorage.setItem('v4seed', '1'); localStorage.setItem('universal-character-1', 'robinhood'); } } catch (_) { /* */ } }));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    await page.goto(url(q));
    await page.waitForFunction(() => window.__uv4v && window.__uvt && window.__uvt.stats().frames > 5 && window.__uvt.animals && window.__uvt.animals.ready && window.__uv4.hero.model, null, { timeout: 240000 });
    await T(800);
    return { ctx, page, errs };
  }
  const F = (p, n) => p.evaluate((n) => new Promise((res) => { const k = window.__uvt; const f0 = k.stats().frames; const iv = setInterval(() => { if (k.stats().frames >= f0 + n) { clearInterval(iv); res(); } }, 50); }), n);
  // Spieler vor ein Tier stellen (Tiere eingefroren), Kamera auf das Tier richten
  const face = (p) => p.evaluate(() => {
    const k = window.__uvt, A = k.animals; A.frozen = true;
    const a = A.list.find((x) => x.alive && x.kind === 'reh') || A.list.find((x) => x.alive && x.kind === 'hase'); const g = a.g.position;
    const px = g.x + 9, pz = g.z + 9; k.controller.teleport(px, pz); k.controller.stop();
    const dx = g.x - px, dz = g.z - pz; k.cam.yaw = Math.atan2(-dx, -dz); k.cam.pitch = 0.16; window.__target = a.id; return a.id;
  });

  // Fadenkreuz genau auf das Tier legen (Gelände ist uneben): Neigung der Kamera in wenigen Schritten nachstellen
  const aimFix = (p, id) => p.evaluate(async (id) => {
    const k = window.__uvt, wf = (n) => new Promise((res) => { const f0 = k.stats().frames; const iv = setInterval(() => { if (k.stats().frames >= f0 + n) { clearInterval(iv); res(); } }, 40); });
    const tgt = () => { if (id === 'hirsch') { const P = window.__uhirsch.group.position; return { x: P.x, y: P.y + 1.0, z: P.z }; } const a = k.animals.list.find((x) => x.id === id); const P = a.g.position; return { x: P.x, y: P.y + a.K.y * a.K.scale, z: P.z }; };
    for (let i = 0; i < 5; i++) { await wf(3); const r = k.cam.aimRay(), t = tgt(); const dx = t.x - r.origin.x, dz = t.z - r.origin.z, dy = t.y - r.origin.y; const et = Math.atan2(dy, Math.hypot(dx, dz)), ec = Math.asin(r.dir.y); k.cam.pitch = Math.max(-0.4, Math.min(1.2, k.cam.pitch + (ec - et))); }
    await wf(3);
  }, id);
  for (const [name, opts, touch] of PROFILES) {
    if (ONLY && !ONLY.includes(name)) continue;
    const N = name + ': ';
    // ---------- Start, HUD, Waffen, Händler, Jagd, Wahl A ----------
    let { ctx, page: p, errs } = await open(opts, 'test=1');
    check(await p.evaluate(() => document.body.dataset.welt === 'erde'), N + 'Start auf der Erde');
    const hud = await p.evaluate(() => document.querySelector('.ug-res').innerText);
    check(/300\s*Gold/.test(hud) && /500\s*Holz/.test(hud) && /12\s*Pfeile/.test(hud), N + 'HUD: 300 Gold, 500 Holz, 12 Pfeile (deutsch)');
    check(await p.evaluate(() => !/€/.test(document.body.innerText)), N + 'kein Euro-Zeichen');
    await p.screenshot({ path: SHOTS + 'v4-' + name + '-start-hud.png' });
    // Waffen umschalten
    if (!touch) { await p.keyboard.press('Digit3'); } else { await p.tap('[data-v4w="bogen"]'); }
    await T(300);
    check(await p.evaluate(() => window.__uv4v.weap.equipped === 'bogen' && document.getElementById('v4-cross').classList.contains('on')), N + 'Bogen in der Hand, Fadenkreuz sichtbar');
    if (!touch) await p.keyboard.press('Digit2'); else await p.tap('[data-v4w="schwert"]'); await T(300);
    check(await p.evaluate(() => window.__uv4v.weap.equipped === 'bogen'), N + 'Schwert gesperrt, bis es gekauft ist (Bogen bleibt)');
    if (!touch) await p.keyboard.press('Digit1'); else await p.tap('[data-v4w="axt"]'); await T(300);
    check(await p.evaluate(() => window.__uv4v.weap.equipped === 'axt'), N + 'Axt in der Hand');
    // Axt schlägt einen Baum
    const holz0 = await p.evaluate(() => window.__uv4v.game.state().res.holz);
    await p.evaluate(() => { const k = window.__uvt; const t = k.terrain.trees.list.find((x) => x.forest && x.alive); k.controller.teleport(t.x + 1.2, t.z); k.controller.stop(); window.__uv4v.weap.swing(); });
    await F(p, 8); await T(700);
    check(await p.evaluate(() => window.__uv4v.game.state().res.holz) > holz0, N + 'Axt: Baum geschlagen, Holz +');
    // Bogen zielen
    if (!touch) await p.keyboard.press('Digit3'); else await p.tap('[data-v4w="bogen"]'); await T(200);
    const arrows0 = await p.evaluate(() => window.__uv4v.game.state().res.pfeile);
    const tid = await face(p); await F(p, 6); await aimFix(p, tid); await T(300);
    // Fehlschuss zuerst: Kamera weg vom Tier, Pfeil fliegt im Bogen
    if (!touch) {
      await p.mouse.move(opts.viewport.width / 2, opts.viewport.height / 2); await p.mouse.down(); await T(250);
      check(await p.evaluate(() => window.__uv4v.weap.aiming && document.getElementById('v4-cross').classList.contains('aim')), N + 'Maus halten: Bogen gespannt, Fadenkreuz aktiv');
      await p.screenshot({ path: SHOTS + 'v4-' + name + '-bogen-zielen.png' });
      await T(500); await p.mouse.up();
    } else {
      await p.dispatchEvent('#v4-act', 'pointerdown', { pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0 }); await T(250);
      check(await p.evaluate(() => window.__uv4v.weap.aiming), N + 'Zielknopf gehalten: Bogen gespannt');
      await p.screenshot({ path: SHOTS + 'v4-' + name + '-bogen-zielen.png' });
      await T(500); await p.dispatchEvent('#v4-act', 'pointerup', { pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0 });
    }
    // V5: m.hit zählt schon beim Abschuss (Trainingspfeil, Treffer nicht nötig) -> auf den Flug des Pfeils warten, nicht auf m.hit
    await p.waitForFunction(() => !window.__uvt.bow.arrows.some((a) => a.live), null, { timeout: 120000, polling: 250 }).catch(() => {}); await T(500);
    check(await p.evaluate(() => window.__uv4v.game.state().res.pfeile) === arrows0 - 1, N + 'Ein Pfeil verbraucht');
    check(await p.evaluate(() => window.__uv4v.game.state().m.hit), N + 'Tier mit dem Bogen getroffen (Auftrag b)');
    check(await p.evaluate(() => { const a = window.__uvt.animals.list.find((x) => x.id === window.__target); return !a.alive; }), N + 'Tier fällt einfach um (kein Blut)');
    // Händler: Gespräch -> Tausch
    await p.evaluate(() => { window.__uvt.input.enabled = true; });
    await p.evaluate(() => { window.__uv4v.game.openShop(); }); await T(900);
    check(await p.evaluate(() => !!document.querySelector('.ug-shop.on')), N + 'Tausch-Bildschirm offen');
    await p.screenshot({ path: SHOTS + 'v4-' + name + '-haendler-tausch.png' });
    const before = await p.evaluate(() => ({ ...window.__uv4v.game.state().res }));
    await p.click('.ug-shop [data-id="pfeile_gold"]'); await T(200); await p.click('.ug-shop .buy'); await T(400);
    const after = await p.evaluate(() => ({ ...window.__uv4v.game.state().res }));
    check(after.pfeile === before.pfeile + 10 && after.gold === before.gold - 20, N + 'Tausch: 10 Pfeile für 20 Gold');
    await p.click('.ug-shop [data-id="schwert_holz"]'); await T(200); await p.click('.ug-shop .buy'); await T(400);
    check(await p.evaluate(() => window.__uv4v.game.state().upg.includes('schwert') && window.__uv4v.game.state().res.holz < 400), N + 'Tausch: Schwert gegen Holz');
    await p.click('.ug-shop .ug-close'); await T(700);
    // Wahl-Dialog
    await p.waitForFunction(() => !document.getElementById('v4-choice').hidden, null, { timeout: 60000 }).catch(() => {});
    check(await p.evaluate(() => !document.getElementById('v4-choice').hidden), N + 'Auftrag erfüllt: Wahl-Dialog mit zwei Wegen');
    await p.screenshot({ path: SHOTS + 'v4-' + name + '-wahl.png' });
    if (!touch) await p.keyboard.press('KeyA'); else await p.tap('[data-choice="erde"]'); await T(600);
    check(await p.evaluate(() => window.__uv4v.game.state().m.choice === 'erde' && document.getElementById('v4-choice').hidden), N + 'Wahl A: Erde bleiben');
    check(await p.evaluate(() => { const m = window.__uvt.map.markers.get('eric_hut'); return !!m && window.__uvt.map.waypoint && window.__uvt.map.waypoint.id === 'eric_hut'; }), N + 'Wahl A: Orden-Marker auf Karte und Kompass/Minikarte gesetzt');
    await F(p, 4); await p.screenshot({ path: SHOTS + 'v4-' + name + '-orden-marker.png' });
    check(errs.length === 0, N + 'keine Konsolenfehler (Wahl A) ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();

    // ---------- Wahl B: Weltwandel ----------
    ({ ctx, page: p, errs } = await open(opts, 'test=1&antike=1', () => { try { if (!sessionStorage.getItem('v4seed')) { sessionStorage.setItem('v4seed', '1'); localStorage.setItem('universal-character-1', 'doris'); localStorage.setItem('universal-v4-save-1', JSON.stringify({ v: 1, res: { holz: 500, gold: 300, fell: 0, federn: 0, pfeile: 12, oliven: 0 }, total: { holz: 0, fell: 0, federn: 0, oliven: 0 }, upg: [], visited: {}, unlocked: {}, m: { trade: true, hit: true, holz: true, choice: null } })); } } catch (_) { /* */ } }));
    await p.waitForFunction(() => !document.getElementById('v4-choice').hidden, null, { timeout: 60000 }).catch(() => {});
    check(await p.evaluate(() => !document.getElementById('v4-choice').hidden), N + 'Wahl B: Dialog erscheint');
    if (!touch) await p.keyboard.press('KeyB'); else await p.tap('[data-choice="antike"]');
    await p.waitForFunction(() => document.body.dataset.welt === 'antike', null, { timeout: 30000 }).catch(() => {});
    await T(2500);
    check(await p.evaluate(() => document.body.dataset.welt === 'antike' && window.__uv4v.wandel.active && window.__uv4v.game.state().m.choice === 'antike'), N + 'Wahl B: Welt wandelt sich zur Antike (gleiche Karte)');
    check(await p.evaluate(() => !!window.__uvt.scene.getObjectByName('wandel-staetten') && window.__uvt.scene.getObjectByName('wandel-staetten').visible), N + 'Antike: Tempel und Säulen (Umgebungspaket) stehen');
    check(await p.evaluate(() => window.__uv4v.wandel.items.length >= 8), N + 'Antike: Olivenbäume pflückbar');
    await p.evaluate(() => { const it = window.__uv4v.wandel.items[0]; const k = window.__uvt; k.controller.teleport(it.x + 2, it.z); k.controller.stop(); k.cam.yaw = 0.6; k.cam.pitch = 0.18; k.input.enabled = true; });
    await F(p, 5); await T(500);
    await p.screenshot({ path: SHOTS + 'v4-' + name + '-antike.png' });
    const o0 = await p.evaluate(() => window.__uv4v.game.state().res.oliven);
    await p.evaluate(() => window.__uv4v.wandel.items[0].onInteract()); await T(300);
    check(await p.evaluate(() => window.__uv4v.game.state().res.oliven) === o0 + 2, N + 'Oliven gepflückt (+2), HUD zeigt Oliven');
    check(/Oliven/.test(await p.evaluate(() => document.querySelector('.ug-res').innerText)), N + 'HUD: Oliven (deutsch)');
    // Neuladen: Antike bleibt
    await p.reload(); await p.waitForFunction(() => window.__uv4v && window.__uvt.stats().frames > 5, null, { timeout: 240000 }); await T(1500);
    check(await p.evaluate(() => document.body.dataset.welt === 'antike'), N + 'Neuladen: Antike bleibt');
    // Tempel zeigen
    await p.evaluate(() => { const k = window.__uvt, V = k.terrain.zones.village; k.controller.teleport(V.x - 6, V.z + 40); k.controller.stop(); k.cam.yaw = Math.PI; k.cam.pitch = 0.12; });
    await F(p, 6); await T(600); await p.screenshot({ path: SHOTS + 'v4-' + name + '-antike-tempel.png' });
    check(errs.length === 0, N + 'keine Konsolenfehler (Wahl B) ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();

    // ---------- Hirsch (Umgebungspaket) und Händler (Farmer): Bogentreffer -> jagd:treffer -> jagd:gefallen; Gespräch -> handel:start ----------
    ({ ctx, page: p, errs } = await open(opts, 'test=1'));
    await p.waitForFunction(() => window.__uhirsch && window.__uhaendler, null, { timeout: 120000 });
    check(await p.evaluate(() => window.__uhaendler.zustand === 'idle'), N + 'Händler (Farmer) steht am Stand');
    await p.evaluate(() => { window.__uvt.events.on('jagd:treffer', () => { window.__sawTreffer = true; }); window.__uvt.events.on('handel:geste', () => { window.__sawGeste = true; }); });
    await p.evaluate(() => { window.__uvt.interact.items.get('haendler').onInteract(); }); await T(500);
    check(await p.evaluate(() => window.__uhaendler.zustand === 'geste'), N + 'Händler-Dialog -> handel:start -> Handelsgeste');
    await p.evaluate(() => window.__uworld.dialog.close()); await T(300);
    await p.evaluate(() => { const k = window.__uvt; k.animals.frozen = true; const g = window.__uhirsch.group.position; const px = g.x + 9, pz = g.z + 9; k.controller.teleport(px, pz); k.controller.stop(); k.cam.yaw = Math.atan2(-(g.x - px), -(g.z - pz)); k.cam.pitch = 0.16; });
    await F(p, 6); await aimFix(p, 'hirsch'); await T(300);
    if (!touch) await p.keyboard.press('Digit3'); else await p.tap('[data-v4w="bogen"]'); await T(200);
    await p.evaluate(() => { window.__uv4v.weap.startAim(); }); await T(500); await p.evaluate(() => { window.__uv4v.weap.releaseAim(); });
    await p.waitForFunction(() => window.__uhirsch.tot || !window.__uvt.bow.arrows.some((a) => a.live), null, { timeout: 120000, polling: 250 }).catch(() => {});
    await p.waitForFunction(() => window.__uhirsch.fertig, null, { timeout: 60000, polling: 250 }).catch(() => {});
    check(await p.evaluate(() => window.__sawTreffer === true && window.__uhirsch.tot), N + 'Hirsch: Bogentreffer -> jagd:treffer, Tier fällt');
    check(await p.evaluate(() => window.__uhirsch.fertig === true && window.__uv4v.game.state().m.hit), N + 'Hirsch: jagd:gefallen, Auftrag „Tier getroffen“ erfüllt');
    check(errs.length === 0, N + 'keine Konsolenfehler (Hirsch/Händler) ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();

    // ---------- Wahl über den Händler-Baum (feste Pfade, Hooks weltWandel / quest) ----------
    for (const [weg, pfad] of [['erde', [0, 0, 0]], ['antike', [0, 1, 0]]]) {
      ({ ctx, page: p, errs } = await open(opts, 'test=1&antike=1', () => { try { if (!sessionStorage.getItem('v4seed')) { sessionStorage.setItem('v4seed', '1'); localStorage.setItem('universal-character-1', 'doris'); localStorage.setItem('universal-v4-save-1', JSON.stringify({ v: 1, res: { holz: 500, gold: 300, fell: 0, federn: 0, pfeile: 12, oliven: 0 }, total: { holz: 0, fell: 0, federn: 0, oliven: 0 }, trades: 1, upg: [], visited: {}, unlocked: {}, m: { trade: true, hit: true, holz: true, choice: null } })); } } catch (_) { /* */ } }));
      // echtes E am Händler: Dialogfenster muss sichtbar erscheinen (nicht nur das Ereignis dialog:open)
      await p.evaluate(() => { const k = window.__uvt, it = k.interact.items.get('haendler'), v = new (k.player.position.constructor)(); k.interact.pos(it, v); k.controller.teleport(v.x + 1.4, v.z); k.controller.stop(); });
      await F(p, 6); await T(400);
      if (!touch) await p.keyboard.press('KeyE'); else await p.evaluate(() => window.__uvt.interact.interact());
      await T(900);
      check(await p.evaluate(() => { const d = document.querySelector('.udlg.on'); const r = d && d.getBoundingClientRect(); return !!r && r.width > 100 && /Antwort|Händler|HÄNDLER/i.test(d.innerText); }), N + 'Händler-Baum (' + weg + '): E öffnet ein sichtbares Dialogfenster');
      if (weg === 'erde') await p.screenshot({ path: SHOTS + 'v4-' + name + '-haendler-dialog.png' });
      const D = () => p.evaluate(() => window.__uworld.dialog.nodeId);
      check(await D() === 'mission_fertig', N + 'Händler-Baum (' + weg + '): nach Auftrag springt er zu „mission_fertig“');
      for (const i of [0, ...(weg === 'erde' ? [0, 0] : [1, 0])].slice(0, 3)) { await p.evaluate((i) => window.__uworld.dialog.choose(i), i); await T(350); }
      await T(1500);
      check(await p.evaluate((w) => window.__uv4v.game.state().m.choice === w, weg), N + 'Händler-Baum: Wahl ' + weg + ' gesetzt');
      if (weg === 'erde') {
        check(await p.evaluate(() => !!window.__uvt.map.markers.get('eric_hut') && document.querySelector('.uhud-quests [data-q="v4_orden"]') !== null), N + 'Händler-Baum Erde: Marker und Auftrag „Orden“ in der Liste');
      } else {
        check(await p.evaluate(() => document.body.dataset.welt === 'antike'), N + 'Händler-Baum Antike: Welt gewandelt');
        check(await p.evaluate(() => document.querySelector('.uhud-quests [data-q="sammeln"]') !== null), N + 'Händler-Baum Antike: Auftragsliste wechselt auf Oliven');
      }
      check(errs.length === 0, N + 'keine Konsolenfehler (Händler-Baum ' + weg + ') ' + JSON.stringify(errs.slice(0, 3)));
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`\n${nOk} OK, ${fails.length} FEHL`); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(2); });
