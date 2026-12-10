// Browser-Tests V4: neue Figurwahl (Tastatur, Maus, Handy), Speicherschlüssel, alte Auswahl wird abgebildet, Begleiter-Menü, Pferd-Kollision. Nur lokal.
// Aufruf: URL=http://127.0.0.1:PORT/ SHOTS=<Ordner>/ node v4-select.test.js   (braucht playwright-core + Chrome)
const { chromium } = require('playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:8811/';
const SHOTS = process.env.SHOTS || '../shots/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const F = (p, n) => p.evaluate((n) => new Promise((res) => { const k = window.__uvt; const f0 = k.stats().frames; const iv = setInterval(() => { if (k.stats().frames >= f0 + n) { clearInterval(iv); res(); } }, 50); }), n);
const url = (q) => URL0 + (URL0.includes('?') ? '&' : '?') + q;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(opts, q, pre) {
    const ctx = await browser.newContext(opts); const page = await ctx.newPage(); const errs = [];
    if (pre) await page.addInitScript(pre);
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    await page.goto(url(q));
    await page.waitForFunction(() => window.__uv4 && window.__uvt && window.__uvt.stats().frames > 5, null, { timeout: 120000 });
    return { ctx, page, errs };
  }
  const heroFig = (p) => p.waitForFunction(() => window.__uv4.hero.model && window.__uv4.hero.model.userData.figure, null, { timeout: 120000 }).then((h) => h.jsonValue());
  const LS = (p, k) => p.evaluate((k) => localStorage.getItem(k), k);

  // ---------- Desktop ----------
  let { ctx, page: p, errs } = await open({ viewport: { width: 1440, height: 900 } }, 'test=1');
  await T(800);
  check(await p.evaluate(() => !document.getElementById('select').hidden && !window.__uvt.input.enabled), 'Desktop: Figurwahl sichtbar, Spielsteuerung gesperrt');
  const names = await p.evaluate(() => [...document.querySelectorAll('#select [data-fig] h3')].map((x) => x.textContent));
  check(names.join('|') === 'Doris|Robin Hood|Simon|Christine Fee|Magic Eric|Maya', 'Desktop: sechs Startkarten (V6, Siva ausgeblendet): ' + names.join(', '));
  check(await p.evaluate(() => !/Holy C|Magic E\b/.test(document.body.innerText) && !/Holy C/.test(document.documentElement.outerHTML.replace(/<script[\s\S]*?<\/script>/g, ''))), 'Desktop: „Holy C.“ erscheint nirgends');
  check(await p.evaluate(() => document.querySelectorAll('#select .sel-art svg').length === 6), 'Desktop: Vorschaubild je Karte');
  check(await p.evaluate(() => { const b = document.querySelector('#select .sel-box').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; }), 'Desktop: Auswahl passt in den Bildschirm');
  check(await p.evaluate(() => document.getElementById('banner').textContent === 'Prototyp V6'), 'Banner „Prototyp V6“');
  await p.screenshot({ path: SHOTS + 'desktop-figurwahl.png' });
  const foc = (f) => p.evaluate((f) => document.activeElement && document.activeElement.dataset.fig === f, f);
  await p.keyboard.press('ArrowRight'); await T(150);
  check(await foc('robinhood'), 'Pfeil rechts: Fokus auf Robin Hood (Start bei Doris)');
  await p.keyboard.press('ArrowRight'); await T(150);
  check(await foc('simon'), 'Pfeil rechts: Fokus auf Simon');
  for (let i = 0; i < 4; i++) { await p.keyboard.press('ArrowRight'); await T(100); }
  check(await foc('doris'), 'Pfeile laufen im Kreis (wieder Doris)');
  for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowLeft'); await T(100); }
  check(await foc('christine'), 'Pfeil links ×3: Christine Fee (sechs Karten)');
  // V6: Tippen/Klick zeigt die 3D-Vorschau, „Mit dieser Figur starten“ bestätigt (Enter bestätigt direkt)
  await p.keyboard.press('Enter'); await T(500);
  check(await p.evaluate(() => document.getElementById('select').hidden && window.__uvt.input.enabled), 'Enter wählt, Auswahl schließt, Steuerung frei');
  check((await LS(p, 'universal-character-1')) === 'christine' && (await LS(p, 'universal-v2-figur')) === null, 'Gespeichert: universal-character-1 = christine, „holyc“ wird nirgends geschrieben');
  check((await heroFig(p)) === 'christine', 'Figur im Spiel: christine');
  check(await p.evaluate(() => window.__uworld.chakraFigure() === 'christine'), 'Gespräche/Chakren bekommen die Kennung christine');
  await p.screenshot({ path: SHOTS + 'desktop-christine-im-spiel.png' });
  // C öffnet das Menü mit Begleitern, Esc schließt
  await p.keyboard.press('KeyC'); await T(300);
  check(await p.evaluate(() => !document.getElementById('select').hidden && !document.querySelector('#select [data-menu]').hidden && !window.__uvt.input.enabled), 'Taste C: Figurwahl als Menü (mit Begleitern)');
  await p.screenshot({ path: SHOTS + 'desktop-figurwahl-menue.png' });
  await p.click('#select [data-comp="adler"]'); await F(p, 3);
  check((await LS(p, 'universal-companions-1')) === JSON.stringify({ pferd: true, adler: false }) && await p.evaluate(() => !window.__uv4.comp.eagle.group.visible), 'Adler ausgeschaltet: gespeichert, Adler unsichtbar');
  await p.keyboard.press('Escape'); await T(200);
  check(await p.evaluate(() => document.getElementById('select').hidden && window.__uvt.input.enabled), 'Esc schließt das Menü');
  check(await p.evaluate(() => [...document.querySelectorAll('.uvt-acts [data-v4]')].map((b) => b.textContent).join('|').startsWith('Figur|')), 'Knopf „Figur“ in der Aktionsleiste');
  // Neuladen: gespeicherte Figur, keine Auswahl
  await p.reload(); await p.waitForFunction(() => window.__uv4 && window.__uvt.stats().frames > 5, null, { timeout: 120000 });
  check(await p.evaluate(() => document.getElementById('select').hidden && window.__uvt.input.enabled), 'Neuladen: keine Auswahl mehr, Figur bleibt');
  check((await heroFig(p)) === 'christine', 'Neuladen: Figur christine geladen');
  // ?select öffnet die Auswahl erneut; Maus
  await p.goto(url('test=1&select=1')); await p.waitForFunction(() => window.__uv4 && window.__uvt.stats().frames > 5, null, { timeout: 120000 }); await T(300);
  check(await p.evaluate(() => !document.getElementById('select').hidden && document.querySelector('#select [data-fig="christine"]').getAttribute('aria-checked') === 'true'), '?select: Auswahl offen, aktuelle Figur markiert');
  await p.click('#select [data-fig="robinhood"]'); await T(400);
  check(await p.evaluate(() => !document.querySelector('#select .sel-vorschau').hidden && !document.getElementById('select').hidden), 'Mausklick: 3D-Vorschau, Auswahl bleibt offen');
  await p.waitForFunction(() => window.__uv4.char.vorschau.geladen, null, { timeout: 60000 }).catch(() => {});
  check(await p.evaluate(() => window.__uv4.char.vorschau.geladen && window.__uv4.char.vorschau.figur === 'robinhood'), 'Vorschau: Robin Hood geladen (' + await p.evaluate(() => window.__uv4.char.vorschau.quelle) + ')');
  await p.click('#select .sel-start'); await T(400);
  check((await LS(p, 'universal-character-1')) === 'robinhood' && (await heroFig(p)) === 'robinhood', 'Mausklick: Robin Hood bleibt spielbar (Figur geladen)');
  check(errs.length === 0, 'Desktop: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
  await ctx.close();

  // ---------- alte Auswahl (V3.2) wird abgebildet ----------
  ({ ctx, page: p, errs } = await open({ viewport: { width: 1280, height: 800 } }, 'test=1', () => { try { if (!sessionStorage.getItem('v4seed')) { sessionStorage.setItem('v4seed', '1'); localStorage.setItem('universal-v2-figur', 'holyc'); } } catch (_) { /* */ } }));
  check(await p.evaluate(() => document.getElementById('select').hidden), 'Alter Spielstand (holyc): keine neue Auswahl');
  check((await heroFig(p)) === 'christine', 'Alter Spielstand: holyc -> christine');
  check(await p.evaluate(() => !/Holy C/.test(document.body.innerText)), 'Alter Spielstand: kein „Holy C.“');
  await ctx.close();

  // ---------- Pferd: Kollision ----------
  ({ ctx, page: p, errs } = await open({ viewport: { width: 1280, height: 800 } }, 'test=1', () => { try { localStorage.setItem('universal-character-1', 'magiceric'); } catch (_) { /* */ } }));
  await heroFig(p);
  const col = await p.evaluate(() => { const c = window.__uvt.controller.colliders; return c.length ? { x: c[0].x, z: c[0].z, r: c[0].r } : null; });
  check(!!col, 'Erde hat feste Hindernisse');
  if (col) {
    const hd = await p.evaluate(({ x, z }) => { const k = window.__uvt, h = window.__uv4.comp.horse.group; k.controller.teleport(x + 12, z); h.position.set(x + 0.2, 0, z); return 0; }, col);
    await F(p, 4); // unter Last rendert die Software-Grafik nur ~1 Bild/s: auf Bilder warten statt auf Zeit
    const d1 = await p.evaluate(({ x, z }) => { const h = window.__uv4.comp.horse.group.position; return Math.hypot(h.x - x, h.z - z); }, col);
    check(d1 >= col.r + 0.8, `Pferd steckt nicht im Hindernis (Abstand ${d1.toFixed(2)} ≥ ${(col.r + 0.8).toFixed(2)})`);
    await p.evaluate(({ x, z }) => { const k = window.__uvt, c = window.__uv4.comp; k.controller.teleport(x + 6, z); c.horse.group.position.set(k.player.position.x + 1, 0, z); c.mount(); }, col);
    await T(300);
    await p.evaluate(({ x, z }) => { window.__uvt.player.position.set(x + 0.1, 0, z); }, col);
    await T(500);
    const d2 = await p.evaluate(({ x, z }) => { const q = window.__uvt.player.position; return { d: Math.hypot(q.x - x, q.z - z), riding: window.__uv4.comp.riding }; }, col);
    check(d2.riding && d2.d >= col.r + 0.85, `Beritten hält die Figur mehr Abstand (${d2.d.toFixed(2)} ≥ ${(col.r + 0.85).toFixed(2)})`);
    await p.screenshot({ path: SHOTS + 'desktop-reiten.png' });
    await p.keyboard.press('KeyR'); await T(300);
    check(await p.evaluate(() => !window.__uv4.comp.riding && window.__uvt.input.enabled), 'R: wieder abgestiegen');
  }
  check(errs.length === 0, 'Pferd: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
  await ctx.close();

  // ---------- Handy ----------
  ({ ctx, page: p, errs } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, 'test=1'));
  await T(800);
  check(await p.evaluate(() => !document.getElementById('select').hidden && document.documentElement.scrollWidth <= innerWidth), 'Handy: Auswahl sichtbar, kein seitliches Scrollen');
  check(await p.evaluate(() => [...document.querySelectorAll('#select [data-fig]')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 44; })), 'Handy: alle fünf Karten in der Breite im Bild (Liste scrollt senkrecht)');
  await p.screenshot({ path: SHOTS + 'mobile-figurwahl.png' });
  await p.tap('#select [data-fig="magiceric"]'); await T(500);
  await p.evaluate(() => document.querySelector('#select .sel-start').scrollIntoView({ block: 'nearest' })); await p.tap('#select .sel-start'); await T(500);
  check(await p.evaluate(() => document.getElementById('select').hidden) && (await heroFig(p)) === 'magiceric', 'Handy: Tippen zeigt die Vorschau, „Mit dieser Figur starten“ wählt Magic Eric');
  await p.screenshot({ path: SHOTS + 'mobile-im-spiel.png' });
  check(errs.length === 0, 'Handy: keine Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
  await ctx.close();

  await browser.close();
  console.log(`\n${nOk} OK, ${fails.length} FEHL`); if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(2); });
