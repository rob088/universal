#!/usr/bin/env node
// V7 · Browser-Test (lokal, nicht Teil der CI). Desktop 1280×720 und iPhone quer 844×390 (DPR 3, Touch).
// Prüft: keine Seitenfehler, keine externen Anfragen, Schrift Philosopher geladen, Weltwahl → Figurwahl → Welt,
// jedes Element wirkt (Ereignis element:gebaendigt + Wirkung in der Welt), Sprechblase mit vorhandenem Dialog, Bildzeit.
// Aufruf: URL=http://127.0.0.1:8979/ SHOTS=./shots/ CHROME=/usr/bin/google-chrome node tests/v7/browser.test.cjs
'use strict';
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require(require('path').join(__dirname, '..', 'playwright', 'node_modules', 'playwright-core'))); }
const fs = require('fs'), path = require('path');
const URL0 = (process.env.URL || 'http://127.0.0.1:8979/').replace(/index\.html$/, '');
const SHOTS = path.resolve(process.env.SHOTS || './shots'); fs.mkdirSync(SHOTS, { recursive: true });
const ZIEL = { erde: 'fels', wasser: 'feuer', feuer: 'dornen', luft: 'laub' };
const WIRK = { erde: 'zerbrochen', wasser: 'geloescht', feuer: 'verbrannt', luft: 'verweht' };
const ergebnisse = []; const fehler = [];
const pruef = (name, ok, info = '') => { ergebnisse.push({ name, ok, info }); if (!ok) fehler.push(name + (info ? ' · ' + info : '')); console.log(`  ${ok ? '✔' : '✘'} ${name}${info ? ' · ' + info : ''}`); };

