#!/usr/bin/env node
// V8 · Browser-Test (lokal, nicht Teil der CI): Spielablauf mit Aufträgen, Elementkampf, Stufen, Zwischengegner, Bilanz,
// Erschöpfung/Rastplatz, Speichern unter universal-v8-*, keine externen Anfragen, Bildrate, Handy (lite, Touch, Joystick).
// Seite muss unter einem Unterpfad laufen wie auf GitHub Pages, z. B. http://127.0.0.1:8988/universal/
// Aufruf: URL=http://127.0.0.1:8988/universal/ SHOTS=./shots CHROME=/usr/bin/google-chrome node tests/v8/browser.test.cjs
'use strict';
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require(require('path').join(__dirname, '..', 'playwright', 'node_modules', 'playwright-core'))); }
const fs = require('fs'), path = require('path');
const URL0 = (process.env.URL || 'http://127.0.0.1:8988/universal/').replace(/index\.html$/, '');
const SHOTS = path.resolve(process.env.SHOTS || './shots'); fs.mkdirSync(SHOTS, { recursive: true });
const fehler = []; const werte = {};
const pruef = (name, ok, info = '') => { if (!ok) fehler.push(name + (info ? ' · ' + info : '')); console.log(`  ${ok ? '✔' : '✘'} ${name}${info ? ' · ' + info : ''}`); };
const STAERKER = { feuer: 'wasser', luft: 'feuer', erde: 'luft', wasser: 'erde' };

async function neueSeite(browser, opts) {
  const ctx = await browser.newContext(opts); const p = await ctx.newPage(); const seitenFehler = [], extern = [];
  // Branch v9: Die V10-Vorschau startet einmalig nach dem ersten Koloss; hier gilt sie als schon gesehen (eigener Test in tests/v9).
  await ctx.addInitScript(() => { try { localStorage.setItem('universal-v9-teaser', '1'); } catch (_) { /* */ } });
  p.on('pageerror', (e) => seitenFehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') seitenFehler.push(m.text()); });
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname)) { extern.push(u.href); return r.abort(); } return r.continue(); });
  return { ctx, p, seitenFehler, extern };
}
const z8 = (p) => p.evaluate(() => __v8.zustand());
const tp = (p, x, y, fx = 0, fy = 1) => p.evaluate(([x, y, fx, fy]) => __v7.teleport(x, y, fx, fy), [x, y, fx, fy]);
const warte = (p, ms) => p.waitForTimeout(ms);

/** Gegner besiegen: neben ihn stellen, mit dem besten eigenen Element wirken, bis er weg ist. */
async function besiege(p, id, elemente, { heilen = true, max = 40 } = {}) {
  for (let i = 0; i < max; i++) {
    const g = (await z8(p)).gegner.find((x) => x.id === id); if (!g || g.tot) return true;
    const best = elemente.includes(STAERKER[g.element]) ? STAERKER[g.element] : elemente[i % elemente.length];
    const ab = g.boss ? 2.2 : 1.3;
    await p.evaluate(([x, y, ab]) => { __v7.teleport(x - ab, y, 1, 0); }, [g.x, g.y, ab]);
    if (heilen) await p.evaluate(() => __v7.spiel.vollHeilen());
    const r = await p.evaluate((e) => __v7.wirke(e), best);
    await warte(p, r && r.ok ? 120 : 300);
  }
  return false;
}

