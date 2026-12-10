// Browser-Test Shiva (Iteration 1): Dialog-JSON, Schrein-Texte, Chakra-HUD, Auftrags-HUD, Spielhilfe deutsch, Budget.
// Nur lokal. Aufruf: URL=http://127.0.0.1:PORT/ [BASIS=http://127.0.0.1:PORT2/] [SHOTS=../screenshots/] node shiva-tools/it1-shiva.test.cjs
// URL = Vorschau „mit-vorschlag“ (HUD eingehängt). BASIS = c14fbd7 zum Budget-Vergleich (optional).
const { chromium, devices } = require(process.env.PW || '/tmp/pw/node_modules/playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:18913/';
const BASIS = process.env.BASIS || '';
const SHOTS = process.env.SHOTS || __dirname + '/../screenshots/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const ANTIKE_SAVE = 'universal-v31-antike-save-1';
const EN = /\b(the|and|you|with|your|please|press|click|loading|gather|trade|quest|shrine|hunt|got it|how to play|controls|walk|statues)\b/i;
const HUD_SEL = '.uhud-chakra, .uhud-quests, .ug-res, .uvt-mini, .uvt-acts, #banner, .uvt-keys, .uvt-prompt, .uvt-joy';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ready = (p, w) => p.waitForFunction((w) => window.__uvt && window.__uworld && window.__uworld.current === w && (w === 'antike' ? window.__uantike : window.__ugame) && window.__uvt.stats().frames > 5, w, { timeout: 120000 }).then(() => true).catch(() => false);
  const tp = (p, x, z, yaw, pitch) => p.evaluate(([x, z, yaw, pitch]) => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(x, z); if (yaw !== null) k.cam.yaw = yaw; if (pitch !== null) k.cam.pitch = pitch; k.cam.first = true; }, [x, z, yaw ?? null, pitch ?? null]);
  const toast = (p) => p.evaluate(() => document.querySelector('.uvt-toast').textContent);
  const hud = (p) => p.evaluate(() => ({
    chakra: [...document.querySelectorAll('.uhud-chakra .dot')].map((d) => d.dataset.chakra + (d.classList.contains('offen') ? '+' : '-')).join(' '),
    zahl: (document.querySelector('.uhud-chakra .zahl') || {}).textContent,
    quests: [...document.querySelectorAll('.uhud-quests li')].map((l) => l.dataset.q + (l.classList.contains('erledigt') ? '✓' : '') + ':' + l.textContent),
    locked: document.body.classList.contains('uhud-gesperrt'),
  }));
  const overlaps = (p) => p.evaluate((sel) => {
    const els = [...document.querySelectorAll(sel)].filter((el) => !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > 0.05 && el.getBoundingClientRect().width > 0);
    const out = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
      if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push((els[i].className || els[i].id) + ' × ' + (els[j].className || els[j].id));
    }
    return out;
  }, HUD_SEL);
  const inView = (p) => p.evaluate(() => [...document.querySelectorAll('.uhud')].every((el) => { if (el.hidden) return true; const r = el.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }));
  async function page(opts, q, fig, preset) {
    const ctx = await browser.newContext(opts); const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/favicon|GPU stall|WebGL|swiftshader|GL Driver|Automatic fallback/i.test(m.text())) errs.push(m.type() + ': ' + m.text()); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    await ctx.addInitScript(([fig, preset]) => { if (!sessionStorage.getItem('__shiva_init')) { sessionStorage.setItem('__shiva_init', '1'); localStorage.clear(); if (fig) localStorage.setItem('universal-v2-figur', fig); localStorage.setItem('universal-howto-seen', '1'); for (const [k, v] of Object.entries(preset || {})) localStorage.setItem(k, v); } }, [fig, preset]);
    await p.goto(URL0 + q);
    return { ctx, p, errs };
  }
  const talkForum = (p) => p.evaluate(() => window.__uantike.market.talk());
  const opts = async (p) => { await p.waitForSelector('.udlg.on .udlg-opt', { state: 'attached', timeout: 8000 }).catch(() => {}); return opts0(p); };
  const opts0 = (p) => p.evaluate(() => { window.__uworld.dialog.skipTyping(); return [...document.querySelectorAll('.udlg.on .udlg-opt .udlg-label')].map((x) => x.textContent); });
  const pick = async (p, label) => { const i = (await opts(p)).findIndex((t) => t.includes(label)); if (i < 0) throw new Error('Option fehlt: ' + label + ' | ' + JSON.stringify(await opts(p))); await p.evaluate((i) => window.__uworld.dialog.choose(i), i); await T(120); };
  const dlgText = async (p) => { await p.waitForSelector('.udlg.on .udlg-speaker', { state: 'attached', timeout: 8000 }); return dlgText0(p); };
  const dlgText0 = (p) => p.evaluate(() => { window.__uworld.dialog.skipTyping(); return { node: window.__uworld.dialog.nodeId, speaker: document.querySelector('.udlg.on .udlg-speaker').textContent, text: document.querySelector('.udlg.on .udlg-typed').textContent }; });
  // Schrein benutzen wie ein Spieler (hingehen, Fokus abwarten, E); Toast vorher leeren, damit kein alter Text gelesen wird
  const useShrine = async (p, i) => {
    const s = await p.evaluate((i) => { const s = window.__uantike.shrines[i]; return { id: s.id || ('shrine_' + (i + 1)), x: s.x, z: s.z }; }, i);
    await tp(p, s.x + 0.8, s.z);
    await p.waitForFunction((id) => window.__uvt.interact.current && window.__uvt.interact.current.id === id, s.id, { timeout: 20000 }).catch(() => {});
    await p.evaluate(() => { document.querySelector('.uvt-toast').textContent = ''; });
    await p.keyboard.press('KeyE');
    await p.waitForFunction(() => document.querySelector('.uvt-toast').textContent.length > 0, null, { timeout: 10000 }).catch(() => {});
    return toast(p);
  };

  // ========== 1) Desktop Antike, Magic Eric ==========
  let { ctx, p, errs } = await page({ viewport: { width: 1280, height: 800 } }, '?test=1&welt=antike', 'magice');
  check(await ready(p, 'antike'), 'Desktop: Antike geladen');
  await T(800);
  let h = await hud(p);
  check(h.chakra.split(' ').length === 7 && h.zahl === '0/7', `Chakra-HUD: 7 Punkte, 0/7 (${h.zahl})`);
  check(h.quests.some((q) => q.startsWith('sammeln:')) && !h.quests.some((q) => /^v4_|^v5_holz|^v5_pfeil/.test(q)), 'Auftrags-HUD Antike: Oliven-Auftrag aus quests.json, keine Erde-Aufträge (V5-Story-Aufträge zusätzlich) ' + JSON.stringify(h.quests));
  check(!(await p.evaluate(() => !!document.querySelector('.ug-res ul'))), 'alte fest verdrahtete Auftragsliste in .ug-res entfällt (Vorschlag antike.js)');
  check((await overlaps(p)).length === 0, 'Desktop: HUD überlappt nichts ' + JSON.stringify(await overlaps(p)));
  // Forum-Dialog
  const M = await p.evaluate(() => window.__uantike.market.pos); await tp(p, M.x, M.z + 2.2, 0, 0.2); await T(400);
  await talkForum(p); await T(400);
  let d = await dlgText(p);
  check(d.speaker === 'Händler am Forum' && d.node === 'greet_first' && !/PLATZHALTER/.test(d.text), 'Forum: Gespräch öffnet mit greet_first, kein Platzhalter: ' + d.text);
  h = await hud(p); check(h.locked && !(await p.evaluate(() => window.__uvt.input.enabled)), 'Gespräch offen: HUD zurückgenommen, Eingabe gesperrt');
  await pick(p, 'Was gibt es für mich zu tun?'); d = await dlgText(p);
  check(d.node === 'auftrag_sammeln', 'Forum: Auftrags-Knoten folgt dem Spielstand (sammeln) → ' + d.node);
  await T(1200); await p.screenshot({ path: SHOTS + '01-desktop-forum-dialog-hud.png' });
  await pick(p, 'Wo finde ich Oliven?'); d = await dlgText(p); check(/Olivenhain westlich/.test(d.text), 'Forum: Olivenhain-Text');
  await pick(p, 'Verstanden.'); await pick(p, 'Lass uns über Waren reden.'); d = await dlgText(p); check(d.node === 'trade_menu' && !/Öl|Tonwaren/.test(d.text), 'Forum: Warenliste ohne Öl/Tonwaren');
  await pick(p, 'Danke, bis bald.'); d = await dlgText(p); check(d.node === 'bye', 'Forum: fester Pfad endet im Abschied');
  await pick(p, 'Noch eine Frage.'); await pick(p, 'Erzähl mir von der Stadt.'); d = await dlgText(p);
  check(d.node === 'forum_info' && !/Erde/.test(d.text), 'Forum: Stadt-Info ohne Erde-Bezug (V4)');
  await pick(p, 'Gibt es besondere Orte?'); d = await dlgText(p);
  check(/Rundtempel/.test(d.text) && !/außerhalb/.test(d.text), 'Forum: Schreine im Rundtempel');
  await p.keyboard.press('Escape'); await T(400);
  check(!(await hud(p)).locked && await p.evaluate(() => window.__uvt.input.enabled), 'Esc: Gespräch zu, HUD normal, Eingabe frei');
  // Schreine: Magic Eric
  let t = await useShrine(p, 1); check(/Schrein bleibt still.*anderen Ort/.test(t), 'V6: shrine_2 zuerst bleibt still, nächstes Chakra an einem anderen Ort → ' + t);
  t = await useShrine(p, 0); check(/Schrein bleibt still.*anderen Ort/.test(t), 'V6: shrine_1 bleibt still, Wurzel liegt am Chakra-Ort im Dorf → ' + t);
  h = await hud(p); check(/wurzel-/.test(h.chakra) && h.zahl === '0/7', 'V6: Chakra-HUD bleibt 0/7 (Antike-Schreine öffnen Wurzel nicht)');
  // Kamera auf die Schreine richten (Figur ein Stück zurück), Toast neu zeigen, dann Bild
  { const sh = await p.evaluate(() => window.__uantike.shrines[0]); await tp(p, sh.x + 4.5, sh.z + 2.5, Math.atan2(4.5, 2.5), 0.25); }
  await p.evaluate((t) => window.__uvt.toast(t, 5000), t); await T(1500);
  await p.screenshot({ path: SHOTS + '02-desktop-schrein-chakra-hud.png' });
  t = await useShrine(p, 1); check(/Schrein bleibt still.*anderen Ort/.test(t), 'V6: shrine_2 bleibt still, Sakral liegt am Chakra-Ort im Wald → ' + t);
  t = await useShrine(p, 1); check(/erwacht an einem anderen Ort/.test(t) && !/Schrein schweigt|nicht an diesem Schrein/.test(t), 'shrine_2 erneut: freundlicher Text, kein technischer Grund → ' + t);
  // Aufträge erfüllen über das echte Spiel (verkaufen ruft after())
  await p.evaluate(() => { const s = window.__uantike.state(); s.res.oliven = 5; s.total.oliven = 5; s.res.marmor = 3; s.total.marmor = 3; window.__uantike.market.sell('oliven'); });
  await T(300); t = await toast(p);
  h = await hud(p); check(h.quests.some((q) => /^sammeln✓/.test(q)), 'Auftrags-HUD: Oliven-Auftrag mit Haken ' + JSON.stringify(h.quests));
  check(/Auftrag erfüllt:/.test(t), 'Toast „Auftrag erfüllt“ aus quests.json → ' + t);
  await tp(p, M.x, M.z + 2.2, 0, 0.2); await T(300); await talkForum(p); await T(300); await pick(p, 'Was gibt es für mich zu tun?'); d = await dlgText(p);
  check(d.node === 'auftrag_fertig', 'Forum: nach beiden Aufträgen „auftrag_fertig“');
  await T(1200); await p.screenshot({ path: SHOTS + '03-desktop-auftraege-erledigt.png' });
  await p.keyboard.press('Escape'); await T(300);
  // Reload: Zustand identisch
  await p.reload(); check(await ready(p, 'antike'), 'Reload: Antike'); await T(1200);
  h = await hud(p); check(/wurzel- sakral-/.test(h.chakra) && h.zahl === '0/7' && h.quests.some((q) => /^sammeln✓/.test(q)), 'Reload: Chakra-HUD 0/7 (V6) und Oliven-Haken bleiben (aus uv3.chakras + Save) ' + h.zahl);
  check(await p.evaluate(() => Object.keys(localStorage).sort().join(',')) === ['universal-dialog', 'universal-howto-seen', 'universal-v2-figur', ANTIKE_SAVE, 'uvt-control-mode', 'universal-v4-save-1', 'universal-welt-1'].sort().join(','), 'keine neuen Speicher-Schlüssel: ' + await p.evaluate(() => Object.keys(localStorage).sort().join(',')));
  // Spielhilfe deutsch
  await p.evaluate(() => window.__uhowto.open()); await T(300);
  const how = await p.evaluate(() => document.querySelector('.ug-how').innerText);
  check(/So wird gespielt/i.test(how) && /Verstanden/i.test(how) && /WASD laufen/.test(how) && !EN_TEST(how), 'Spielhilfe Antike deutsch, Desktop-Zeile zuerst');
  await T(600); await p.screenshot({ path: SHOTS + '04-desktop-spielhilfe-antike.png' });
  await p.keyboard.press('Escape'); await T(200);
  // Budget (gleiche Stelle wie antike.test.js)
  await tp(p, 0, 30, 0, 0.15); await T(4000);
  const perfD = await p.evaluate(() => window.__uvt.stats());
  check(errs.length === 0, 'Desktop Antike: keine Konsolenfehler/Warnungen ' + JSON.stringify(errs.slice(0, 3)));
  await ctx.close();

  // ========== 2) Robin Hood und Holy C. an den Schreinen ==========
  for (const fig of ['robinhood', 'holyc']) {
    ({ ctx, p, errs } = await page({ viewport: { width: 1280, height: 800 } }, '?test=1&welt=antike', fig));
    await ready(p, 'antike'); await T(500);
    const t1 = await useShrine(p, 0), t2 = await useShrine(p, 1);
    // V6: Antike-Schreine = Herz (shrine_1), Hals (shrine_2). Robin Hood (Luft): Herz, Hals. Christine Fee (Erde): Wurzel, liegt auf der Erde.
    const re = fig === 'robinhood' ? /leuchtet auf.*(Herz|Hals)-Chakra ist jetzt offen/ : /bleibt still.*Wurzel.*anderen Ort/;
    check(re.test(t1) && re.test(t2) && !/\(|schweigt|PLATZHALTER/.test(t1 + t2), `${fig}: beide Schreine sinnvolle Antwort → ${t1} | ${t2}`);
    check(errs.length === 0, `${fig}: keine Konsolenfehler ` + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }

  // ========== 3) Lite-Budget ==========
  // Lite wie in antike.test.js gemessen (iPhone-Größe, ?lite=1, gleiche Stelle)
  const devL = { ...devices['iPhone 13'] }; delete devL.defaultBrowserType;
  ({ ctx, p, errs } = await page(devL, '?test=1&lite=1&welt=antike', null)); // wie antike.test.js: Figur erst nach dem Laden gesetzt, also ohne Figur-Modell
  await ready(p, 'antike'); await tp(p, 0, 30, 0, 0.15); await T(6000);
  const perfL = await p.evaluate(() => window.__uvt.stats()); await ctx.close();
  console.log('PERF ' + JSON.stringify({ desktop: perfD, lite: perfL }));
  const tri = (s) => s.triangles, dc = (s) => s.calls ?? s.drawCalls;
  check(tri(perfD) <= 159069 && dc(perfD) <= 67, `Budget Desktop ≤ 159 069 / 67: ${tri(perfD)} / ${dc(perfD)}`);
  check(tri(perfL) <= 40820 && dc(perfL) <= 36, `Budget Lite ≤ 40 820 / 36: ${tri(perfL)} / ${dc(perfL)}`);
  if (BASIS) {
    const init = () => { localStorage.setItem('universal-v2-figur', 'magice'); localStorage.setItem('universal-howto-seen', '1'); };
    let c2 = await browser.newContext({ viewport: { width: 1280, height: 800 } }); let q = await c2.newPage(); await c2.addInitScript(init);
    await q.goto(BASIS + '?test=1&welt=antike'); await ready(q, 'antike'); await T(800); await tp(q, 0, 30, 0, 0.15); await T(4000);
    const b = await q.evaluate(() => window.__uvt.stats()); await c2.close();
    c2 = await browser.newContext(devL); q = await c2.newPage(); await c2.addInitScript(() => { localStorage.setItem('universal-howto-seen', '1'); });
    await q.goto(BASIS + '?test=1&lite=1&welt=antike'); await ready(q, 'antike'); await tp(q, 0, 30, 0, 0.15); await T(6000);
    const bl = await q.evaluate(() => window.__uvt.stats()); await c2.close();
    console.log('PERF-BASIS ' + JSON.stringify({ desktop: b, lite: bl }));
    check(tri(perfD) <= tri(b) && dc(perfD) <= dc(b) && tri(perfL) <= tri(bl) && dc(perfL) <= dc(bl), `nicht über c14fbd7 (HUD nur DOM): Basis Desktop ${tri(b)}/${dc(b)}, Lite ${tri(bl)}/${dc(bl)}`);
  }

  // ========== 4) iPhone (zweitrangig: nichts kaputt) ==========
  const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType;
  ({ ctx, p, errs } = await page(dev, '?test=1&welt=antike', 'magice'));
  await ready(p, 'antike'); await T(800);
  check(await inView(p) && (await overlaps(p)).length === 0, 'iPhone: HUD im Bild, keine Überlappung ' + JSON.stringify(await overlaps(p)));
  await talkForum(p); await T(400);
  await T(1500); const dr = await p.evaluate(() => { const r = document.querySelector('.udlg-panel').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight }; });
  check(dr.top >= 0 && dr.bottom <= dr.h, 'iPhone: Gesprächsbox passt ' + JSON.stringify(dr));
  await p.screenshot({ path: SHOTS + 'raw/iphone-forum-dialog.png' });
  await p.tap('.udlg.on .udlg-x'); await T(400);
  await p.tap('.uvt-help'); await T(300);
  const hwp = await p.evaluate(() => { const c = document.querySelector('.ug-how .card'), r = c.getBoundingClientRect(); return { open: !document.querySelector('.ug-how').hidden, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, touch: /Tippen = hinlaufen/.test(c.textContent), sw: document.documentElement.scrollWidth <= innerWidth, txt: c.textContent }; });
  hwp.en = EN_TEST(hwp.txt); delete hwp.txt;
  check(hwp.open && hwp.inView && hwp.touch && hwp.sw && !hwp.en, 'iPhone: Spielhilfe deutsch, im Bild, Touch-Zeile, kein Scrollen ' + JSON.stringify(hwp));
  await p.screenshot({ path: SHOTS + 'raw/iphone-spielhilfe.png' });
  await p.tap('.ug-how .ok'); await T(300);
  check(await p.evaluate(() => window.__uvt.input.enabled) && !(await hud(p)).locked, 'iPhone: ✕ schließt, Eingabe frei');
  check(errs.length === 0, 'iPhone: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
  await ctx.close();

  // ========== 5) Erde: migrierte Bäume + Spielhilfe ==========
  ({ ctx, p, errs } = await page({ viewport: { width: 1280, height: 800 } }, '?test=1&welt=erde', 'magice'));
  check(await ready(p, 'erde'), 'Erde geladen'); await T(600);
  h = await hud(p); { const ids = h.quests.map((q) => q.split(':')[0].replace('✓', '')).join(','); check(h.zahl === '0/7' && ids === 'v4_handel,v5_holz,v5_pfeil', 'Erde: Chakra-HUD da, V5-Mission (Handel, Holz, Trainingspfeil), Orden noch verborgen: ' + ids); }
  await p.evaluate(() => window.__uvt.events.emit('quest:update', { id: 'v4_orden', status: 'aktiv' })); await T(300);
  h = await hud(p); check(h.quests.some((q) => q.startsWith('v4_orden')), 'Erde: quest:update aktiv zeigt „Geheimorden finden“');
  await p.evaluate(() => window.__uvt.events.emit('welt:wandel', { von: 'erde', nach: 'antike' })); await T(300);
  h = await hud(p); { const ids = h.quests.map((q) => q.split(':')[0].replace('✓', '')).join(','); check(/^sammeln\b/.test(ids) && !/v4_|v5_holz|v5_pfeil/.test(ids), 'welt:wandel: Auftragsliste wechselt auf Antike (sammeln + V5-Story-Aufträge, keine Erde-Aufträge): ' + ids); }
  await p.evaluate(() => { const d = window.__uworld.dialog; d.setTree(d.tree); d.open(); }); await T(300);
  d = await dlgText(p); check(d.speaker && d.text && !/meister/i.test(d.text), 'Erde-Händler (JSON) öffnet, ohne Titel (V6): ' + d.text.slice(0, 60));
  check((await opts(p)).length <= 4, 'Erde-Händler: höchstens 4 Optionen sichtbar');
  await p.keyboard.press('Escape'); await T(300);
  await p.evaluate(() => window.__uhowto.open()); await T(300);
  const how2 = await p.evaluate(() => document.querySelector('.ug-how').innerText);
  check(/So wird gespielt/i.test(how2) && /Götterstatuen/.test(how2) && !EN_TEST(how2), 'Spielhilfe Erde deutsch');
  await p.screenshot({ path: SHOTS + 'raw/desktop-spielhilfe-erde.png' });
  check(errs.length === 0, 'Erde: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
  await ctx.close();

  await browser.close();
  console.log(`\n${nOk} OK, ${fails.length} FEHL`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error('Testabbruch:', e); process.exit(2); });
function EN_TEST(s) { return EN.test(s); }