async function lauf(browser, geraet) {
  const mobil = geraet === 'iphone';
  const ctx = await browser.newContext(mobil ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const seitenFehler = [], extern = [];
  p.on('pageerror', (e) => seitenFehler.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') seitenFehler.push(m.text()); });
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname)) { extern.push(u.href); return r.abort(); } return r.continue(); });
  const shot = async (n) => { const f = path.join(SHOTS, `${geraet}-${n}.png`); await p.screenshot({ path: f }); return f; };
  console.log(`\n== ${geraet}`);
  await p.goto(URL0 + '?test'); await p.waitForFunction(() => window.__v7); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  pruef(`${geraet}: Schrift Philosopher geladen`, await p.evaluate(() => document.fonts.check('700 16px Philosopher') && [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Philosopher' && f.status === 'loaded')));
  pruef(`${geraet}: Menü-Schrift Philosopher`, /Philosopher/.test(await p.evaluate(() => getComputedStyle(document.querySelector('.v7-held')).fontFamily)));
  pruef(`${geraet}: Weltwahl zeigt Moderne und Antike`, (await p.locator('.v7-welt').count()) === 2);
  await shot('1-weltwahl');
  await p.locator('.v7-welt[data-welt="moderne"]').click(); await p.waitForTimeout(400);
  const karten = await p.locator('.v7-karte').evaluateAll((l) => l.map((k) => k.dataset.figur));
  pruef(`${geraet}: sechs Startkarten`, karten.join() === 'doris,robinhood,simon,christine,magiceric,maya', karten.join());
  await p.locator('.v7-karte[data-figur="maya"]').click(); await p.waitForTimeout(200);
  await shot('2-figurwahl');
  await p.locator('[data-a="los"]').click(); await p.waitForTimeout(700);
  let z = await p.evaluate(() => __v7.zustand());
  pruef(`${geraet}: Spiel läuft (Moderne, Maya)`, z.welt === 'moderne' && z.figur === 'maya');
  pruef(`${geraet}: vier Element-Knöpfe für Maya`, z.elementKnoepfe.join() === 'erde,wasser,feuer,luft');
  pruef(`${geraet}: HUD-Schrift Philosopher`, /Philosopher/.test(await p.evaluate(() => getComputedStyle(document.querySelector('.v7-wer b')).fontFamily)));
  // Laufen: Tastatur (Desktop) oder Joystick (Handy)
  const x0 = z.x;
  if (mobil) { const s = p.locator('.v7-flaeche'); const b = await s.boundingBox(); const cx = b.x + 120, cy = b.y + b.height - 110;
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
    for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + i * 8, y: cy }] }); await p.waitForTimeout(30); }
    await p.waitForTimeout(500); await shot('3-joystick');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else { await p.keyboard.down('KeyD'); await p.waitForTimeout(600); await p.keyboard.up('KeyD'); }
  z = await p.evaluate(() => __v7.zustand());
  pruef(`${geraet}: Figur läuft nach rechts`, z.x > x0 + 0.5, `${x0.toFixed(1)} → ${z.x.toFixed(1)}`);
  for (const el of ['erde', 'wasser', 'feuer', 'luft']) {
    await p.waitForTimeout(1300);
    const vorher = (await p.evaluate(() => __v7.zustand())).log.length;
    const r = await p.evaluate(({ el, art }) => { const o = __v7.zustand().objekte.find((o) => o.art === art && o.zustand === 'ganz'); if (!o) return { ok: false, grund: 'kein ' + art };
      __v7.teleport(o.x - (el === 'erde' ? 1.6 : 2.2), o.y, 1, 0); return __v7.wirke(el); }, { el, art: ZIEL[el] });
    if (mobil) { /* Knopf wirkt auch per Tipp: nach dem Wirken über die Hooks noch einmal antippen (Abklingzeit → abgelehnt, kein Fehler) */ await p.locator(`.v7-el[data-element="${el}"]`).tap(); }
    await p.waitForTimeout(el === 'wasser' ? 260 : 160);
    const f = await shot(`4-element-${el}`);
    await p.waitForTimeout(500);
    const neu = (await p.evaluate(() => __v7.zustand())).log.slice(vorher);
    const ev = neu.find((e) => e.typ === 'element:gebaendigt' && e.element === el && e.figur === 'maya');
    const welt = neu.find((e) => e.typ === 'welt:' + WIRK[el]);
    pruef(`${geraet}: ${el} wirkt (Ereignis + ${WIRK[el]})`, !!(r && r.ok && ev && welt), path.basename(f));
  }
  // Sprechblase: Kapitän (vorhandener Dialog)
  await p.evaluate(() => { const n = __v7.spiel.dialogNpc.find((n) => n.art === 'kapitaen'); __v7.teleport(n.x / 32, n.y / 32 - 1.2, 0, 1); });
  await p.waitForTimeout(300); await p.evaluate(() => __v7.sprich()); await p.waitForTimeout(1600);
  const blase = await p.evaluate(() => ({ offen: __v7.zustand().blase, text: (document.querySelector('.v7-blase') || {}).innerText || '', schrift: getComputedStyle(document.querySelector('.v7-blase-text')).fontFamily }));
  pruef(`${geraet}: Sprechblase Kapitän offen, Schrift Philosopher`, blase.offen && /Kapitän/.test(blase.text) && /Philosopher/.test(blase.schrift));
  await shot('5-sprechblase');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // Bildzeit: 3 s laufen lassen
  await p.evaluate(() => { __v7.teleport(40.5, 27.5); }); await p.waitForTimeout(3000);
  z = await p.evaluate(() => __v7.zustand());
  pruef(`${geraet}: Bildzeit gemessen`, z.messung.mittelMs > 0, `Zeichnen Ø ${z.messung.mittelMs.toFixed(2)} ms, p95 ${z.messung.p95Ms.toFixed(2)} ms, ${z.fps} fps (headless)`);
  // Antike
  await p.goto(URL0 + '?test&welt=antike&figur=simon'); await p.waitForFunction(() => window.__v7); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  z = await p.evaluate(() => __v7.zustand());
  pruef(`${geraet}: Antike mit Simon, nur Luft und Feuer`, z.welt === 'antike' && z.elementKnoepfe.join() === 'luft,feuer');
  const abgelehnt = await p.evaluate(() => __v7.wirke('wasser'));
  pruef(`${geraet}: fremdes Element wird abgelehnt`, abgelehnt && abgelehnt.ok === false);
  await shot('6-antike-simon');
  pruef(`${geraet}: keine Seitenfehler`, seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef(`${geraet}: keine externen Anfragen`, extern.length === 0, extern.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try { await lauf(browser, 'desktop'); await lauf(browser, 'iphone'); } finally { await browser.close(); }
  fs.writeFileSync(path.join(SHOTS, 'ergebnis.json'), JSON.stringify(ergebnisse, null, 2));
  console.log(fehler.length ? `\nBROWSER-TEST: ${fehler.length} Fehler` : `\nBROWSER-TEST: alle ${ergebnisse.length} Prüfungen grün`);
  process.exit(fehler.length ? 1 : 0);
})();
