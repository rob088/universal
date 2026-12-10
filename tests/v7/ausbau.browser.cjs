#!/usr/bin/env node
// V7-Ausbau · Browser-Test (lokal, nicht Teil der CI): größere Welten, Entdecken mit Zähler, Mini- und Übersichtskarte,
// Chat mit Schnellsätzen, Emotes und Freitext (gefiltert, nur Text), Gruppe folgt, Katze folgt Maya.
// Desktop 1280×720, iPhone hoch 390×844 und quer 844×390 (DPR 3, Touch). Bildschirmfotos nach SHOTS.
// Aufruf: URL=http://127.0.0.1:8979/ SHOTS=./shots/ausbau CHROME=/usr/bin/google-chrome node tests/v7/ausbau.browser.cjs
'use strict';
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require(require('path').join(__dirname, '..', 'playwright', 'node_modules', 'playwright-core'))); }
const fs = require('fs'), path = require('path');
const URL0 = (process.env.URL || 'http://127.0.0.1:8979/').replace(/index\.html$/, '');
const SHOTS = path.resolve(process.env.SHOTS || './shots/ausbau'); fs.mkdirSync(SHOTS, { recursive: true });
const j = (...p) => p.join('');
const ergebnisse = []; const fehler = [];
const pruef = (name, ok, info = '') => { ergebnisse.push({ name, ok: !!ok, info }); if (!ok) fehler.push(name + (info ? ' · ' + info : '')); console.log(`  ${ok ? '✔' : '✘'} ${name}${info ? ' · ' + info : ''}`); };
const GERAETE = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  'iphone-hoch': { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  'iphone-quer': { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

async function lauf(browser, g) {
  const mobil = g !== 'desktop';
  const ctx = await browser.newContext(GERAETE[g]); const p = await ctx.newPage(); const seitenFehler = [], extern = [];
  p.on('pageerror', (e) => seitenFehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') seitenFehler.push(m.text()); });
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname)) { extern.push(u.href); return r.abort(); } return r.continue(); });
  const shot = async (n) => { const f = path.join(SHOTS, `${g}-${n}.png`); await p.screenshot({ path: f }); return path.basename(f); };
  const z = () => p.evaluate(() => __v7.zustand());
  const tp = (x, y, fx = 0, fy = 1) => p.evaluate(([x, y, fx, fy]) => __v7.teleport(x, y, fx, fy), [x, y, fx, fy]);
  console.log(`\n== ${g}`);
  await p.goto(URL0 + '?test&welt=moderne&figur=doris'); await p.waitForFunction(() => window.__v7 && __v7.zustand().welt); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => __v7.entdeckenZuruecksetzen()); await p.waitForTimeout(300);
  let s = await z();
  pruef(`${g}: Welt größer (mind. 112×66; V9: 224×132)`, s.welt_groesse.w >= 112 && s.welt_groesse.h >= 66, `${s.welt_groesse.w}×${s.welt_groesse.h}`);
  pruef(`${g}: Zähler sichtbar`, /Orte \d+\/(15|20) · Funde \d+\/(15|31)/.test(await p.locator('.v7-zaehler').innerText()), await p.locator('.v7-zaehler').innerText());
  // Entdecken: Leuchtturm im neuen Osten, Fund an der Landzunge
  await tp(104.5, 43.6); await p.waitForTimeout(250);
  s = await z(); const toast = await p.locator('.v7-toast').innerText().catch(() => '');
  pruef(`${g}: Ort entdeckt (Leuchtturm)`, s.zaehler.orte >= 1 && /Entdeckt: Leuchtturm/.test(toast), toast);
  await tp(108.5, 46.6); await p.waitForTimeout(250); s = await z();
  pruef(`${g}: Fund eingesammelt (Muschel)`, s.zaehler.funde === 1, JSON.stringify(s.zaehler));
  await tp(106, 41.5, -1, 0); await p.waitForTimeout(500);
  pruef(`${g}: Bild Leuchtturm`, true, await shot('1-osten-leuchtturm'));
  await tp(92, 17.4, -1, 0); await p.waitForTimeout(600); pruef(`${g}: Bild Mühle und Felder`, true, await shot('2-muehle-felder'));
  // Karte
  if (mobil) await p.locator('.v7-mini').tap(); else await p.keyboard.press('KeyM');
  await p.waitForTimeout(400); s = await z();
  pruef(`${g}: Übersichtskarte offen`, s.karte, await shot('3-karte'));
  if (mobil) await p.locator('.v7-karte-x').tap(); else await p.keyboard.press('KeyM');
  await p.waitForTimeout(200); pruef(`${g}: Karte zu`, !(await z()).karte);
  // Chat mit Robin Hood: hinlaufen (teleport), Reden-Knopf bzw. Taste E
  const nahe = async (art) => { await p.evaluate((art) => { const f = __v7.spiel.figurenNpc.find((f) => f.art === art); f.warte = 99; f.ziel = null; __v7.teleport(f.x / 32 - 1.1, f.y / 32, 1, 0); }, art); await p.waitForTimeout(250); };
  await nahe('robinhood');
  if (mobil) await p.locator('.v7-reden').tap(); else await p.keyboard.press('KeyE');
  await p.waitForTimeout(250); s = await z();
  pruef(`${g}: Chat offen mit Robin Hood`, s.chat.offen && s.chat.partner === 'robinhood', JSON.stringify(s.chat.partner));
  const klick = async (sel) => { if (mobil) await p.locator(sel).tap(); else await p.locator(sel).click(); };
  await klick('[data-phrase="hallo"]'); await p.waitForTimeout(800);
  await klick('[data-phrase="erkunden"]'); await p.waitForTimeout(800); s = await z();
  pruef(`${g}: „Lass uns zusammen erkunden!“ → Robin Hood in der Gruppe`, s.gruppe.includes('robinhood'), s.gruppe.join());
  const npcTexte = s.chat.verlauf.filter((v) => v.wer !== 'spieler').map((v) => v.text);
  pruef(`${g}: Antworten nur aus festen Sätzen`, npcTexte.length === 2 && npcTexte.every((t) => ['Hallo!', 'Hi, schön dich zu sehen!', 'Hallo, da bist du ja!', 'Gern, ich komme mit!', 'Super, los geht’s!'].includes(t)), npcTexte.join(' | '));
  // Freitext mit Sperrname und HTML
  const roh = 'Hallo ' + j('Lev', 'ent') + ' <b>fett</b> ' + 'x'.repeat(150);
  if (mobil) await p.locator('.v7-chat-form input').tap(); else await p.locator('.v7-chat-form input').click();
  await p.locator('.v7-chat-form input').fill(roh);
  const laenge = await p.locator('.v7-chat-form input').evaluate((i) => i.value.length);
  pruef(`${g}: Eingabe auf 120 Zeichen begrenzt`, laenge === 120, String(laenge));
  await p.locator('.v7-chat-form input').press('Enter'); await p.waitForTimeout(150);
  s = await z(); const ich = s.chat.verlauf.filter((v) => v.wer === 'spieler').pop();
  pruef(`${g}: Freitext gefiltert (***), max. 120`, ich && ich.text.includes('***') && !ich.text.includes(j('Lev', 'ent')) && Array.from(ich.text).length <= 120, ich && ich.text.slice(0, 40));
  pruef(`${g}: Sprechblase über eigener Figur zeigt den Text`, s.blasen.some((b) => b.wer === 'spieler' && b.text === ich.text));
  const logHtml = await p.locator('.v7-chat-log').innerHTML();
  pruef(`${g}: HTML bleibt reiner Text (kein <b> im Verlauf)`, logHtml.includes('&lt;b&gt;fett&lt;/b&gt;') && !/<b>fett/.test(logHtml));
  pruef(`${g}: Eingabefeld ≥ 16 px (kein Zoom am iPhone)`, (await p.locator('.v7-chat-form input').evaluate((i) => parseFloat(getComputedStyle(i).fontSize))) >= 16);
  await p.waitForTimeout(700); s = await z();
  pruef(`${g}: Figur antwortet mit Sprechblase`, s.blasen.some((b) => b.wer === 'robinhood' && b.text));
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(150);
  const box = await p.locator('.v7-chat').boundingBox(); const vp = GERAETE[g].viewport;
  pruef(`${g}: Chat-Fenster ganz im Bild`, box && box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width + 1 && box.y + box.height <= vp.height + 1, box && `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}×${Math.round(box.height)}`);
  pruef(`${g}: Bild Chat mit Sprechblasen`, true, await shot('4-chat-blasen'));
  await klick('[data-emote="herz"]'); await p.waitForTimeout(700); s = await z();
  pruef(`${g}: Emote als Blase (Herz)`, s.blasen.some((b) => b.wer === 'robinhood' && b.emote === 'herz') && s.blasen.some((b) => b.wer === 'spieler' && b.emote === 'herz'), await shot('5-chat-emote'));
  // zweite Figur dazu: Simon
  await klick('.v7-chat-x'); await p.waitForTimeout(150);
  await nahe('simon'); await p.evaluate(() => { __v7.chatAuf('simon'); __v7.phrase('erkunden'); }); await p.waitForTimeout(700); await p.evaluate(() => __v7.chatZu());
  s = await z(); pruef(`${g}: Gruppe Siva, Robin Hood, Simon`, ['siva', 'robinhood', 'simon'].every((a) => s.gruppe.includes(a)), s.gruppe.join());
  // laufen: Gruppe folgt
  await tp(40.5, 24.8, 1, 0); await p.waitForTimeout(400);
  if (mobil) { const cdp = await ctx.newCDPSession(p); const cx = 90, cy = vp.height - 120; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + i * 9, y: cy }] }); await p.waitForTimeout(25); } await p.waitForTimeout(1900); await shot('6-gruppe-laeuft'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await p.keyboard.down('KeyD'); await p.waitForTimeout(2100); await shot('6-gruppe-laeuft'); await p.keyboard.up('KeyD'); }
  await p.waitForTimeout(900); s = await z();
  const abst = s.figuren.filter((f) => s.gruppe.includes(f.art)).map((f) => Math.hypot(f.x - s.x, f.y - s.y));
  pruef(`${g}: Gruppe folgt (alle ≤ 6 Kacheln)`, s.x > 43 && abst.length === 3 && abst.every((d) => d <= 6), `x ${s.x.toFixed(1)}, Abstände ${abst.map((d) => d.toFixed(1)).join('/')}`);
  pruef(`${g}: Gruppe im HUD`, (await p.locator('.v7-gruppe-chip').allInnerTexts()).join() === 'Siva,Robin Hood,Simon');
  await p.evaluate(() => { __v7.chatAuf('simon'); __v7.phrase('warte'); }); await p.waitForTimeout(200); await p.evaluate(() => __v7.chatZu()); s = await z();
  pruef(`${g}: „Warte hier“ → Simon bleibt`, !s.gruppe.includes('simon'));
  s = await z(); pruef(`${g}: Bildzeit (große Welt)`, s.messung.mittelMs > 0 && s.messung.p95Ms < 8, `Ø ${s.messung.mittelMs.toFixed(2)} ms, p95 ${s.messung.p95Ms.toFixed(2)} ms, ${s.fps} fps (headless)`);
  // Antike mit Maya: Katze folgt, Theater
  await p.goto(URL0 + '?test&welt=antike&figur=maya'); await p.waitForFunction(() => window.__v7 && __v7.zustand().welt); await p.evaluate(() => document.fonts.ready);
  await tp(89, 16.4, 0, -1); await p.waitForTimeout(300);
  if (mobil) { /* kurz laufen lassen */ } else { await p.keyboard.down('KeyA'); await p.waitForTimeout(700); await p.keyboard.up('KeyA'); }
  await p.waitForTimeout(700); s = await z();
  pruef(`${g}: Antike: Theater entdeckt`, s.zaehler.orte >= 1, JSON.stringify(s.zaehler));
  pruef(`${g}: Bild Antike Theater`, true, await shot('7-antike-theater'));
  await tp(101, 33.5, 1, 0); await p.waitForTimeout(500); pruef(`${g}: Bild Antike Ruinen`, true, await shot('8-antike-ruinen'));
  pruef(`${g}: keine Seitenfehler`, seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef(`${g}: keine externen Anfragen`, extern.length === 0, extern.slice(0, 3).join(' | '));
  await ctx.close();
}

