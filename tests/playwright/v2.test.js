// Browser-Tests für die offene Karte (V2.1). Nur lokal.
// Aufruf: URL=http://127.0.0.1:PORT/demo.html SHOTS=../shots/ node v2.test.js   (braucht playwright-core + Chrome)
const { chromium, devices } = require('playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:8977/demo.html';
const SHOTS = process.env.SHOTS || '../shots/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
let SHOTS_SELECT_DONE = false;
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (q) => URL0 + (URL0.includes('?') ? '&' : '?') + q;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(opts, q) {
    const ctx = await browser.newContext(opts); const page = await ctx.newPage(); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    const t0 = Date.now();
    await page.goto(url(q));
    await page.waitForFunction(() => window.__uvt && window.__ugame && window.__udeities && window.__uvt.stats().frames > 5, null, { timeout: 90000 });
    // Figurwahl (nur in der Seite, nicht in der Demo)
    if (await page.evaluate(() => { const s = document.getElementById('select'); return !!s && !s.hidden; })) {
      if (!SHOTS_SELECT_DONE) { await page.screenshot({ path: SHOTS + (opts.hasTouch ? 'iphone' : 'desktop') + '-figurwahl.png' }); }
      await page.click('[data-fig="robinhood"]');
      await page.waitForFunction(() => window.__uvt.player.children.some((c) => c.children && c.children.some((m) => m.name === 'figure')), null, { timeout: 90000 }).catch(() => errs.push('Figur nicht geladen'));
    }
    const load = Date.now() - t0;
    await page.evaluate(() => localStorage.clear());
    return { ctx, page, errs, load };
  }
  const pos = (p) => p.evaluate(() => { const v = window.__uvt.player.position; return { x: v.x, z: v.z }; });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const tp = (p, x, z, yaw) => p.evaluate(([x, z, yaw]) => { const k = window.__uvt; k.controller.teleport(x, z); if (yaw !== undefined) k.cam.yaw = yaw; k.cam.first = true; }, [x, z, yaw]);
  const noHScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth);
  const perfStats = {};
  // Tier vor die Kamera stellen (Tiere einfrieren), Bildschirmposition zurückgeben
  const placeAnimal = (p, kind, dist) => p.evaluate(([kind, dist]) => {
    const k = window.__uvt, A = k.animals; A.frozen = true;
    const a = A.list.find((x) => x.kind === kind && x.alive && x.g.visible) || A.list.find((x) => x.kind === kind);
    if (!a.alive) A.respawn(a);
    const pp = k.player.position, fx = -Math.sin(k.cam.yaw), fz = -Math.cos(k.cam.yaw);
    const x = pp.x + fx * dist, z = pp.z + fz * dist; a.g.position.set(x, k.terrain.getHeightAt(x, z), z); a.fly = 0;
    for (const b of A.list) if (b !== a && b.g.position.distanceTo(a.g.position) < 6) b.g.position.x += 12;
    k.camera.updateMatrixWorld(); const v = a.g.position.clone(); v.y += a.K.y * a.K.scale; v.project(k.camera);
    return { id: a.id, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  }, [kind, dist]);
  const animalAlive = (p, id) => p.evaluate((id) => window.__uvt.animals.list.find((a) => a.id === id).alive, id);
  const overlaps = (p, sel) => p.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)].filter((el) => !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > 0.05 && el.getBoundingClientRect().width > 0);
    const out = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
      if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push((els[i].className || els[i].id) + ' × ' + (els[j].className || els[j].id));
    }
    return out;
  }, sel);
  const UI_SEL = '.uvt-toast, .uvt-mini, .uvt-wp, .uvt-acts, .uvt-prompt, .uvt-keys, .uvt-joy, .ug-res, #banner, #fbBtn';

  // ======================= Desktop =======================
  {
    const { ctx, page: p, errs, load } = await open({ viewport: { width: 1280, height: 800 } }, 'test=1&lite=0');
    perfStats.desktopLoadMs = load;
    await T(2500); await p.screenshot({ path: SHOTS + 'desktop-start.png' });
    const r0 = await p.evaluate(() => window.__ugame.state().res);
    check(r0.holz === 100 && r0.gold === 100, `Start: 100 Holz und 100 Gold (${r0.holz}/${r0.gold})`);
    check(await p.evaluate(() => /100/.test(document.querySelector('.ug-res [data-res="gold"]').textContent) && !!document.querySelector('.ug-res [data-res="gold"] svg')), 'HUD: Gold-Münzen mit Münz-Symbol');
    check(await noHScroll(p), 'Desktop: kein horizontales Scrollen');
    check(await p.evaluate(() => window.__ugame.progress().holz === 0 && /0\/5/.test(document.querySelector('.ug-res [data-q="holz"]').textContent) && /0\/3/.test(document.querySelector('.ug-res [data-q="fell"]').textContent) && /0\/1/.test(document.querySelector('.ug-res [data-q="handel"]').textContent)), 'Start: Fortschritt Holz 0/5, Felle 0/3, Handel 0/1 (100 Holz Bestand zählen nicht)');
    check(await p.evaluate(() => !!document.querySelector('.uvt-help') && document.querySelector('.ug-how').hidden), 'How to play: „?“-Knopf da, Panel zu (Testmodus)');
    await p.click('.uvt-help'); await T(300);
    const hw = await p.evaluate(() => { const c = document.querySelector('.ug-how .card'), r = c.getBoundingClientRect(); return { open: !document.querySelector('.ug-how').hidden, lines: c.querySelectorAll('li').length, text: c.textContent, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
    check(hw.open && hw.lines === 5 && /3 pelts, 1 trade and 5 wood/.test(hw.text) && /WASD/.test(hw.text) && hw.inView, 'How to play (Desktop): 5 englische Zeilen + Steuerzeile, im Bild');
    await p.screenshot({ path: SHOTS + 'desktop-howto.png' });
    await p.click('.ug-how .ok'); await T(200);
    check(await p.evaluate(() => document.querySelector('.ug-how').hidden && window.__uvt.input.enabled), 'How to play: schließen gibt die Steuerung frei');
    // WASD
    let a = await pos(p); await p.keyboard.down('KeyW'); await T(2000); await p.keyboard.up('KeyW'); let b = await pos(p);
    check(dist(a, b) > 1, `Desktop: W bewegt die Figur (${dist(a, b).toFixed(1)} m)`);
    a = b; await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyD'); await T(1500); await p.keyboard.up('KeyD'); await p.keyboard.up('ShiftLeft'); b = await pos(p);
    check(dist(a, b) > 1, `Desktop: Shift+D rennt seitlich (${dist(a, b).toFixed(1)} m)`);
    // Maus-Blick
    const y0 = await p.evaluate(() => window.__uvt.cam.yaw);
    await p.mouse.move(640, 300); await p.mouse.down(); await p.mouse.move(760, 310, { steps: 6 }); await p.mouse.up();
    check(Math.abs((await p.evaluate(() => window.__uvt.cam.yaw)) - y0) > 0.2, 'Desktop: Maus ziehen dreht die Kamera');
    // Klick = hinlaufen
    await tp(p, 0, 40, 0); await T(400); a = await pos(p);
    await p.mouse.click(640, 470); await T(150);
    const goal = await p.evaluate(() => window.__uvt.controller.goal && { x: window.__uvt.controller.goal.x, z: window.__uvt.controller.goal.z });
    await T(4000); b = await pos(p);
    check(!!goal && dist(a, b) > 1.5, `Desktop: Klick auf den Boden = hinlaufen (${dist(a, b).toFixed(1)} m)`);
    // Karte
    await p.keyboard.press('KeyM'); await T(300);
    check(await p.evaluate(() => window.__uvt.map.isOpen && !document.querySelector('.uvt-map').hidden), 'Desktop: M öffnet die Karte');
    const types = await p.evaluate(() => [...document.querySelectorAll('.uvt-mk')].map((e) => e.dataset.type + (e.classList.contains('locked') ? ':gesperrt' : '')));
    check(['haendler', 'holz', 'jagd', 'auftrag', 'station:gesperrt'].every((t) => types.includes(t)), 'Karte: Händler, Holz, Jagd, Aufträge, Raumstation (gesperrt) – ' + types.join(', '));
    check(!types.some((t) => t.startsWith('zukunft')), 'Karte: Zukunft 1 noch verborgen');
    await p.click('.uvt-mk[data-mid="haendler"]'); await T(200);
    check(await p.evaluate(() => window.__uvt.map.waypoint && window.__uvt.map.waypoint.id === 'haendler'), 'Karte: Klick auf Händler setzt Wegpunkt');
    await p.screenshot({ path: SHOTS + 'desktop-karte.png' });
    await p.keyboard.press('KeyM'); await T(300);
    check(await p.evaluate(() => !window.__uvt.map.isOpen && window.__uvt.map.beam.visible), 'Karte zu, Wegpunkt-Säule in der Welt sichtbar');
    check(await p.evaluate(() => !document.querySelector('.uvt-wp').hidden && /Händler/.test(document.querySelector('.uvt-wp').textContent)), 'Wegpunkt-Anzeige unter der Minikarte');
    // Interaktion Händler
    await p.evaluate(() => { const t = window.__ugame.trader.group.position; window.__uvt.controller.teleport(t.x, t.z + 2.2); window.__uvt.cam.first = true; });
    await T(500);
    check(await p.evaluate(() => !document.querySelector('.uvt-prompt').hidden && /Händler/.test(document.querySelector('.uvt-prompt').textContent)), 'Interaktion: Hinweis „E · Mit dem Händler handeln“');
    await p.screenshot({ path: SHOTS + 'desktop-haendler.png' });
    await p.keyboard.press('KeyE'); await T(1500);
    check(await p.evaluate(() => { const e = document.querySelector('.ug-shop'); return !e.hidden && e.classList.contains('on') && document.body.classList.contains('ug-shop-open'); }), 'E öffnet den Händler (3D-Ausrüstung)');
    check(await p.evaluate(() => window.__ugame.shop.el.querySelectorAll('.card').length === 4 && !!document.querySelector('.ug-shop canvas')), 'Händler: 4 Aufwertungen + 3D-Vorschau');
    await p.click('.ug-shop .card[data-id="bogen"]'); await T(1800);
    await p.screenshot({ path: SHOTS + 'desktop-haendler-ausruestung.png' });
    await p.click('.ug-shop .card[data-id="axt"]'); await T(400); await p.click('.ug-shop .buy'); await T(300);
    await p.click('.ug-shop .card[data-id="bogen"]'); await T(400); await p.click('.ug-shop .buy'); await T(300);
    const r1 = await p.evaluate(() => window.__ugame.state().res);
    check(await p.evaluate(() => window.__ugame.state().upg.length === 2 && window.__uvt.map.markers.get('raumstation').locked), '2 Aufwertungen allein schalten die Raumstation NICHT mehr frei (3 Felle + 1 Handel + 5 Holz nötig)');
    check(await p.evaluate(() => { const g = window.__ugame; return g.progress().trade === 1 && g.progress().holz === 0 && g.progress().fell === 0 && g.state().res.holz === 75; }), 'Raumschiff-Fortschritt: Handel 1/1 (Aufwertung zählt), Holz 0/5 obwohl 75 Holz im Bestand, Felle 0/3');
    check(r1.gold === 70 && r1.holz === 75, `Kosten nur in Spielwährung abgezogen (Gold ${r1.gold}, Holz ${r1.holz})`);
    await p.click('.ug-close'); await T(500);
    // Holz
    const tree = await p.evaluate(() => { const t = window.__uvt.terrain.trees.list.find((t) => t.forest && t.alive); return { x: t.x, z: t.z }; });
    await tp(p, tree.x + 1.5, tree.z, undefined); await T(400);
    const w0 = await p.evaluate(() => window.__ugame.state().res.holz);
    await p.keyboard.press('KeyE'); await T(200);
    check((await p.evaluate(() => window.__ugame.state().res.holz)) > w0, 'Holz sammeln am Baum (E)');
    check(await p.evaluate(() => /Holz sammeln 1\/5|Holz sammeln 2\/5/.test(document.querySelector('.ug-res [data-q="holz"]').textContent)), 'HUD: Fortschritt „Holz sammeln n/5“ zählt gesammeltes Holz');
    // Raumschiff-Freischaltung: 3 Felle (gesamt) + 1 Handel + 5 Holz gesammelt
    const U = await p.evaluate(() => { const g = window.__ugame, s = g.state(), m = window.__uvt.map; const out = [];
      const test = (f, t, h) => { s.unlocked.station = false; s.total.fell = f; s.trades = t; s.total.holz = h; g.checkUnlock(); return s.unlocked.station; };
      out.push(test(2, 1, 5), test(3, 0, 5), test(3, 1, 4), test(3, 1, 5)); return out; });
    check(U[0] === false && U[1] === false && U[2] === false && U[3] === true, 'Raumschiff-Start: nur mit 3 Felle + 1 Handel + 5 Holz (' + U.join(',') + ')');
    check(await p.evaluate(() => /Felle jagen 3\/3/.test(document.querySelector('.ug-res [data-q="fell"]').textContent) && /Beim Händler handeln 1\/1/.test(document.querySelector('.ug-res [data-q="handel"]').textContent)), 'HUD: Fortschrittsanzeige Felle 3/3, Handel 1/1');
    await p.evaluate(() => { window.__launchCalls = 0; window.__uvt.playLaunchCutscene = (done) => { window.__launchCalls++; done(); }; });
    const stp = await p.evaluate(() => window.__uvt.terrain.zones.station); await tp(p, stp.x + 6, stp.z, 0); await T(500);
    await p.keyboard.press('KeyE'); await T(600);
    check(await p.evaluate(() => window.__launchCalls === 1 && window.__ugame.state().unlocked.future), 'playLaunchCutscene-Hook wird beim Start aufgerufen, danach Zukunft 1 frei');
    // Tiere: mehrere Arten
    await p.waitForFunction(() => window.__uvt.animals && window.__uvt.animals.ready, null, { timeout: 60000 }).catch(() => {});
    const kinds = await p.evaluate(() => { const c = {}; for (const a of window.__uvt.animals.list) c[a.kind] = (c[a.kind] || 0) + 1; return c; });
    check(kinds.reh >= 3 && kinds.hase >= 3 && kinds.kraehe >= 3, 'Tiere: Rehe, Hasen und Krähen unterwegs ' + JSON.stringify(kinds));
    check(await p.evaluate(() => window.__uvt.animals.list.every((a) => !!a.mixer && a.root.getObjectByProperty('isSkinnedMesh', true))), 'Tiere: animierte Modelle (keine Kisten)');
    // Bogen-Modus
    const H = await p.evaluate(() => window.__uvt.terrain.zones.hunting);
    await tp(p, H.x, H.z, 0); await p.evaluate(() => { window.__uvt.cam.pitch = 0.12; }); await T(500);
    await p.click('.uvt-bow'); await T(400);
    check(await p.evaluate(() => { const b = document.querySelector('.uvt-bow'); return window.__uvt.bowMode && b.classList.contains('active') && document.body.classList.contains('uvt-bow-on') && getComputedStyle(b).animationName === 'uvtGlow'; }), 'Bogen-Knopf: Bogen gewählt, Knopf leuchtet');
    check(await p.evaluate(() => { let n = 0; window.__uvt.player.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && o.material.emissive.getHex() !== 0 && o.material.emissiveIntensity > 0.2) n++; }); return n > 0; }), 'Bogen an der Figur leuchtet');
    const tgt = await placeAnimal(p, 'reh', 16); await T(300);
    await p.mouse.click(tgt.x, tgt.y); await T(2500);
    check(!(await animalAlive(p, tgt.id)), 'Bogen-Modus: Klick auf ein Reh = Treffer');
    await p.screenshot({ path: SHOTS + 'desktop-bogen.png' });
    const f0 = await p.evaluate(() => window.__ugame.state().res.fell);
    await p.evaluate((id) => { const k = window.__uvt, a = k.animals.list.find((x) => x.id === id); k.controller.teleport(a.g.position.x + 1.2, a.g.position.z); }, tgt.id); await T(500);
    await p.keyboard.press('KeyE'); await T(300);
    check((await p.evaluate(() => window.__ugame.state().res.fell)) === f0 + 2, 'Beute nehmen: +2 Felle');
    await p.evaluate(() => { window.__nBow = 0; window.__uvt.events.on('bow', () => { window.__nBow++; }); window.__uvt.bow.cooldown = 0; });
    await p.keyboard.press('KeyF'); await T(150);
    check(await p.evaluate(() => window.__nBow === 1), 'F schießt einen Pfeil');
    // Wald
    const F = await p.evaluate(() => window.__uvt.terrain.zones.forest);
    await p.click('.uvt-bow'); await tp(p, F.x, F.z + F.r * 0.6, 0); await p.evaluate(() => { window.__uvt.cam.pitch = 0.08; }); await T(3500);
    const veg = await p.evaluate(() => window.__uvt.vegetation.counts());
    check(veg.nearTrees > 5 && veg.grass > 20, 'Wald: Detail-Bäume und Gras um die Figur ' + JSON.stringify(veg));
    await p.screenshot({ path: SHOTS + 'desktop-wald.png' });
    await p.evaluate(() => { window.__uvt.animals.frozen = false; });
    // Leistung
    await tp(p, 0, 40, 0); await T(1500);
    perfStats.desktop = await p.evaluate(() => window.__uvt.stats());
    check(errs.length === 0, 'Desktop: keine Konsolenfehler ' + (errs.length ? JSON.stringify(errs.slice(0, 5)) : ''));
    await ctx.close();
  }

  // ======================= iPhone 13 =======================
  {
    const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType;
    const { ctx, page: p, errs, load } = await open(dev, 'test=1');
    perfStats.phoneLoadMs = load;
    await T(2500);
    const vw = await p.evaluate(() => innerWidth), vh = await p.evaluate(() => innerHeight);
    check(await noHScroll(p), `iPhone: kein horizontales Scrollen (${vw}x${vh})`);
    check(await p.evaluate(() => window.__uvt.controlMode === 'tap' && document.querySelector('.uvt-joy').hidden), 'iPhone: Standard = Tippen & Halten, Joystick aus');
    await p.screenshot({ path: SHOTS + 'iphone-start.png' });
    const pr = await p.evaluate(() => window.__ugame.state().res);
    check(pr.holz === 100 && pr.gold === 100, 'iPhone: Start mit 100 Holz und 100 Gold');
    const ov0 = await overlaps(p, UI_SEL);
    check(ov0.length === 0, 'iPhone: keine Überlappung der Bedienelemente ' + JSON.stringify(ov0));
    await p.tap('.uvt-help'); await T(300);
    const hwp = await p.evaluate(() => { const c = document.querySelector('.ug-how .card'), r = c.getBoundingClientRect(); return { open: !document.querySelector('.ug-how').hidden, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, ctl: /tap to walk/.test(c.textContent), sw: document.documentElement.scrollWidth <= innerWidth }; });
    check(hwp.open && hwp.inView && hwp.ctl && hwp.sw, 'How to play (iPhone 13): Panel im Bild, Touch-Steuerzeile, kein Scrollen');
    await p.screenshot({ path: SHOTS + 'iphone-howto.png' });
    await p.tap('.ug-how .ok'); await T(200);
    const hb = await p.evaluate(() => { const h = document.querySelector('.uvt-help').getBoundingClientRect(), m = document.querySelector('.uvt-mapbtn').getBoundingClientRect(); return { sepX: h.right <= m.left + 1, sameRow: Math.abs((h.top + h.height / 2) - (m.top + m.height / 2)) < 6 }; });
    check(hb.sepX && hb.sameRow, 'iPhone: „?“-Knopf steht neben dem Karten-Knopf ohne Überlappung');
    // Figur nicht von Bedienelementen verdeckt
    const cover = await p.evaluate(() => {
      const k = window.__uvt, THREE = k.THREE, b = new THREE.Box3().setFromObject(k.player); const pts = [];
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const v = new THREE.Vector3(x, y, z).project(k.camera); pts.push([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]); }
      const r = { l: Math.min(...pts.map((q) => q[0])), r: Math.max(...pts.map((q) => q[0])), t: Math.min(...pts.map((q) => q[1])), b: Math.max(...pts.map((q) => q[1])) };
      const hits = [];
      for (const el of document.querySelectorAll('.uvt-root > *, .ug-res, #banner, #fbBtn')) { if (el.hidden || getComputedStyle(el).display === 'none') continue; const e = el.getBoundingClientRect(); if (!e.width) continue;
        if (e.left < r.r && e.right > r.l && e.top < r.b && e.bottom > r.t) hits.push(el.className || el.id); }
      return { r, hits };
    });
    check(cover.hits.length === 0, 'iPhone: keine Bedienung über der Figur ' + JSON.stringify(cover.hits));
    // Tippen = hinlaufen
    await tp(p, 0, 40, 0); await T(600);
    let a = await pos(p);
    await p.touchscreen.tap(vw / 2 + 20, vh * 0.42); await T(200);
    const tapGoal = await p.evaluate(() => !!window.__uvt.controller.goal);
    await T(2500); let b = await pos(p);
    check(tapGoal && dist(a, b) > 2, `iPhone: Tippen auf den Boden = hinlaufen (${dist(a, b).toFixed(1)} m)`);
    await p.screenshot({ path: SHOTS + 'iphone-tippen.png' });
    // Halten = laufen solange gedrückt, Finger folgen
    const cdp = await ctx.newCDPSession(p);
    await tp(p, 0, 40, 0); await T(600); a = await pos(p);
    const tch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await tch('touchStart', vw / 2, vh * 0.35); await T(500);
    check(await p.evaluate(() => !!window.__uvt.input.holding), 'iPhone: Halten startet Laufen');
    for (let i = 0; i < 10; i++) { await tch('touchMove', vw / 2 + i * 6, vh * 0.35); await T(150); }
    const mid = await pos(p);
    await tch('touchEnd'); await T(600); b = await pos(p); await T(600); const c2 = await pos(p);
    check(dist(a, mid) > 2, `iPhone: Figur läuft beim Halten (${dist(a, mid).toFixed(1)} m)`);
    check(dist(b, c2) < 0.3, `iPhone: Loslassen = Stopp (${dist(b, c2).toFixed(2)} m danach)`);
    // Zwei Finger = Kamera drehen
    const y0 = await p.evaluate(() => window.__uvt.cam.yaw);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 300, id: 1 }, { x: 260, y: 300, id: 2 }] });
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120 + i * 15, y: 300, id: 1 }, { x: 260 + i * 15, y: 300, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T(200);
    check(Math.abs((await p.evaluate(() => window.__uvt.cam.yaw)) - y0) > 0.15, 'iPhone: zwei Finger ziehen dreht die Kamera');
    // Tippen auf den Händler = hinlaufen + interagieren
    await p.evaluate(() => { const k = window.__uvt, t = window.__ugame.trader.group.position; k.controller.teleport(t.x, t.z + 9); k.cam.yaw = 0; k.cam.pitch = 0.25; k.cam.first = true; });
    await T(500);
    const scr = await p.evaluate(() => { const k = window.__uvt, v = window.__ugame.trader.group.position.clone(); v.y += 1; v.project(k.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; });
    await p.touchscreen.tap(scr.x, scr.y);
    await p.waitForFunction(() => !document.querySelector('.ug-shop').hidden, null, { timeout: 8000 }).catch(() => {});
    check(await p.evaluate(() => !document.querySelector('.ug-shop').hidden), 'iPhone: Tippen auf Händler = hinlaufen + Händler öffnet sich');
    check(await p.evaluate(() => getComputedStyle(document.getElementById('fbBtn')).display === 'none'), 'iPhone: Feedback-Knopf im Händler ausgeblendet');
    await T(2000); await p.screenshot({ path: SHOTS + 'iphone-haendler.png' });
    await p.tap('.ug-close'); await T(500);
    // Bogen-Modus: Tier antippen = Treffer
    const HZ = await p.evaluate(() => window.__uvt.terrain.zones.hunting);
    await tp(p, HZ.x, HZ.z, 0); await p.evaluate(() => { window.__uvt.cam.pitch = 0.15; }); await T(500);
    await p.tap('.uvt-bow'); await T(300);
    check(await p.evaluate(() => window.__uvt.bowMode && document.querySelector('.uvt-bow').classList.contains('active')), 'iPhone: Bogen-Knopf wählt den Bogen (leuchtet)');
    const ovT = await overlaps(p, UI_SEL);
    check(ovT.length === 0, 'iPhone: Hinweis-Meldung überdeckt keine Bedienung ' + JSON.stringify(ovT));
    for (const [kind, d] of [['hase', 12], ['kraehe', 14]]) {
      const t2 = await placeAnimal(p, kind, d); await T(300);
      if (kind === 'hase') await p.screenshot({ path: SHOTS + 'iphone-bogen.png' });
      await p.touchscreen.tap(t2.x, t2.y); await T(2500);
      check(!(await animalAlive(p, t2.id)), `iPhone: Antippen ${kind === 'hase' ? 'Hase' : 'Krähe'} = Treffer`);
    }
    await p.tap('.uvt-bow'); await p.evaluate(() => { window.__uvt.animals.frozen = false; }); await T(200);
    // Interagieren-Knopf am Baum
    const tree = await p.evaluate(() => { const t = window.__uvt.terrain.trees.list.find((t) => t.forest && t.alive); return { x: t.x, z: t.z }; });
    await tp(p, tree.x + 1.5, tree.z); await T(500);
    check(await p.evaluate(() => document.querySelector('.uvt-int').classList.contains('ready')), 'iPhone: Interagieren-Knopf zeigt „Holz sammeln“');
    const w0 = await p.evaluate(() => window.__ugame.state().res.holz);
    await p.tap('.uvt-int'); await T(200);
    check((await p.evaluate(() => window.__ugame.state().res.holz)) > w0, 'iPhone: Knopf Interagieren sammelt Holz');
    // Karte per Knopf, Markierung tippen
    await p.tap('.uvt-mapbtn'); await T(300);
    check(await p.evaluate(() => window.__uvt.map.isOpen), 'iPhone: Karten-Knopf öffnet die Karte');
    await p.tap('.uvt-mk[data-mid="jagd"]'); await T(200);
    check(await p.evaluate(() => window.__uvt.map.waypoint && window.__uvt.map.waypoint.id === 'jagd'), 'iPhone: Tippen auf Jagd-Symbol setzt Wegpunkt');
    check(await noHScroll(p), 'iPhone: Karte ohne horizontales Scrollen');
    check(await p.evaluate(() => document.body.classList.contains('uvt-map-open') && getComputedStyle(document.getElementById('fbBtn')).display === 'none'), 'iPhone: Feedback-Knopf bei offener Karte ausgeblendet');
    await p.screenshot({ path: SHOTS + 'iphone-karte.png' });
    // Joystick-Modus
    await p.tap('[data-mode="joystick"]'); await T(100); await p.tap('.uvt-close'); await T(300);
    check(await p.evaluate(() => !document.body.classList.contains('uvt-map-open') && getComputedStyle(document.getElementById('fbBtn')).display !== 'none'), 'iPhone: Feedback-Knopf nach Schließen der Karte wieder da');
    const ov1 = await overlaps(p, UI_SEL);
    check(ov1.length === 0, 'iPhone (Joystick): keine Überlappung ' + JSON.stringify(ov1));
    check(await p.evaluate(() => window.__uvt.controlMode === 'joystick' && !document.querySelector('.uvt-joy').hidden), 'iPhone: Joystick-Modus einschaltbar');
    await tp(p, 0, 40, 0); await T(400); a = await pos(p);
    const jr = await p.evaluate(() => { const r = document.querySelector('.uvt-joy').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await tch('touchStart', jr.x, jr.y); for (let i = 1; i <= 5; i++) { await tch('touchMove', jr.x, jr.y - i * 9); await T(30); }
    await T(1200); await tch('touchEnd'); b = await pos(p);
    check(dist(a, b) > 2, `iPhone: Joystick bewegt die Figur (${dist(a, b).toFixed(1)} m)`);
    await p.screenshot({ path: SHOTS + 'iphone-joystick.png' });
    perfStats.phone = await p.evaluate(() => window.__uvt.stats());
    check(errs.length === 0, 'iPhone: keine Konsolenfehler ' + (errs.length ? JSON.stringify(errs.slice(0, 5)) : ''));
    await ctx.close();
  }

  // ======================= Gottheiten (V2.2) =======================
  const dstate = (p) => p.evaluate(() => { const D = window.__udeities; return { loaded: D.list.filter((d) => d.state === 'da').map((d) => d.id), busy: D.list.filter((d) => d.state === 'laedt').length, n: D.list.length, fps: window.__uvt.stats().fps }; });
  const waitLoaded = (p, id, ms = 90000) => p.waitForFunction((id) => window.__udeities.list.find((d) => d.id === id).state === 'da', id, { timeout: ms }).then(() => true).catch(() => false);
  const faceDot = (p, id, c) => p.evaluate(([id, c]) => { const d = window.__udeities.list.find((x) => x.id === id), V = new window.__uvt.THREE.Vector3(0, 0, 1).applyQuaternion(d.g.quaternion), dx = c.x - d.x, dz = c.z - d.z, L = Math.hypot(dx, dz); return (V.x * dx + V.z * dz) / L; }, [id, c]);
  {
    const { ctx, page: p, errs } = await open({ viewport: { width: 1280, height: 800 } }, 'test=1&lite=0');
    const info = await p.evaluate(() => { const D = window.__udeities, k = window.__uvt, g = window.__ugame, tr = g.trader.group.position;
      return { n: D.list.length, defs: D.defs.length, sites: [...new Set(D.list.map((d) => d.site))], keep: g.keepOut.map((q) => Math.min(...D.list.map((d) => Math.hypot(d.x - q.x, d.z - q.z) - q.r))).filter((m) => m < 0).length,
        trader: Math.min(...D.list.map((d) => Math.hypot(d.x - tr.x, d.z - tr.z))), markers: [...k.map.markers.values()].filter((m) => m.type === 'gottheit').length,
        inTrees: D.list.filter((d) => k.terrain.trees.list.some((t) => t.alive && Math.hypot(t.x - d.x, t.z - d.z) < 1.5)).length, names: D.list.map((d) => d.def.name).sort().join(','),
        zones: D.list.every((d) => !k.terrain.inZone(d.x, d.z, 'future1', 1.2) && Math.abs(d.x) < 240 && Math.abs(d.z) < 240) }; });
    check(info.n === 13 && info.defs === 13, 'Gottheiten: 13 Figuren als NPCs angelegt');
    check(info.sites.length === 5, 'Gottheiten: verteilt auf 5 Orte ' + info.sites.join(', '));
    check(info.keep === 0 && info.trader > 8, `Gottheiten: blockieren weder Händler (${info.trader.toFixed(1)} m) noch Start, Tafel, Feuer, Aussichtspunkt, Raumstation`);
    check(info.inTrees === 0 && info.zones, 'Gottheiten: stehen nicht in Bäumen, nicht im verborgenen Gebiet');
    check(info.markers === 5, 'Karte: Kategorie „Gottheiten“ mit 5 Markern');
    check(!/Solutions|Holding|CEO|CFO/.test(await p.evaluate(() => JSON.stringify(window.__udeities.list.map((d) => d.def)))), 'Gottheiten: Texte ohne Firmen- oder Markennamen');
    // Spielfigur nicht spielbar: die Figurwahl bietet sie nicht an
    check(await p.evaluate(() => ![...document.querySelectorAll('[data-fig]')].some((e) => /vairocana|akshobhya|amitabha|tara|manjushri|jambhala|vasudhara|vajrapani|avalokiteshvara|mahakala|prajna|ratna|amogha/i.test(e.dataset.fig))), 'Gottheiten: nicht spielbar (nicht in der Figurwahl)');
    // Laden nach Entfernung: am Start nur Dorf-Figuren
    await T(3000);
    let st = await dstate(p);
    check(st.loaded.every((id) => ['ratnasambhava', 'amoghasiddhi', 'jambhala', 'vasudhara'].includes(id)) && st.loaded.length + st.busy <= 6, `Laden nach Nähe: am Start nur Dorf-Figuren (${st.loaded.length} geladen)`);
    await tp(p, 0, 20, 0); await p.evaluate(() => { window.__uvt.cam.pitch = 0.15; });
    check(await waitLoaded(p, 'jambhala') && await waitLoaded(p, 'amoghasiddhi'), 'Dorf-Figuren erscheinen in der Nähe');
    check((await faceDot(p, 'jambhala', { x: 0, z: 18 })) > 0.99 && (await faceDot(p, 'amoghasiddhi', { x: 0, z: 18 })) > 0.99, 'Blickrichtung: Figuren blicken zur Mitte des Platzes');
    // Info per E
    const jam = await p.evaluate(() => { const d = window.__udeities.list.find((x) => x.id === 'jambhala'); return { x: d.x, z: d.z }; });
    await tp(p, jam.x + 2, jam.z + 0.5, 0); await T(600);
    check(await p.evaluate(() => /Jambhala/.test(document.querySelector('.uvt-prompt').textContent) && !document.querySelector('.uvt-prompt').hidden), 'Hinweis „E · Jambhala · Wohlstand“ in der Nähe');
    await p.keyboard.press('KeyE'); await T(400);
    check(await p.evaluate(() => /Jambhala/.test(document.querySelector('.uvt-toast').textContent)), 'E zeigt Name und kurze Info');
    await p.evaluate(() => { const k = window.__uvt; k.cam.yaw = 3.4; k.cam.pitch = 0.1; k.cam.first = true; }); await T(1500);
    await p.screenshot({ path: SHOTS + 'desktop-gottheiten-dorf.png' });
    // Entladen und Laden an anderer Stelle: Raumstation
    const ST = await p.evaluate(() => window.__uvt.terrain.zones.station);
    await tp(p, ST.x + 24, ST.z - 4, 4.7); await T(500);
    check(await waitLoaded(p, 'akshobhya', 120000), 'Raumstation: Gottheiten laden beim Näherkommen');
    st = await dstate(p);
    check(!st.loaded.includes('jambhala') && st.loaded.length <= 6, `Dorf-Figuren sind wieder entladen (${st.loaded.length} geladen)`);
    check((await faceDot(p, 'akshobhya', ST)) > 0.99, 'Blickrichtung: Raumstation-Figuren blicken zur Anlage');
    await p.evaluate(() => { const k = window.__uvt, d = window.__udeities.list.find((x) => x.id === 'manjushri'); k.cam.yaw = Math.atan2(-(d.x - k.player.position.x), -(d.z - k.player.position.z)); k.cam.pitch = 0.12; }); await T(2500);
    await p.screenshot({ path: SHOTS + 'desktop-gottheiten-station.png' });
    await p.keyboard.press('KeyM'); await T(400);
    check(await p.evaluate(() => [...document.querySelectorAll('.uvt-mk')].some((e) => e.dataset.type === 'gottheit')), 'Karte zeigt Gottheiten-Marker');
    await p.screenshot({ path: SHOTS + 'desktop-karte-gottheiten.png' });
    check(errs.length === 0, 'Gottheiten Desktop: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  {
    const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType;
    const { ctx, page: p, errs } = await open(dev, 'test=1');
    await T(4000);
    let st = await dstate(p), max = st.loaded.length + st.busy;
    check(await p.evaluate(() => window.__uvt.Q.lite || matchMedia('(pointer: coarse)').matches), 'iPhone: Leichtmodus bzw. Handy erkannt');
    check(max <= 3, `iPhone: höchstens 3 Gottheiten gleichzeitig geladen (${max} von ${st.n})`);
    await p.screenshot({ path: SHOTS + 'iphone-gottheiten-start.png' });
    const ov = await overlaps(p, UI_SEL);
    check(ov.length === 0, 'iPhone: keine Überlappung mit Gottheiten-Ansicht ' + JSON.stringify(ov));
    // Laufen durchs Dorf: nie mehr als 3
    await tp(p, 0, 14, 0); await p.evaluate(() => { window.__uvt.cam.pitch = 0.15; });
    check(await p.waitForFunction(() => window.__udeities.list.some((d) => d.site === 'dorf' && d.state === 'da'), null, { timeout: 120000 }).then(() => true).catch(() => false), 'iPhone: eine Dorf-Figur erscheint in der Nähe');
    for (let i = 0; i < 6; i++) { await T(1500); st = await dstate(p); max = Math.max(max, st.loaded.length + st.busy); }
    check(max <= 3, `iPhone: Obergrenze bleibt bei 3 (Maximum ${max})`);
    await p.evaluate(() => { const k = window.__uvt; k.cam.yaw = 3.14; }); 
    const am = await p.evaluate(() => { const d = window.__udeities.list.find((x) => x.id === 'amoghasiddhi'); return { x: d.x, z: d.z }; });
    await tp(p, am.x - 5, am.z + 7, 0); await p.evaluate((a) => { const k = window.__uvt; k.cam.yaw = Math.atan2(-(a.x - k.player.position.x), -(a.z - k.player.position.z)); k.cam.pitch = 0.12; }, am); await T(2500);
    await p.screenshot({ path: SHOTS + 'iphone-gottheiten.png' });
    // weit weg: alles entladen
    await tp(p, 150, -150, 0); await T(2500); await p.evaluate(() => { window.__uvt.cam.pitch = 0.15; });
    st = await dstate(p);
    check(st.loaded.length === 0, `iPhone: fern von allen Gottheiten ist nichts geladen (${st.loaded.length})`);
    // Ostwiese: lädt nach Nähe
    await tp(p, 52, 30, 1.2); await T(500);
    check(await waitLoaded(p, 'amitabha', 120000), 'iPhone: Ostwiese – Figur lädt erst in der Nähe');
    st = await dstate(p); check(st.loaded.length <= 3, 'iPhone: weiterhin höchstens 3 geladen');
    perfStats.phoneDeities = await p.evaluate(() => window.__uvt.stats());
    check(perfStats.phoneDeities.triangles < 330000 && perfStats.phoneDeities.drawCalls < 150, `iPhone: Dreiecke/Aufrufe im Rahmen (${perfStats.phoneDeities.triangles} / ${perfStats.phoneDeities.drawCalls})`);
    check(errs.length === 0, 'Gottheiten iPhone: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  // Leichtmodus-Zahlen
  {
    const { ctx, page: p } = await open({ viewport: { width: 1280, height: 800 } }, 'test=1&lite=1');
    await T(2000); perfStats.lite = await p.evaluate(() => window.__uvt.stats()); await ctx.close();
  }
  console.log('PERF ' + JSON.stringify(perfStats));
  console.log(`\n${nOk} OK, ${fails.length} FEHL`);
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
