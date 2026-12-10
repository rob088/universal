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
    await page.waitForFunction(() => window.__uvt && window.__ugame && window.__uvt.stats().frames > 5, null, { timeout: 90000 });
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
    check(await p.evaluate(() => window.__ugame.state().upg.length === 2 && !window.__uvt.map.markers.get('raumstation').locked), 'Zwei Aufwertungen (Gold + Holz) -> Raumstation freigeschaltet');
    check(r1.gold === 70 && r1.holz === 75, `Kosten nur in Spielwährung abgezogen (Gold ${r1.gold}, Holz ${r1.holz})`);
    await p.click('.ug-close'); await T(500);
    // Holz
    const tree = await p.evaluate(() => { const t = window.__uvt.terrain.trees.list.find((t) => t.forest && t.alive); return { x: t.x, z: t.z }; });
    await tp(p, tree.x + 1.5, tree.z, undefined); await T(400);
    const w0 = await p.evaluate(() => window.__ugame.state().res.holz);
    await p.keyboard.press('KeyE'); await T(200);
    check((await p.evaluate(() => window.__ugame.state().res.holz)) > w0, 'Holz sammeln am Baum (E)');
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
  // Leichtmodus-Zahlen
  {
    const { ctx, page: p } = await open({ viewport: { width: 1280, height: 800 } }, 'test=1&lite=1');
    await T(2000); perfStats.lite = await p.evaluate(() => window.__uvt.stats()); await ctx.close();
  }
  console.log('PERF ' + JSON.stringify(perfStats));
  console.log(`\n${nOk} OK, ${fails.length} FEHL`);
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
