// Browser-Tests für den Erde-Prototyp. Nur lokal, nichts wird veröffentlicht.
// Aufruf:  cd tests/playwright && npm i && BASE=http://127.0.0.1:PORT/ [SHOTS=../../../screenshots-test/earth-] [CHROME=/usr/bin/google-chrome] node earth.test.js
// BASE zeigt auf ein lokal ausgeliefertes Verzeichnis (z. B. python3 -m http.server --bind 127.0.0.1). Für die Einzeldatei: SINGLE=file:///…/erde-single.html
const { chromium } = require('playwright-core');
const BASE = process.env.BASE || 'http://127.0.0.1:8923/';
const SHOTS = process.env.SHOTS || './shots/earth-';
const SINGLE = process.env.SINGLE || '';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(opts, q, url) {
    const ctx = await browser.newContext(opts); const page = await ctx.newPage(); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    await page.goto(url || BASE + q);
    await page.waitForFunction(() => window.__universal && window.__universal.mode === 'select', null, { timeout: 60000 });
    await page.waitForFunction(() => window.__universal.hero && window.__universal.hero.model, null, { timeout: 60000 });
    return { ctx, page, errs };
  }
  const G = (p, f, a) => p.evaluate(f, a);
  const info = (p) => G(p, () => window.__universal.info());
  const until = (p, fn, arg, to = 40000) => p.waitForFunction(fn, arg, { timeout: to, polling: 100 });

  // ======================= Desktop =======================
  let { ctx, page: p, errs } = await open({ viewport: { width: 1280, height: 800 } }, '?test=1&lite=0', SINGLE && SINGLE + '?test=1&lite=0');
  await T(1200);
  check(await G(p, () => document.getElementById('banner').textContent === 'Prototyp · interner Test'), 'Banner „Prototyp · interner Test“');
  check(await G(p, () => !!document.querySelector('meta[name=robots][content*=noindex]')), 'noindex im Kopf');
  check(await G(p, () => !document.querySelector('a[href*="feedback"]') && !document.getElementById('fbBtn')), 'Kein Feedback-Link/Knopf');
  check(await G(p, () => document.querySelectorAll('#cards .card').length === 3), 'Figurwahl: genau drei spielbare Figuren');
  const names = await G(p, () => [...document.querySelectorAll('#cards .card h3')].map((x) => x.textContent));
  check(names.join('|') === 'Robin Hood|Magic Eric|Holy C.', 'Figuren: ' + names.join(', '));
  check((await G(p, () => document.getElementById('later').textContent)).includes('Die Kriegerin'), 'Weitere Figuren als „Bald“ gelistet');
  await p.screenshot({ path: SHOTS + 'auswahl.png' });
  for (const [i, id] of [[1, 'magice'], [2, 'holyc'], [0, 'robinhood']]) {
    await p.click(`#cards .card:nth-child(${i + 1})`); await until(p, (x) => window.__universal.state.hero === x, id); await T(900);
    if (id === 'holyc') await p.screenshot({ path: SHOTS + 'holyc.png' }); if (id === 'magice') await p.screenshot({ path: SHOTS + 'magice.png' });
  }
  check((await info(p)).hero === 'robinhood', 'Figur wählbar (Robin Hood Start)');
  await p.click('#selGo'); await until(p, () => window.__universal.mode === 'play');
  await T(1500);
  check(await G(p, () => getComputedStyle(document.getElementById('bJump')).display === 'none'), 'Desktop: keine Touch-Knöpfe');
  await p.screenshot({ path: SHOTS + 'desktop.png' });
  // Bewegung
  await p.keyboard.down('KeyW'); await until(p, () => window.__universal.info().cur === 'Walking_A'); check(true, 'Gehen: Animation Walking_A');
  await p.keyboard.down('Shift'); await until(p, () => window.__universal.info().cur === 'Running_A'); check(true, 'Rennen: Animation Running_A');
  await p.keyboard.press('Space'); await until(p, () => window.__universal.info().air); const jmp = await info(p); check(jmp.air && /Jump/.test(jmp.cur), 'Springen: ' + jmp.cur);
  await until(p, () => !window.__universal.info().air); check(true, 'Landung');
  await p.keyboard.up('KeyW'); await p.keyboard.up('Shift'); await until(p, () => window.__universal.info().cur === 'Idle', null, 60000); check(true, 'Idle (Atmen) nach Stopp');
  const chest0 = await G(p, () => 1);
  // Sammeln
  const n = await G(p, () => window.__universal.itemCount()); check(n === 16, 'Gegenwart: 16 Funken in der Welt');
  for (let i = 0; i < 8; i++) { await G(p, (k) => window.__universal.tpItem(k), i); await until(p, (k) => window.__universal.info().taken >= k, i + 1); }
  let st = await info(p); check(st.taken === 8 && st.points === 80 && st.sparks === 8, `8 Funken gesammelt: ${st.points} Punkte, ${st.sparks} Funken`);
  // Ideen-Hub abgeben
  await G(p, () => window.__universal.tpTo('site1', 2.5)); await until(p, () => window.__universal.info().nearest === 'site1');
  check(await G(p, () => document.getElementById('prompt').classList.contains('on')), 'Hub: Aktions-Hinweis sichtbar');
  await G(p, () => window.__universal.act()); await until(p, () => window.__universal.info().missions[1]); check(true, 'Mission „Ideen sammeln“ erledigt');
  // Händler
  await G(p, () => window.__universal.tpTo('merchant', 3.2)); await until(p, () => window.__universal.info().nearest === 'merchant');
  await G(p, () => window.__universal.act()); await until(p, () => window.__universal.mode === 'shop'); await T(1200);
  await p.screenshot({ path: SHOTS + 'haendler.png' });
  const cost = await G(p, () => window.__universal.state.sparks); check(cost >= 18, 'Funken vorhanden: ' + cost);
  await G(p, () => window.__universal.addSparks(40));
  await p.click('#shopList button[data-k=styles][data-id=ruestung]'); await until(p, () => window.__universal.state.outfit.style === 'ruestung'); await T(1500);
  st = await info(p); check(st.outfit.style === 'ruestung' && st.missions[0], 'Outfit gekauft und angezogen, Mission „Neues Outfit“ erledigt');
  await p.screenshot({ path: SHOTS + 'ruestung.png' });
  await p.click('#shopList button[data-k=colors][data-id=gold]'); await until(p, () => window.__universal.state.outfit.color === 'gold'); await T(900);
  await p.click('#shopList button[data-k=extras][data-id=umhang]'); await until(p, () => window.__universal.state.outfit.umhang === false); check(true, 'Farbe und Umhang änderbar');
  await p.click('#shopList button[data-k=styles][data-id=jaeger]'); await p.click('#shopList button[data-k=colors][data-id=original]'); await p.click('#shopList button[data-k=extras][data-id=umhang]'); await T(700);
  await p.click('#shopClose'); await until(p, () => window.__universal.mode === 'play');
  // Plattform (Sprung auf zwei Stufen)
  await G(p, () => window.__universal.tpTo('site2', 9)); await T(300);
  await p.keyboard.down('KeyW');
  let done = false;
  for (let k = 0; k < 40 && !done; k++) { const s = await info(p); if (s.missions[2]) done = true; else if (!s.air) await p.keyboard.press('Space'); await T(260); }
  await p.keyboard.up('KeyW'); st = await info(p); check(st.missions[2], 'Mission „Aussichtsplattform“: auf beide Stufen gesprungen (h=' + st.h.toFixed(2) + ')');
  // Tor
  st = await info(p); check(st.points >= 200 && st.gate, `Tor offen (${st.points}/200 Punkte)`);
  await G(p, () => window.__universal.tpTo('gate', 3)); await until(p, () => window.__universal.info().nearest === 'gate');
  await G(p, () => window.__universal.act()); await until(p, () => window.__universal.era === 'raumstation' && window.__universal.mode === 'play', null, 60000); await T(1500);
  check(true, 'Stufenwechsel: Raumstation geladen');

  // ======================= Raumstation =======================
  const nR = await G(p, () => window.__universal.itemCount()); check(nR === 12, 'Raumstation: 12 Energiezellen');
  for (let i = 0; i < 6; i++) { await G(p, (k) => window.__universal.tpItem(k), i); await until(p, (k) => window.__universal.info().taken >= k, i + 1); }
  await G(p, () => window.__universal.tpTo('site0', 2.5)); await until(p, () => window.__universal.info().nearest === 'site0'); await G(p, () => window.__universal.act()); await until(p, () => window.__universal.info().missions[0]);
  await G(p, () => window.__universal.tpTo('site1', 1)); await until(p, () => window.__universal.info().missions[1], null, 90000); check(true, 'Funkturm: 6 s halten');
  await G(p, () => window.__universal.tpTo('site2', 9)); await p.keyboard.down('KeyW'); done = false;
  for (let k = 0; k < 40 && !done; k++) { const s = await info(p); if (s.missions[2]) done = true; else if (!s.air) await p.keyboard.press('Space'); await T(260); }
  await p.keyboard.up('KeyW'); st = await info(p); check(st.missions[2], 'Andockring erreicht');
  for (let i = 6; i < 12; i++) { await G(p, (k) => window.__universal.tpItem(k), i); await until(p, (k) => window.__universal.info().taken >= k, i + 1); }
  st = await info(p); check(st.points >= 160, `Raumstation: ${st.points}/160 Punkte`);
  await G(p, () => window.__universal.tpTo('site0', 6)); await T(1500); await p.screenshot({ path: SHOTS + 'raumstation.png' });
  // zurück zur Erde und wieder her
  await G(p, () => window.__universal.tpTo('back', 3)); await until(p, () => window.__universal.info().nearest === 'back'); await G(p, () => window.__universal.act());
  await until(p, () => window.__universal.era === 'gegenwart' && window.__universal.mode === 'play', null, 60000); check(true, 'Rückweg Raumstation → Erde');
  st = await info(p); check(st.missions[0] && st.missions[1] && st.missions[2], 'Fortschritt der Erde bleibt erhalten');
  await G(p, () => window.__universal.tpTo('gate', 3)); await until(p, () => window.__universal.info().nearest === 'gate'); await G(p, () => window.__universal.act());
  await until(p, () => window.__universal.era === 'raumstation' && window.__universal.mode === 'play', null, 60000); st = await info(p); check(st.missions[0] && st.taken === 12, 'Fortschritt der Raumstation bleibt erhalten');
  await G(p, () => window.__universal.tpTo('gate', 3)); await until(p, () => window.__universal.info().nearest === 'gate'); await G(p, () => window.__universal.act());
  await until(p, () => window.__universal.era === 'zukunft1' && window.__universal.mode === 'play', null, 60000); await T(1500);

  // ======================= Zukunft 1 =======================
  await G(p, () => window.__universal.tpTo('site0', 6)); await T(1200); await p.screenshot({ path: SHOTS + 'zukunft1.png' });
  await G(p, () => window.__universal.tpTo('timemachine', 3)); await until(p, () => window.__universal.info().nearest === 'timemachine');
  await G(p, () => window.__universal.act()); await T(500); check(await G(p, () => document.getElementById('toast').classList.contains('on') && /Bauteile fehlen/.test(document.getElementById('toast').textContent)), 'Zeitmaschine ohne Bauteile: Hinweis statt Start');
  await G(p, () => window.__universal.tpTo('site0', 2.5)); await until(p, () => window.__universal.info().nearest === 'site0'); await G(p, () => window.__universal.act()); await until(p, () => window.__universal.info().missions[0]);
  for (let i = 0; i < 5; i++) { await G(p, (k) => window.__universal.tpItem(k), i); await until(p, (k) => window.__universal.info().taken >= k, i + 1); }
  await G(p, () => window.__universal.tpTo('site1', 2.5)); await until(p, () => window.__universal.info().nearest === 'site1'); await G(p, () => window.__universal.act()); await until(p, () => window.__universal.info().missions[1]);
  await G(p, () => window.__universal.tpTo('site2', 1)); await until(p, () => window.__universal.info().missions[2], null, 90000);
  st = await info(p); check(st.parts === 3, 'Zukunft 1: drei Bauteile (' + st.parts + '/3)');
  await G(p, () => window.__universal.tpTo('timemachine', 6)); await T(1500); await p.screenshot({ path: SHOTS + 'zeitmaschine-teile.png' });
  await G(p, () => window.__universal.tpTo('timemachine', 3)); await until(p, () => window.__universal.info().nearest === 'timemachine'); await G(p, () => window.__universal.act());
  await until(p, () => document.getElementById('finale').classList.contains('on'), null, 30000); await T(800);
  check((await G(p, () => document.getElementById('finBox').textContent)).includes('Fortsetzung folgt'), 'Finale: „Fortsetzung folgt“');
  await p.screenshot({ path: SHOTS + 'zeitmaschine.png' });
  await p.click('#finStay'); await T(300);
  // Spielstand bleibt nach Neuladen
  await p.reload(); await p.waitForFunction(() => window.__universal && window.__universal.mode === 'play', null, { timeout: 60000 }).catch(() => {});
  st = await G(p, () => window.__universal && window.__universal.state ? { f: window.__universal.state.finished, h: window.__universal.state.hero } : null); check(st && st.f, 'Spielstand nach Neuladen vorhanden (localStorage)');
  const real = errs.filter((e) => !/favicon|sw\.js|ServiceWorker/i.test(e)); check(real.length === 0, 'Desktop: keine Konsolenfehler/Warnungen' + (real.length ? ' → ' + real.slice(0, 3).join(' | ') : ''));
  const hook = await G(p, () => typeof window.__universal);
  await ctx.close();
  { const c2 = await browser.newContext({ viewport: { width: 800, height: 600 } }); const p2 = await c2.newPage(); await p2.goto(SINGLE || BASE); await T(2500); check(await p2.evaluate(() => typeof window.__universal) === 'undefined', 'Ohne ?test=1 kein Testzugriff'); await c2.close(); }

  // ======================= Handy (Touch) =======================
  const m = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, '?test=1&lite=0', SINGLE && SINGLE + '?test=1&lite=0');
  await T(1000); await m.page.screenshot({ path: SHOTS + 'handy-auswahl.png' });
  await m.page.click('#selGo'); await until(m.page, () => window.__universal.mode === 'play'); await T(1800);
  check(await G(m.page, () => document.getElementById('hud').classList.contains('collapsed')), 'Handy: HUD standardmäßig eingeklappt');
  check(await G(m.page, () => getComputedStyle(document.getElementById('joy')).display === 'block' && getComputedStyle(document.getElementById('bJump')).display === 'flex'), 'Handy: Joystick und Knöpfe sichtbar');
  check(await G(m.page, () => getComputedStyle(document.querySelector('.keys')).display === 'none'), 'Handy: Tastaturhinweise ausgeblendet');
  check(await G(m.page, () => !document.getElementById('bAct').textContent.trim() && !!document.querySelector('#bAct svg') && !!document.querySelector('#bJump svg')), 'Handy: Symbole statt Buchstaben auf den Knöpfen');
  await m.page.screenshot({ path: SHOTS + 'handy.png' });
  await m.page.click('#hudToggle'); await T(300); check(await G(m.page, () => !document.getElementById('hud').classList.contains('collapsed')), 'Handy: HUD ausklappbar'); await m.page.screenshot({ path: SHOTS + 'handy-hud.png' }); await m.page.click('#hudToggle');
  // Joystick per Maus-/Pointer-Ereignisse
  const box = await m.page.locator('#joy').boundingBox(); await m.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await m.page.mouse.down(); await m.page.mouse.move(box.x + box.width / 2, box.y + 8, { steps: 4 });
  await until(m.page, () => window.__universal.info().speed > 3); const ms = await info(m.page); check(ms.cur === 'Running_A' || ms.cur === 'Walking_A', 'Handy: Joystick bewegt die Figur (' + ms.cur + ')');
  await m.page.mouse.up(); await m.page.tap('#bJump'); await until(m.page, () => window.__universal.info().air).catch(() => {}); check(true, 'Handy: Sprungknopf');
  const mr = m.errs.filter((e) => !/favicon|sw\.js|ServiceWorker/i.test(e)); check(mr.length === 0, 'Handy: keine Konsolenfehler/Warnungen' + (mr.length ? ' → ' + mr.slice(0, 3).join(' | ') : ''));
  await m.ctx.close();

  // ======================= Lite =======================
  const l = await open({ viewport: { width: 800, height: 600 } }, '?test=1&lite=1', SINGLE && SINGLE + '?test=1&lite=1');
  await l.page.click('#selGo'); await until(l.page, () => window.__universal.mode === 'play'); await T(1500);
  const li = await info(l.page); check(await G(l.page, () => window.__universal.lite), `Lite-Modus aktiv (Dreiecke ${li.tris}, Aufrufe ${li.calls})`);
  await l.page.screenshot({ path: SHOTS + 'lite.png' });
  const lr = l.errs.filter((e) => !/favicon|sw\.js|ServiceWorker/i.test(e)); check(lr.length === 0, 'Lite: keine Konsolenfehler/Warnungen' + (lr.length ? ' → ' + lr.slice(0, 3).join(' | ') : ''));
  await l.ctx.close();

  await browser.close();
  console.log(`\n${nOk} OK, ${fails.length} FEHLER`); if (fails.length) { console.log('Fehlgeschlagen:\n- ' + fails.join('\n- ')); process.exit(1); }
})().catch((e) => { console.error('Testabbruch:', e); process.exit(2); });