// Unterpfad wie bei Pages unter /universal/v7/ (optional: SUB_URL=http://127.0.0.1:8980/universal/v7/)
async function subpfad(browser, url) {
  console.log('\n== Unterpfad ' + url);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const err = [], fehlt = [];
  p.on('pageerror', (e) => err.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) fehlt.push(r.status() + ' ' + r.url()); });
  await p.goto(url); await p.waitForSelector('.v7-welt'); await p.waitForTimeout(1500);
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await new Promise((ok) => setTimeout(ok, 800)); return { scope: r && r.scope, caches: await caches.keys() }; });
  pruef('Unterpfad: Seite lädt ohne Fehler und ohne 404', err.length === 0 && fehlt.length === 0, [...err, ...fehlt].slice(0, 3).join(' | '));
  pruef('Unterpfad: Service Worker nur für /universal/v7/', !!sw.scope && new URL(sw.scope).pathname === new URL(url).pathname, sw.scope);
  pruef('Unterpfad: nur V7-Cache', sw.caches.length > 0 && sw.caches.every((k) => k.startsWith('universal-v7-')), sw.caches.join());
  await p.locator('.v7-welt[data-welt="antike"]').click(); await p.locator('.v7-karte[data-figur="simon"]').click(); await p.locator('[data-a="los"]').click(); await p.waitForTimeout(800);
  pruef('Unterpfad: Spiel startet', await p.locator('.v7-hud').isVisible());
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try { for (const g of Object.keys(GERAETE)) await lauf(browser, g); if (process.env.SUB_URL) await subpfad(browser, process.env.SUB_URL); } finally { await browser.close(); }
  fs.writeFileSync(path.join(SHOTS, 'ergebnis.json'), JSON.stringify(ergebnisse, null, 2));
  console.log(fehler.length ? `\nAUSBAU-TEST: ${fehler.length} Fehler` : `\nAUSBAU-TEST: alle ${ergebnisse.length} Prüfungen grün`);
  process.exit(fehler.length ? 1 : 0);
})();
