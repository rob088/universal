// Browser-Tests für die Antike (V3.1): Reise per Raumschiff (travelToAntike/travelToEarth), Sammeln, Marktstand + Aufträge,
// Schrein-Andockpunkte, Händler-Dialog-Hook, getrennte Spielstände pro Welt, Karte, HUD. Nur lokal.
// Aufruf: URL=http://127.0.0.1:PORT/ SHOTS=<Ordner>/ node antike.test.js   (braucht playwright-core + Chrome)
const { chromium, devices } = require('playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:8991/';
const SHOTS = process.env.SHOTS || '../shots/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (q) => URL0 + (URL0.includes('?') ? '&' : '?') + q;
const EARTH_SAVE = 'universal-v2-save-2', ANTIKE_SAVE = 'universal-v31-antike-save-1';
const UI_SEL = '.uvt-toast, .uvt-mini, .uvt-wp, .uvt-acts, .uvt-prompt, .uvt-keys, .uvt-joy, .ug-res, #banner, #fbBtn';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const perf = {};
  const tp = (p, x, z, yaw, pitch) => p.evaluate(([x, z, yaw, pitch]) => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(x, z); if (yaw !== null) k.cam.yaw = yaw; if (pitch !== null) k.cam.pitch = pitch; k.cam.first = true; }, [x, z, yaw ?? null, pitch ?? null]);
  const ready = (p, w) => p.waitForFunction((w) => window.__uvt && window.__uworld && window.__uworld.current === w && (w === 'antike' ? window.__uantike : window.__ugame) && window.__uvt.stats().frames > 5, w, { timeout: 120000 }).then(() => true).catch(() => false);
  const overlaps = (p) => p.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)].filter((el) => !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > 0.05 && el.getBoundingClientRect().width > 0);
    const out = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
      if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push((els[i].className || els[i].id) + ' × ' + (els[j].className || els[j].id));
    }
    return out;
  }, UI_SEL);
  const inView = (p) => p.evaluate(() => [...document.querySelectorAll('.ug-res, .uvt-mini, .uvt-acts, #banner')].every((el) => { const r = el.getBoundingClientRect(); return el.hidden || (r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1); })
    && document.documentElement.scrollWidth <= innerWidth);
  const use = (p, touch) => (touch ? p.tap('.uvt-int') : p.keyboard.press('KeyE'));
  const toast = (p) => p.evaluate(() => document.querySelector('.uvt-toast').textContent);

  async function run(name, opts, touch) {
    const P = touch ? 'iphone' : 'desktop';
    const ctx = await browser.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    // 1) sauberer Start auf der Erde + Figurwahl
    await p.goto(url('test=1'));
    check(await ready(p, 'erde'), `${name}: Erde startet (Standardwelt)`);
    check(await p.evaluate(() => !document.getElementById('select').hidden), `${name}: Figurwahl sichtbar`);
    if (touch) await p.tap('[data-fig="magiceric"]'); else await p.click('[data-fig="magiceric"]'); // V4: Kennung der neuen Figurwahl (V4 speichert nur noch universal-character-1)
    await T(400);
    check(await p.evaluate(() => document.getElementById('select').hidden && localStorage.getItem('universal-character-1') === 'magiceric'), `${name}: Figur gewählt und gespeichert`);
    check(errs.length === 0, `${name}: Erde ohne Konsolenfehler ` + JSON.stringify(errs.slice(0, 3)));
    // Erde-Spielstand mit eigenen Werten anlegen (so tun, als wäre gespielt worden)
    await p.evaluate(() => { const g = window.__ugame; g.give(7, 2, 5, 1); const s = g.state(); s.total.holz = 5; s.total.fell = 3; s.trades = 1; g.checkUnlock(); });
    const earth0 = await p.evaluate((k) => localStorage.getItem(k), EARTH_SAVE);
    check(!!earth0 && JSON.parse(earth0).unlocked.station === true, `${name}: Erde-Spielstand vorhanden, Raumschiff freigeschaltet`);
    check(await p.evaluate(() => window.__uworld.canTravelToAntike()), `${name}: canTravelToAntike() = true nach Freischaltung`);
    // 2) Reise per Raumschiff: Flug-Animation, dann Landung in der Antike
    await p.evaluate(() => { window.__uworld.travelToAntike({ lite: window.__uvt.Q.lite }); });
    await T(500);
    check(await p.evaluate(() => !!document.querySelector('.ug-fly') && /Antike/.test(document.querySelector('.ug-fly .lb').textContent)), `${name}: Flug-Animation läuft („Flug zur Antike“)`);
    await p.screenshot({ path: SHOTS + P + '-flug.png' });
    check(await ready(p, 'antike'), `${name}: nach dem Flug in der Antike gelandet`);
    check(await p.evaluate(() => window.__uworld.arrival === 'antike' && localStorage.getItem('universal-welt') === 'antike' && !/welt=/.test(location.search)), `${name}: aktive Welt gespeichert, Ankunft erkannt`);
    check(await p.evaluate(() => document.getElementById('select').hidden), `${name}: Figur bleibt gewählt (keine neue Figurwahl)`);
    await p.waitForFunction(() => window.__uvt.player.children.some((c) => c.children && c.children.some((m) => m.name === 'figure')), null, { timeout: 90000 }).catch(() => errs.push('Figur nicht geladen'));
    await T(1500);
    check(await p.evaluate(() => !document.querySelector('.ug-fly')), `${name}: Landungs-Überblendung ist wieder weg`);
    check(await p.evaluate(() => !window.__ugame && !window.__udeities && window.__uvt.terrain.zones.city && window.__uvt.terrain.sea), `${name}: eigene Welt (Stadt, Meer), keine Erde-Inhalte geladen`);
    const scene = await p.evaluate(() => { const a = window.__uantike; return { pois: a.city.pois.map((x) => x.id), lite: a.city.stats.lite, tris: a.city.stats.triangles, sh: a.shrines.map((s) => [s.id, +s.x.toFixed(1), +s.z.toFixed(1), s.fromCity]) }; });
    check(['forum', 'temple', 'chakraTemple', 'gate', 'shrine_1', 'shrine_2'].every((id) => scene.pois.includes(id)), `${name}: Stadt mit Forum, Tempel, Rundtempel, Tor (${scene.pois.join(',')})`);
    check(scene.sh[0][0] === 'shrine_1' && scene.sh[0][1] === 35 && scene.sh[0][2] === -42.3 && scene.sh[1][2] === -37.7 && scene.sh[0][3], `${name}: Schrein-Andockpunkte auf shrine_1/shrine_2 ` + JSON.stringify(scene.sh));
    if (touch) check(scene.lite === true, `${name}: Stadt auf dem Handy immer in der Lite-Variante (${scene.tris} Dreiecke)`);
    await p.screenshot({ path: SHOTS + P + '-antike-ankunft.png' });
    // Reload direkt nach der Ankunft: Antike bleibt aktiv
    // 3) Sammeln: 5 Oliven, 3 Marmor
    const olives = await p.evaluate(() => window.__uantike.olives.filter((t) => t.harvestable).map((t) => ({ x: t.x, z: t.z })));
    for (const t of olives) {
      if ((await p.evaluate(() => window.__uantike.state().total.oliven)) >= 5) break;
      await tp(p, t.x + 1.4, t.z + 0.3); await T(350);
      if (!/Oliven/.test(await p.evaluate(() => document.querySelector('.uvt-prompt').textContent))) continue; // anderer Gegenstand näher
      await use(p, touch); await T(250);
    }
    let st = await p.evaluate(() => window.__uantike.state());
    check(st.total.oliven >= 5 && st.res.oliven >= 5, `${name}: Oliven gepflückt (${st.total.oliven})`);
    const blocks = await p.evaluate(() => window.__uantike.blocks.slice(0, 3).map((b) => ({ x: b.x, z: b.z })));
    for (const b of blocks) { await tp(p, b.x + 1.6, b.z + 0.4); await T(350); await use(p, touch); await T(250); }
    st = await p.evaluate(() => window.__uantike.state());
    check(st.total.marmor >= 3, `${name}: Marmor gebrochen (${st.total.marmor})`);
    check(await p.evaluate(() => document.querySelector('.ug-res [data-q="sammeln"]').classList.contains('done')), `${name}: Auftrag 1 „Oliven und Marmor sammeln“ erledigt`);
    // 4) Forum-Händler: Gesprächsbaum (dialog.js + forum-tree.js); Tasten im Gespräch beißen sich nicht mit der Steuerung
    const M = await p.evaluate(() => window.__uantike.market.pos);
    await tp(p, M.x, M.z + 1.6, 0, 0.18); await T(400);
    check(/sprechen/.test(await p.evaluate(() => document.querySelector('.uvt-prompt').textContent)), `${name}: Hinweis „Mit dem Händler sprechen“`);
    await use(p, touch); await T(500);
    const dlgOpen = () => p.evaluate(() => { const d = document.querySelector('.udlg'); return !!d && !d.hidden && window.__uworld.dialog.isOpen; });
    check(await dlgOpen() && await p.evaluate(() => window.__uworld.dialog.tree.id === 'haendler-forum-antike' && window.__uantike.market.el.hidden && !window.__uvt.input.enabled), `${name}: Gespräch mit dem Forum-Händler öffnet (forum-tree), Steuerung pausiert`);
    const optCount = await p.evaluate(() => document.querySelectorAll('.udlg-options button').length);
    check(optCount >= 1 && optCount <= 4, `${name}: 1–4 Antworten sichtbar (${optCount})`);
    await T(600);
    check(await p.evaluate(() => { const r = document.querySelector('.udlg-panel').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 2 && r.top >= 0; }), `${name}: Gesprächsbox passt in den Bildschirm`);
    await p.screenshot({ path: SHOTS + P + '-haendler-dialog.png' });
    if (!touch) {
      const pos0 = await p.evaluate(() => ({ ...window.__uvt.player.position }));
      await p.keyboard.press('KeyM'); await p.keyboard.press('KeyF'); await p.keyboard.press('KeyE');
      await p.keyboard.down('KeyW'); await T(400); await p.keyboard.up('KeyW');
      const pos1 = await p.evaluate(() => ({ ...window.__uvt.player.position }));
      check(await p.evaluate(() => !window.__uvt.map.isOpen && !window.__uvt.bowMode) && await dlgOpen() && Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z) < 0.05, `${name}: im Gespräch lösen M, F, E, W nichts aus (keine Karte, kein Bogen, kein Laufen)`);
      await p.keyboard.press('Digit1'); await T(300);
      check(await p.evaluate(() => window.__uworld.dialog.nodeId === 'trade_menu'), `${name}: Taste 1 wählt die erste Antwort (Waren)`);
      await p.keyboard.press('Escape'); await T(400);
      check(!(await dlgOpen()) && await p.evaluate(() => window.__uvt.input.enabled && !window.__uvt.map.isOpen), `${name}: Esc beendet das Gespräch, Steuerung wieder frei`);
      await p.keyboard.press('KeyM'); await T(300);
      check(await p.evaluate(() => window.__uvt.map.isOpen), `${name}: nach dem Gespräch funktioniert M (Karte) wieder`);
      await p.keyboard.press('Escape'); await T(300);
      await use(p, touch); await T(500);
      await p.keyboard.press('Digit1'); await T(300);
    } else {
      await p.tap('.udlg-options button >> nth=0'); await T(400);
      check(await p.evaluate(() => window.__uworld.dialog.nodeId === 'trade_menu'), `${name}: Antippen wählt die erste Antwort (Waren)`);
    }
    const tradeIdx = await p.evaluate(() => [...document.querySelectorAll('.udlg-options button')].findIndex((b) => /handeln/i.test(b.textContent)));
    if (touch) await p.tap(`.udlg-options button >> nth=${tradeIdx}`); else await p.keyboard.press('Digit' + (tradeIdx + 1));
    await T(500);
    check(tradeIdx >= 0 && !(await dlgOpen()) && await p.evaluate(() => !window.__uantike.market.el.hidden && !window.__uvt.input.enabled), `${name}: Antwort „handeln“ öffnet den Marktstand (Dialog zu, Steuerung bleibt pausiert)`);
    // 5) Marktstand: Oliven verkaufen = Handel, Auftrag 2
    await p.screenshot({ path: SHOTS + P + '-markt-panel.png' });
    if (touch) await p.tap('.ug-markt [data-sell="oliven"]'); else await p.click('.ug-markt [data-sell="oliven"]');
    await T(200);
    st = await p.evaluate(() => window.__uantike.state());
    check(st.res.oliven === 0 && st.res.muenzen >= 10 && st.trades === 1, `${name}: Oliven gegen Münzen getauscht (${st.res.muenzen} Münzen)`);
    if (touch) await p.tap('.ug-markt [data-buy="korb"]'); else await p.click('.ug-markt [data-buy="korb"]');
    await T(200);
    check(await p.evaluate(() => window.__uantike.state().upg.includes('korb')), `${name}: Olivenkorb gekauft`);
    if (touch) await p.tap('.ug-markt .ug-close'); else await p.click('.ug-markt .ug-close');
    await T(200);
    check(await p.evaluate(() => window.__uantike.market.el.hidden && window.__uvt.input.enabled), `${name}: Marktstand schließt, Steuerung wieder frei`);
    check(await p.evaluate(() => document.querySelector('.ug-res [data-q="markt"]').classList.contains('done')), `${name}: Auftrag 2 „Am Marktstand handeln“ erledigt`);
    await tp(p, M.x - 1, M.z + 6.5, 0.15, 0.2); await T(1200);
    await p.screenshot({ path: SHOTS + P + '-forum-markt.png' });
    // 6) Schreine an shrine_1/shrine_2: rufen chakras.unlockAtShrine(figur, schrein) auf (gewählte Figur „magice“ = Magic Eric)
    const S1 = scene.sh[0], S2 = scene.sh[1];
    await tp(p, S1[1] - 1.2, S1[2] - 0.4); await T(400);
    check(/Schrein/.test(await p.evaluate(() => document.querySelector('.uvt-prompt').textContent)), `${name}: Hinweis „Schrein berühren“ an shrine_1`);
    await use(p, touch); await T(300);
    const t1 = await toast(p);
    check(/Wurzel-Chakra geöffnet/.test(t1) && await p.evaluate(() => window.__uworld.chakras.isUnlocked('magiceric', 'wurzel') && window.__uantike.state().visited.shrine_1), `${name}: shrine_1 öffnet das Wurzel-Chakra (${t1})`);
    await tp(p, S2[1] - 1.2, S2[2] + 0.4); await T(400); await use(p, touch); await T(300);
    check(await p.evaluate(() => window.__uworld.chakras.isUnlocked('magiceric', 'sakral') && window.__uworld.hooks.getChakraBonus('gatherSpeed') > 0), `${name}: shrine_2 öffnet das Sakral-Chakra, getChakraBonus('gatherSpeed') > 0`);
    await use(p, touch); await T(300);
    check(/schweigt/.test(await toast(p)), `${name}: erneutes Berühren: Schrein meldet, dass hier nichts mehr offen ist`);
    await p.evaluate(() => { window.__chk = window.__uworld.hooks.getChakraApi(); window.__uworld.hooks.setChakraApi(null); });
    await use(p, touch); await T(300);
    check(/ruht noch/.test(await toast(p)), `${name}: ohne chakras.js zeigt der Schrein nur den Platzhaltertext`);
    await p.evaluate(() => window.__uworld.hooks.setChakraApi(window.__chk));
    // Tempel und Säulen
    await tp(p, -4, -8, 0.15, 0.06); await T(1500);
    await p.screenshot({ path: SHOTS + P + '-tempel-saeulen.png' });
    await tp(p, 18, -40, -1.57, 0.1); await T(1200);
    await p.screenshot({ path: SHOTS + P + '-rundtempel-schreine.png' });
    // 7) Karte der Antike
    if (touch) await p.tap('.uvt-mapbtn'); else await p.keyboard.press('KeyM');
    await T(500);
    const types = await p.evaluate(() => [...document.querySelectorAll('.uvt-mk')].map((e) => e.dataset.type));
    check(['haendler', 'oliven', 'marmor', 'tempel', 'raumschiff'].every((t) => types.includes(t)) && !types.includes('station') && !types.includes('holz'), `${name}: eigene Karte (Markt, Oliven, Marmor, Tempel, Raumschiff; keine Erde-Symbole) – ${types.join(',')}`);
    await p.screenshot({ path: SHOTS + P + '-antike-karte.png' });
    if (touch) await p.tap('.uvt-close'); else await p.keyboard.press('Escape');
    await T(300);
    // 8) HUD passt ins Bild
    await tp(p, 0, 30, 0, 0.15); await T(600);
    const ov = await overlaps(p);
    check(ov.length === 0, `${name}: HUD ohne Überlappung ` + JSON.stringify(ov));
    check(await inView(p), `${name}: HUD passt in den Bildschirm, kein seitliches Scrollen`);
    // 9) Erde-Spielstand unverändert, Antike-Spielstand übersteht Neuladen
    check((await p.evaluate((k) => localStorage.getItem(k), EARTH_SAVE)) === earth0, `${name}: Erde-Spielstand durch Antike-Spiel unverändert`);
    const a0 = await p.evaluate((k) => localStorage.getItem(k), ANTIKE_SAVE);
    await p.reload();
    check(await ready(p, 'antike'), `${name}: nach Neuladen wieder in der Antike`);
    check(await p.evaluate((k) => localStorage.getItem(k), ANTIKE_SAVE) === a0 && await p.evaluate(() => { const s = window.__uantike.state(); return s.total.oliven >= 5 && s.upg.includes('korb') && document.querySelector('.ug-res [data-res="muenzen"]').textContent.trim() === String(s.res.muenzen); }), `${name}: Antike-Spielstand nach Neuladen wiederhergestellt`);
    check(await p.evaluate(() => window.__uworld.arrival === null), `${name}: Neuladen ist keine neue Landung`);
    // Leistung in der Antike
    await tp(p, 0, 30, 0, 0.15); await T(4000);
    perf[P + 'Antike'] = await p.evaluate(() => window.__uvt.stats());
    // 10) Rückflug am Raumschiff-Startpunkt
    const SH = await p.evaluate(() => window.__uantike.ship);
    await tp(p, SH.x, SH.z - 5.5, 3.14, 0.12); await T(500);
    check(/Erde/.test(await p.evaluate(() => document.querySelector('.uvt-prompt').textContent)), `${name}: Raumschiff-Startpunkt zeigt „zur Erde fliegen“`);
    await use(p, touch); await T(500);
    check(await p.evaluate(() => !!document.querySelector('.ug-fly') && /Erde/.test(document.querySelector('.ug-fly .lb').textContent)), `${name}: Rückflug-Animation läuft`);
    check(await ready(p, 'erde'), `${name}: zurück auf der Erde`);
    await T(1500);
    await p.screenshot({ path: SHOTS + P + '-rueckkehr-erde.png' });
    check((await p.evaluate((k) => localStorage.getItem(k), EARTH_SAVE)) === earth0 && await p.evaluate(() => { const s = window.__ugame.state(); return s.res.holz === 107 && s.res.gold === 105 && s.unlocked.station; }), `${name}: Erde-Spielstand nach der Rückkehr unverändert`);
    check((await p.evaluate((k) => localStorage.getItem(k), ANTIKE_SAVE)) !== null && await p.evaluate(() => localStorage.getItem('universal-welt') === 'erde'), `${name}: Antike-Spielstand bleibt gespeichert, aktive Welt = Erde`);
    check(errs.length === 0, `${name}: keine Konsolenfehler im ganzen Ablauf ` + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  await run('Desktop', { viewport: { width: 1280, height: 800 } }, false);
  const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType;
  await run('iPhone', dev, true);
  // Leistung Handy im Leichtmodus: Antike gegen Erde (gleiche Einstellungen)
  for (const w of ['erde', 'antike']) {
    const ctx = await browser.newContext(dev); const p = await ctx.newPage();
    await p.goto(url('test=1&lite=1&welt=' + w)); await ready(p, w); await T(500);
    await p.evaluate(() => { localStorage.setItem('universal-v2-figur', 'robinhood'); });
    if (w === 'antike') await tp(p, 0, 30, 0, 0.15);
    await T(6000); perf['iphoneLite_' + w] = await p.evaluate(() => window.__uvt.stats()); await ctx.close();
  }
  check(perf.iphoneLite_antike.triangles < perf.iphoneLite_erde.triangles * 1.2, `iPhone Leichtmodus: Antike nicht schwerer als die Erde (${perf.iphoneLite_antike.triangles} gegen ${perf.iphoneLite_erde.triangles} Dreiecke)`);
  console.log('PERF ' + JSON.stringify(perf));
  console.log(`\n${nOk} OK, ${fails.length} FEHL`);
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