async function desktop(browser) {
  console.log('\n== desktop 1280×720');
  const { p, seitenFehler, extern } = await neueSeite(browser, { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const shot = (n) => p.screenshot({ path: path.join(SHOTS, `desktop-${n}.png`) }).then(() => `desktop-${n}.png`);
  await p.goto(URL0 + '?test'); await p.waitForFunction(() => window.__v7 && window.__v8); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('universal-v8-')) localStorage.removeItem(k); });
  pruef('Banner „Prototyp V8“ (Branch v9: V9), noindex', await p.evaluate(() => /^Prototyp V[89]$/.test(document.getElementById('banner').textContent) && document.querySelector('meta[name="robots"]').content === 'noindex, nofollow'));
  pruef('Schrift Philosopher geladen', await p.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Philosopher' && f.status === 'loaded')));
  await p.locator('.v7-welt[data-welt="moderne"]').click(); await warte(p, 300);
  pruef('sechs Startkarten wie in V7', (await p.locator('.v7-karte').evaluateAll((l) => l.map((k) => k.dataset.figur))).join() === 'doris,robinhood,simon,christine,magiceric,maya');
  await p.locator('.v7-karte[data-figur="maya"]').click(); await p.locator('[data-a="los"]').click(); await warte(p, 600);
  // Einführung
  await p.evaluate(() => __v8.einfuehrung()); await warte(p, 300);
  pruef('Einführung offen und pausiert', (await z8(p)).offen === 'Einführung' && await p.evaluate(() => __v7.spiel.pausiert));
  console.log('    ' + await shot('1-einfuehrung'));
  await p.locator('[data-a="v8-los"]').click(); await warte(p, 200);
  pruef('Einführung geschlossen, Spiel läuft', (await z8(p)).offen === null && !(await p.evaluate(() => __v7.spiel.pausiert)));
  // Schritt 1: Elemente üben (Tasten 1–3)
  let z = await z8(p); pruef('Auftrag 1 aktiv (m-ueben), Zielzeile sichtbar', z.schritt === 'm-ueben' && await p.locator('.v8-ziel').isVisible());
  for (const k of ['Digit1', 'Digit2', 'Digit3']) { await p.keyboard.press(k); await warte(p, 350); }
  await warte(p, 900); z = await z8(p);
  pruef('Schritt „Elemente üben“ mit Tasten 1–3 erledigt', z.schritt === 'm-raetsel', z.schritt);
  console.log('    ' + await shot('2-auftrag-siva'));
  // Schritt 2: zwei Hindernisse
  for (let i = 0; i < 2; i++) {
    const o = await p.evaluate(() => __v7.zustand().objekte.find((o) => o.art === 'fels' && o.zustand === 'ganz'));
    await tp(p, o.x - 1.6, o.y, 1, 0); await warte(p, 1300); await p.evaluate(() => __v7.wirke('erde')); await warte(p, 300);
  }
  z = await z8(p); pruef('Schritt „Hindernisse“ erledigt, Ziel zeigt auf Gegner', z.schritt === 'm-wildlinge' && !!z.ziel, z.schritt);
  // Kampf: Schwäche-Treffer, Schadenszahlen
  const glut = z.gegner.find((g) => g.typ === 'glutling' && !g.tot);
  await tp(p, glut.x - 1.3, glut.y, 1, 0); await warte(p, 1000);
  const vor = (await p.evaluate(() => __v7.zustand().log.length));
  await p.evaluate(() => __v7.wirke('wasser')); await warte(p, 220);
  console.log('    ' + await shot('4-kampf'));
  const treffer = (await p.evaluate(() => __v7.zustand().log)).slice(vor).filter((e) => e.typ === 'gegner:getroffen');
  pruef('Wasser trifft Glutling stark (×2, Zahl sichtbar)', treffer.some((t) => t.art === 'stark' && t.schaden >= 4) /* V9: +Kombo-Bonus möglich, wenn kurz vorher Erde traf */ && (await z8(p)).zahlen > 0, JSON.stringify(treffer[0] || {}));
  // Gegner holt aus und trifft, wenn man stehen bleibt
  await p.evaluate(() => __v7.spiel.vollHeilen()); const l0 = (await z8(p)).leben;
  const nah = (await z8(p)).gegner.find((g) => !g.tot && !g.boss);
  await tp(p, nah.x - 0.8, nah.y, 1, 0); await warte(p, 200);
  let gesehenAusholen = false; for (let i = 0; i < 12; i++) { const g = (await z8(p)).gegner.find((x) => x.id === nah.id); if (g.zustand === 'ausholen') gesehenAusholen = true; await warte(p, 120); if ((await z8(p)).leben < l0) break; }
  z = await z8(p); pruef('Gegner jagt, holt sichtbar aus und trifft (Herz weg)', gesehenAusholen && z.leben < l0, `Herzen ${l0} → ${z.leben}`);
  // drei Gegner besiegen
  let besiegt = 0;
  for (let n = 0; n < 6 && (await z8(p)).schritt === 'm-wildlinge'; n++) {
    const s = (await p.evaluate(() => __v7.spiel.spieler)); const g = (await z8(p)).gegner.filter((g) => !g.tot && !g.boss).sort((a, b) => Math.hypot(a.x - s.x / 32, a.y - s.y / 32) - Math.hypot(b.x - s.x / 32, b.y - s.y / 32))[0];
    if (await besiege(p, g.id, ['erde', 'wasser', 'feuer', 'luft'])) besiegt++;
    await warte(p, 200);
  }
  await warte(p, 400); z = await z8(p);
  pruef('Schritt „Wildlinge vertreiben“ erledigt', z.schritt === 'm-funde' && z.statistik.besiegt >= 3, `${z.statistik.besiegt} besiegt, Stufe ${z.stufe}, ${z.ep} EP`);
  pruef('Stufe gestiegen durch EP', z.stufe >= 2, `Stufe ${z.stufe}`);
  // Stufen-Meldung (nächste Stufe gezielt auslösen, damit das Bild sie zeigt)
  const st0 = z.stufe; await p.evaluate(() => { const f = __v8.fort; const n = f.stufe; let need = 0; while (f.stufe === n && need < 500) { need += 5; __v8.ep(5); } });
  await warte(p, 350); z = await z8(p);
  pruef('Stufen-Meldung sichtbar, mehr Herzen/Kraft', z.stufe === st0 + 1 && await p.locator('.v8-meldung').isVisible(), `Stufe ${st0} → ${z.stufe}, Herzen ${z.maxLeben}`);
  console.log('    ' + await shot('5-stufe'));
  // Auftragsbuch (Q)
  await p.keyboard.press('KeyQ'); await warte(p, 250);
  pruef('Auftragsbuch mit Q offen', (await z8(p)).offen === 'Aufträge' && await p.locator('.v8-kasten li.jetzt').count() === 1);
  console.log('    ' + await shot('3-auftragsbuch'));
  await p.keyboard.press('KeyQ'); await warte(p, 200); pruef('Auftragsbuch mit Q zu', (await z8(p)).offen === null);
  // Funde
  const funde = await p.evaluate(() => __v7.spiel.welt.funde.filter((f) => !__v7.spiel.ent.istGefunden(f.id)).slice(0, 3).map((f) => ({ x: f.x / 32, y: f.y / 32 })));
  for (const f of funde) { await tp(p, f.x, f.y); await warte(p, 300); }
  await warte(p, 300); z = await z8(p); pruef('Schritt „Funde“ erledigt, Ziel Windmühle', z.schritt === 'm-muehle', z.schritt);
  // Ort → Boss
  const muehle = await p.evaluate(() => { const o = __v7.spiel.welt.orte.find((o) => o.id === 'muehle'); return { x: o.x / 32, y: o.y / 32 }; });
  await tp(p, muehle.x, muehle.y + 1); await warte(p, 1200); z = await z8(p);
  const boss = z.gegner.find((g) => g.boss);
  pruef('Windmühle erreicht → Sturmkoloss erscheint', z.schritt === 'm-boss' && boss && boss.typ === 'sturmkoloss', z.schritt);
  await tp(p, boss.x - 3, boss.y + 0.5, 1, 0); await warte(p, 1400);
  pruef('Boss-Balken sichtbar', await p.locator('.v8-boss').isVisible());
  console.log('    ' + await shot('6-boss'));
  const bossWeg = await besiege(p, boss.id, ['feuer', 'erde', 'wasser', 'luft'], { max: 80 });
  for (let i = 0; i < 25 && (await z8(p)).offen !== 'Bilanz'; i++) await warte(p, 200); // Bilanz kommt nach der Stufen-Meldung
  z = await z8(p);
  pruef('Sturmkoloss besiegt → Kette fertig, Bilanz offen', bossWeg && z.kette.fertig && z.offen === 'Bilanz', `offen=${z.offen}`);
  console.log('    ' + await shot('7-sieg-bilanz'));
  await p.locator('[data-a="weiter"]').click(); await warte(p, 200);
  // Erschöpfung und Rastplatz
  const cp = (await z8(p)).checkpoint; await p.evaluate(() => __v8.schaden(99)); await warte(p, 400);
  pruef('Erschöpft-Hinweis sichtbar', await p.locator('.v8-erschoepft').isVisible());
  console.log('    ' + await shot('8-erschoepft'));
  await warte(p, 1700); z = await z8(p);
  pruef('Zurück am Rastplatz mit vollen Herzen', z.leben === z.maxLeben && z.statistik.niederlagen >= 1, `Rastplatz ${cp}`);
  // Speichern: neuer Namensraum, nach Neuladen erhalten
  const keys = await p.evaluate(() => Object.keys(localStorage));
  pruef('Spielstand unter universal-v8-* (Branch v9: universal-v9-*)', ['v8', 'v9'].some((v) => keys.includes(`universal-${v}-spielstand`) && keys.includes(`universal-${v}-entdeckt`)) && !keys.includes('universal-v7-entdeckt'), keys.join(','));
  const vorher = await z8(p);
  await p.goto(URL0 + '?test&welt=moderne&figur=simon'); await p.waitForFunction(() => window.__v8 && __v8.zustand().welt); await warte(p, 500);
  z = await z8(p); pruef('Nach Neuladen: Stufe und fertige Kette erhalten (Figurwechsel behält Fortschritt)', z.stufe === vorher.stufe && z.kette.fertig, `Stufe ${z.stufe}`);
  // Antike-Kette beginnt mit Agora
  await p.goto(URL0 + '?test&welt=antike&figur=christine'); await p.waitForFunction(() => window.__v8 && __v8.zustand().welt); await warte(p, 600);
  z = await z8(p); pruef('Antike: eigene Kette (Agora zuerst), Christine nur Erde', z.schritt === 'a-agora' || z.schritt === 'a-wildlinge', z.schritt);
  // Christine (nur Erde) kann Gegner besiegen: kein Gegner ist unbesiegbar
  const g2 = z.gegner.find((g) => g.element === 'erde' && !g.boss);
  pruef('Erde gegen Brocken (gleiches Element): zäh, aber besiegbar', await besiege(p, g2.id, ['erde']));
  // Bildrate (lite=0, Desktop)
  await p.goto(URL0 + '?test&welt=moderne&figur=maya&lite=0'); await p.waitForFunction(() => window.__v8 && __v8.zustand().welt); await warte(p, 600);
  await p.keyboard.down('KeyD'); await warte(p, 2500); await p.keyboard.up('KeyD'); await warte(p, 2500);
  const m = await p.evaluate(() => ({ fps: __v7.zustand().fps, mess: __v7.zustand().messung, gegner: __v7.spiel.monster.length, w: document.getElementById('game').width }));
  werte.desktop = m;
  pruef('Desktop 1280×720: ≥ 30 fps (headless)', m.fps >= 30, `${m.fps} fps, Zeichnen Ø ${m.mess.mittelMs.toFixed(2)} ms, p95 ${m.mess.p95Ms.toFixed(2)} ms, ${m.gegner} Gegner, Leinwand ${m.w}px`);
  pruef('Desktop: keine Seitenfehler', seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef('Desktop: keine externen Anfragen', extern.length === 0, extern.slice(0, 3).join(' '));
}

async function iphone(browser) {
  console.log('\n== iPhone hoch 390×844 (DPR 3, Touch, ?lite=1)');
  const { ctx, p, seitenFehler, extern } = await neueSeite(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const shot = (n) => p.screenshot({ path: path.join(SHOTS, `iphone-${n}.png`) }).then(() => `iphone-${n}.png`);
  await p.goto(URL0 + '?test&lite=1&login-vorschau'); await p.waitForFunction(() => window.__v8); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('universal-v8-')) localStorage.removeItem(k); });
  await p.locator('.v7-welt[data-welt="antike"]').tap(); await warte(p, 300); await p.locator('.v7-karte[data-figur="doris"]').tap(); await p.locator('[data-a="los"]').tap(); await warte(p, 900);
  const cw = await p.evaluate(() => document.getElementById('game').width);
  pruef('lite=1: reduzierte Auflösung (Leinwand = CSS-Breite, DPR 1)', cw === 390, `${cw}px statt ${390 * 2}px`);
  console.log('    ' + await shot('1-spiel'));
  // Joystick
  const s0 = await p.evaluate(() => __v7.zustand().x);
  const b = await p.locator('.v7-flaeche').boundingBox(); const cx = b.x + 90, cy = b.y + b.height - 150; const cdp = await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
  for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + i * 8, y: cy }] }); await warte(p, 30); }
  await warte(p, 600);
  const stick = await p.locator('.v7-stick').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const s1 = await p.evaluate(() => __v7.zustand().x);
  pruef('Joystick bewegt die Figur', s1 > s0 + 0.5, `${s0.toFixed(1)} → ${s1.toFixed(1)}`);
  // Anmeldeknopf (nur Lagevorschau) überdeckt weder Joystick noch Zielzeile
  const rect = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; }, sel);
  const schneidet = (a, c) => a && c && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
  const login = await rect('#v6-login'); const ziel = await rect('.v8-ziel'); const mini = await rect('.v7-mini'); const wer = await rect('.v7-wer'); const acts = await rect('.uvt-acts'); const els = await rect('.v7-elemente');
  const stickZone = { x: 0, y: 844 / 2, w: 390 / 2, h: 844 / 2 };
  pruef('Anmeldeknopf nicht im Joystick-Bereich', !schneidet(login, stickZone) && !schneidet(login, stick && { x: stick.x, y: stick.y, w: stick.width, h: stick.height }), JSON.stringify(login));
  pruef('HUD überlappt nicht (Ziel, Karte, Figur, Knöpfe)', !schneidet(ziel, mini) && !schneidet(ziel, wer) && !schneidet(ziel, acts) && !schneidet(wer, acts) && !schneidet(mini, els), JSON.stringify({ ziel, mini, wer, acts }));
  // Element-Knopf antippen wirkt (Ereignis) → Kampf
  await p.evaluate(() => __v8.setzeSchritt(1)); await warte(p, 200);
  const g = (await z8(p)).gegner.find((x) => x.element === 'feuer' && !x.boss);
  // V9: Wildlinge stehen dichter (Lager); andere Wildlinge kurz beiseite, damit der Strahl den Feuer-Wildling trifft
  await p.evaluate((id) => { for (const m of __v7.spiel.monster) if (m.id !== id && !m.boss) { m.x += 8 * 32; m.heim = { x: m.x, y: m.y }; } }, g.id);
  await tp(p, g.x - 1.3, g.y, 1, 0); await warte(p, 900);
  const vor = await p.evaluate(() => __v7.zustand().log.length);
  await p.locator('.v7-el[data-element="wasser"]').tap(); await warte(p, 200);
  console.log('    ' + await shot('3-kampf'));
  const neu = (await p.evaluate(() => __v7.zustand().log)).slice(vor);
  pruef('Tippen auf Wasser-Knopf trifft stark', neu.some((e) => e.typ === 'gegner:getroffen' && e.art === 'stark'));
  await p.locator('.v8-ziel').tap(); await warte(p, 250);
  pruef('Zielzeile antippen öffnet Auftragsbuch', (await z8(p)).offen === 'Aufträge');
  console.log('    ' + await shot('2-auftragsbuch'));
  await p.locator('.v8-x').tap(); await warte(p, 200);
  await p.evaluate(() => __v8.setzeSchritt(5)); await warte(p, 300);
  const bo = (await z8(p)).gegner.find((x) => x.boss); await tp(p, bo.x - 3, bo.y + 0.5, 1, 0); await warte(p, 1500);
  console.log('    ' + await shot('4-boss'));
  await p.evaluate(() => { __v7.teleport(40.5, 27.5); }); await warte(p, 3500);
  const m = await p.evaluate(() => ({ fps: __v7.zustand().fps, mess: __v7.zustand().messung }));
  werte.iphone = m; pruef('iPhone lite: Bildzeit gemessen', m.mess.mittelMs > 0, `${m.fps} fps, Zeichnen Ø ${m.mess.mittelMs.toFixed(2)} ms, p95 ${m.mess.p95Ms.toFixed(2)} ms`);
  pruef('iPhone: keine Seitenfehler', seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef('iPhone: keine externen Anfragen', extern.length === 0, extern.slice(0, 3).join(' '));
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] });
  try { await desktop(browser); await iphone(browser); } catch (e) { fehler.push('Abbruch: ' + e.message); console.error(e); }
  await browser.close();
  fs.writeFileSync(path.join(SHOTS, 'messwerte.json'), JSON.stringify(werte, null, 2));
  console.log(`\nV8-BROWSER: ${fehler.length ? fehler.length + ' Fehler' : 'alles grün'}`); if (fehler.length) { for (const f of fehler) console.log('  - ' + f); process.exit(1); }
})();
