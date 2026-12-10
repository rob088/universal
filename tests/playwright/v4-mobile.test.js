// Browser-Tests V4 am Handy (Emulation): iPhone 13 und Pixel 7, hoch und quer. Figurwahl per Tippen, Joystick per Touch, Kamera ziehen,
// Knöpfe (mind. 44 px), HUD im Bild, Leichtmodus automatisch, keine Konsolenfehler, Bilder. Nur lokal.
// Aufruf: URL=http://127.0.0.1:PORT/ SHOTS=<Ordner>/ node v4-mobile.test.js   (braucht playwright-core + Chrome)
const { chromium, devices } = require('playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:8811/';
const SHOTS = process.env.SHOTS || '../shots/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (q) => URL0 + (URL0.includes('?') ? '&' : '?') + q;
const PROFILES = [['iphone13-hoch', 'iPhone 13'], ['iphone13-quer', 'iPhone 13 landscape'], ['pixel7-hoch', 'Pixel 7'], ['pixel7-quer', 'Pixel 7 landscape']];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const UI_SEL = '.uvt-toast, .uvt-mini, .uvt-wp, .uvt-acts, .uvt-prompt, .uvt-keys, .uvt-joy, .ug-res, #banner';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const budget = {};
  for (const [name, dev] of PROFILES) {
    if (ONLY && !ONLY.includes(name)) continue;
    const { defaultBrowserType, ...opts } = devices[dev];
    const ctx = await browser.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    const cdp = await ctx.newCDPSession(p);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await p.goto(url('test=1'));
    await p.waitForFunction(() => window.__uv4 && window.__uvt && window.__uvt.stats().frames > 5, null, { timeout: 180000 });
    await T(800);
    const N = name + ': ';
    check(await p.evaluate(() => window.__uvt.stats().lite === true), N + 'Leichtmodus automatisch aktiv (grober Zeiger)');
    check(await p.evaluate(() => document.querySelector('meta[name=viewport]').content.includes('width=device-width') && document.querySelector('meta[name=viewport]').content.includes('viewport-fit=cover')), N + 'Viewport-Angabe passt');
    check(await p.evaluate(() => !document.getElementById('select').hidden && !window.__uvt.input.enabled), N + 'Figurwahl sichtbar, Steuerung gesperrt');
    check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth), N + 'Figurwahl: kein seitliches Scrollen');
    const sel = await p.evaluate(() => {
      const box = document.querySelector('#select .sel-box'); const bb = box.getBoundingClientRect();
      const cards = [...document.querySelectorAll('#select [data-fig]')].map((b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, r: r.right }; });
      return { inside: bb.left >= 0 && bb.right <= innerWidth && bb.top >= 0 && bb.bottom <= innerHeight + 1, scroll: box.scrollHeight > box.clientHeight + 1, cards, vw: innerWidth };
    });
    check(sel.inside, N + 'Figurwahl-Fenster liegt im Bild' + (sel.scroll ? ' (scrollbar)' : ''));
    check(sel.cards.length === 6 && sel.cards.every((c) => c.h >= 44 && c.w >= 44 && c.l >= 0 && c.r <= sel.vw + 1), N + 'sechs Karten, je mind. 44 px, im Bild');
    await p.screenshot({ path: SHOTS + 'mobile-' + name + '-figurwahl.png' });
    await p.evaluate(() => document.querySelector('#select [data-fig="christine"]').scrollIntoView({ block: 'nearest' }));
    await p.tap('#select [data-fig="christine"]'); await T(600);
    check(await p.evaluate(() => !document.querySelector('#select .sel-vorschau').hidden), N + 'Tippen zeigt die 3D-Vorschau');
    await p.evaluate(() => document.querySelector('#select .sel-start').scrollIntoView({ block: 'nearest' })); await p.tap('#select .sel-start'); await T(600);
    check(await p.evaluate(() => document.getElementById('select').hidden && window.__uvt.input.enabled), N + '„Mit dieser Figur starten“ wählt Christine Fee, Steuerung frei');
    await p.waitForFunction(() => window.__uv4.hero.model && window.__uv4.hero.model.userData.figure === 'christine', null, { timeout: 120000 });
    check(await p.evaluate(() => localStorage.getItem('universal-character-1') === 'christine'), N + 'Wahl gespeichert');
    // HUD
    const hud = await p.evaluate((sel) => {
      const vis = (el) => !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
      const inView = [...document.querySelectorAll('.uvt-joy, .uvt-mini, .uvt-acts, #banner')].filter(vis).every((el) => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; });
      const btns = [...document.querySelectorAll('.uvt-acts button')].filter(vis).map((b) => { const r = b.getBoundingClientRect(); return [b.className.replace(/uvt-glass\s*/, '').trim() || b.textContent, Math.round(r.width), Math.round(r.height)]; });
      const els = [...document.querySelectorAll(sel)].filter(vis); const over = [];
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { if (els[i].contains(els[j]) || els[j].contains(els[i])) continue; const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
        if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) over.push((els[i].className || els[i].id) + ' × ' + (els[j].className || els[j].id)); }
      return { inView, btns, over, joyShown: vis(document.querySelector('.uvt-joy')), hscroll: document.documentElement.scrollWidth > innerWidth };
    }, UI_SEL);
    check(hud.joyShown, N + 'Joystick links sichtbar');
    check(hud.inView && !hud.hscroll, N + 'HUD liegt im Bild, kein seitliches Scrollen');
    check(hud.btns.length >= 4 && hud.btns.every((b) => b[1] >= 44 && b[2] >= 44), N + 'Aktionsknöpfe mind. 44 × 44 px ' + JSON.stringify(hud.btns));
    check(hud.over.length === 0, N + 'HUD ohne Überlappung ' + JSON.stringify(hud.over));
    await p.screenshot({ path: SHOTS + 'mobile-' + name + '-im-spiel.png' });
    // Joystick (Touch): nach vorn ziehen, Figur bewegt sich
    const j = await p.evaluate(() => { const r = document.querySelector('.uvt-joy').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
    const p0 = await p.evaluate(() => ({ x: window.__uvt.player.position.x, z: window.__uvt.player.position.z }));
    await touch('touchStart', j.x, j.y); await T(80);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', j.x, j.y - (j.r * 0.8 * i) / 6); await T(60); }
    await T(1800);
    const mid = await p.evaluate(() => ({ x: window.__uvt.player.position.x, z: window.__uvt.player.position.z, speed: window.__uvt.controller.speed }));
    await touch('touchEnd'); await T(700);
    const moved = Math.hypot(mid.x - p0.x, mid.z - p0.z);
    check(moved > 1.5, N + `Joystick bewegt die Figur (${moved.toFixed(1)} Einheiten)`);
    const p1 = await p.evaluate(() => ({ x: window.__uvt.player.position.x, z: window.__uvt.player.position.z })); await T(500);
    const p2 = await p.evaluate(() => ({ x: window.__uvt.player.position.x, z: window.__uvt.player.position.z }));
    check(Math.hypot(p2.x - p1.x, p2.z - p1.z) < 0.3, N + 'Loslassen: Figur bleibt stehen');
    // Kamera ziehen (rechte Bildhälfte)
    const y0 = await p.evaluate(() => window.__uvt.cam.yaw); const W = await p.evaluate(() => innerWidth), H = await p.evaluate(() => innerHeight);
    const sx = W * 0.62, sy = H * 0.35; await touch('touchStart', sx, sy); await T(60);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', sx + i * 14, sy); await T(40); } await touch('touchEnd'); await T(300);
    const y1 = await p.evaluate(() => window.__uvt.cam.yaw);
    check(Math.abs(y1 - y0) > 0.05, N + `Ziehen rechts dreht die Kamera (${(y1 - y0).toFixed(2)} rad)`);
    // Knopf „Figur“ per Tippen öffnet das Menü, „Schließen“ schließt
    await p.tap('.uvt-acts [data-v4="figur"]'); await T(500);
    check(await p.evaluate(() => !document.getElementById('select').hidden && !document.querySelector('#select [data-menu]').hidden), N + 'Knopf „Figur“ öffnet die Figurwahl als Menü');
    const cl = await p.evaluate(() => { const r = document.querySelector('#select .sel-close').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    check(cl[1] >= 44, N + 'Schließen-Knopf mind. 44 px hoch ' + JSON.stringify(cl));
    await p.screenshot({ path: SHOTS + 'mobile-' + name + '-menue.png' });
    await p.evaluate(() => document.querySelector('#select .sel-close').scrollIntoView({ block: 'nearest' }));
    await p.tap('#select .sel-close'); await T(400);
    check(await p.evaluate(() => document.getElementById('select').hidden && window.__uvt.input.enabled), N + 'Schließen per Tippen, Steuerung wieder frei');
    check(errs.length === 0, N + 'keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  // Leichtmodus-Budget in der Antike (gleiche Bedingungen wie die Messung im Lead-Paket: ohne gewählte Figur, Stadt von (0,30))
  for (const [name, dev] of PROFILES.slice(0, ONLY ? 4 : 1)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const { defaultBrowserType, ...opts } = devices[dev];
    const ctx = await browser.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    await p.addInitScript(() => { try { localStorage.setItem('universal-welt', 'antike'); } catch (_) { /* */ } });
    await p.goto(url('test=1'));
    await p.waitForFunction(() => window.__uvt && window.__uantike && window.__uvt.stats().frames > 5, null, { timeout: 180000 });
    await p.evaluate(() => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(0, 30); k.cam.yaw = 0; k.cam.pitch = 0.15; k.cam.first = true; });
    await T(6000);
    const st = await p.evaluate(() => window.__uvt.stats()); budget[name] = st;
    // Hochformat = Lead-Budget (40 820 / 36). Querformat sieht mehr Stadt; Referenz c14fbd7 misst dort 40 980 / 42, V4 darf nicht darüber liegen.
    const land = /quer/.test(name), maxT = land ? 40980 : 40820, maxC = land ? 42 : 36;
    check(st.lite && st.triangles <= maxT && st.drawCalls <= maxC, `${name}: Antike Leichtmodus im Budget (${st.triangles} Dreiecke ≤ ${maxT}, ${st.drawCalls} Aufrufe ≤ ${maxC})`);
    await p.screenshot({ path: SHOTS + 'mobile-' + name + '-antike.png' });
    check(errs.length === 0, `${name}: Antike ohne Konsolenfehler ` + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  console.log('BUDGET ' + JSON.stringify(budget));
  console.log(`\n${nOk} OK, ${fails.length} FEHL`); if (fails.length) console.log(fails.join('\n'));
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
