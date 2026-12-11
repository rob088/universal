#!/usr/bin/env node
// V9 · Browser-Test (lokal, nicht Teil der CI): große Welt mit Nebel und Schnellreise, Sammeln, Bauen, Epochen-Aufstieg, Helfer und Befehle,
// Händler begleiten, Verteidigungswelle, Kampf (Ausweichen, Kombos, Fernkampf, Heiler), V10-Vorschau, Speichern unter universal-v9-*,
// Übernahme des V8-Fortschritts, keine externen Anfragen, Bildrate; Handy (lite, Touch) mit Siedlung, Befehlen und Vorschau.
// Seite muss unter einem Unterpfad laufen wie auf GitHub Pages, z. B. http://127.0.0.1:8989/universal/
// Aufruf: URL=http://127.0.0.1:8989/universal/ SHOTS=./shots CHROME=/usr/bin/google-chrome node tests/v9/browser.test.cjs
'use strict';
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require(require('path').join(__dirname, '..', 'playwright', 'node_modules', 'playwright-core'))); }
const fs = require('fs'), path = require('path');
const L = require('../blocked-lists');
const URL0 = (process.env.URL || 'http://127.0.0.1:8989/universal/').replace(/index\.html$/, '');
const SHOTS = path.resolve(process.env.SHOTS || './shots'); fs.mkdirSync(SHOTS, { recursive: true });
const fehler = [];
const pruef = (name, ok, info = '') => { if (!ok) fehler.push(name + (info ? ' · ' + info : '')); console.log(`  ${ok ? '✔' : '✘'} ${name}${info ? ' · ' + info : ''}`); };
const TEASER = L.teaserText;

async function neueSeite(browser, opts) {
  const ctx = await browser.newContext(opts); const p = await ctx.newPage(); const seitenFehler = [], extern = [];
  p.on('pageerror', (e) => seitenFehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') seitenFehler.push(m.text()); });
  await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname)) { extern.push(u.href); return r.abort(); } return r.continue(); });
  return { ctx, p, seitenFehler, extern };
}
const z9 = (p) => p.evaluate(() => __v9.zustand());
const tp = (p, x, y, fx = 0, fy = 1) => p.evaluate(([x, y, fx, fy]) => __v7.teleport(x, y, fx, fy), [x, y, fx, fy]);
const warte = (p, ms) => p.waitForTimeout(ms);
const logHat = (p, typ, ab = 0) => p.evaluate(([t, a]) => __v7.spiel.log.slice(a).some((e) => e.typ === t), [typ, ab]);
const logLen = (p) => p.evaluate(() => __v7.spiel.log.length);
const bild = async (p, name) => { await p.screenshot({ path: path.join(SHOTS, name) }); return name; };
async function warteAuf(p, fn, arg, ms = 8000) { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } }
async function start(p, q = '') {
  await p.goto(URL0 + '?test&welt=moderne&figur=maya' + q); await p.waitForFunction(() => window.__v9 && window.__v8 && __v8.zustand().welt); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { __v8.zuruecksetzen(); __v9.zuruecksetzen(); __v8.tafelZu(); }); await warte(p, 300);
}
async function naechsteQuelle(p, art, x, y) { return p.evaluate(([art, x, y]) => { let b = null, bd = 1e9; for (const o of __v7.zustand().objekte) if (o.art === art && o.zustand !== 'leer' && o.zustand !== 'weg') { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; b = o; } } return b; }, [art, x, y]); }

async function desktop(browser) {
  console.log('\n== desktop 1280×720');
  const { ctx, p, seitenFehler, extern } = await neueSeite(browser, { viewport: { width: 1280, height: 720 } });
  await start(p);
  let s = await z9(p); const g = await p.evaluate(() => __v7.zustand().welt_groesse);
  pruef('Große Welt: 224×132 Kacheln (4× V8)', g.w * g.h >= 4 * 112 * 66, `${g.w}×${g.h}`);
  pruef('Start in der Heimat, Nebel fast überall', s.region === 'heimat' && s.nebelAnteil < 0.15, `${(s.nebelAnteil * 100).toFixed(1)} %`);
  pruef('Aufbau-Kette beginnt: Siedlungsland erkunden', s.schritt === 'b-erkunden');
  pruef('HUD: Rohstoff-Leiste, blaue Aufbau-Zeile, Aktionsknöpfe', await p.locator('.v9-res').isVisible() && await p.locator('.v9-ziel').isVisible() && await p.locator('.v9-aktionen .v9-akt').count() === 4);
  // ---------- Erkunden, Regionen, Nebel, Reisesteine ----------
  let l0 = await logLen(p);
  for (const [x, y] of [[100, 24], [118, 24], [134, 26], [140, 36]]) { await tp(p, x, y); await warte(p, 450); }
  s = await z9(p);
  pruef('Region Siedlungstal entdeckt (Ereignis v9:region)', s.region === 'siedlung' && await logHat(p, 'v9:region', l0));
  pruef('Aufbau: Erkunden abgehakt → Holz sammeln', s.schritt === 'b-holz', s.schritt);
  await tp(p, 143.5, 35.2); await warte(p, 600);
  pruef('Reisestein Siedlungstal aktiviert', await logHat(p, 'v9:reisestein', l0));
  const n1 = (await z9(p)).nebelAnteil; pruef('Nebel lichtet sich beim Erkunden', n1 > s.nebelAnteil * 0.99 && n1 > 0.03, `${(n1 * 100).toFixed(1)} %`);
  // weitere Regionen kurz besuchen (Karte), dann zurück
  for (const [x, y] of [[196, 30], [199.5, 16], [190, 90], [140, 90], [60, 92]]) { await tp(p, x, y); await warte(p, 400); }
  s = await z9(p); pruef('Vier neue Regionen erreichbar (Gebirge, Süden)', ['siedlung'].length && (await p.evaluate(() => __v9.reich.regionBekannt('berge') && __v9.reich.regionBekannt('suedost') && __v9.reich.regionBekannt('suedwest'))));
  await p.evaluate(() => __v7.karteAuf()); await warte(p, 500);
  const reise = await p.locator('.v9-reise button').count(); const aktiv = await p.locator('.v9-reise button:not([disabled])').count();
  pruef('Große Karte mit Nebel, Regionen und Schnellreise-Liste', reise === 5 && aktiv >= 3, `${aktiv}/${reise} aktiv`);
  await bild(p, 'desktop-1-karte-uebersicht.png');
  await p.locator('.v9-reise button', { hasText: 'Dorfland' }).click(); await warte(p, 900);
  let pos = await p.evaluate(() => __v7.zustand()); pruef('Schnellreise: Dorfland', Math.hypot(pos.x - 44.5, pos.y - 29) < 3 && await logHat(p, 'v9:schnellreise', l0), `${pos.x.toFixed(1)},${pos.y.toFixed(1)}`);
  await p.evaluate(() => __v7.karteAuf()); await warte(p, 400); await p.locator('.v9-reise button', { hasText: 'Siedlungstal' }).click(); await warte(p, 900);
  pos = await p.evaluate(() => __v7.zustand()); pruef('Schnellreise zurück: Siedlungstal', Math.hypot(pos.x - 143.5, pos.y - 35) < 3);
  // ---------- Sammeln ----------
  const baum = await naechsteQuelle(p, 'baum', 140, 30);
  await tp(p, baum.x - 1.1, baum.y + 0.2, 1, 0); await warte(p, 200); l0 = await logLen(p);
  for (let i = 0; i < 6; i++) { await p.keyboard.press('KeyF'); await warte(p, 400); }
  s = await z9(p); pruef('Sammeln (F) am Baum: Holz', s.res.holz >= 15 && await logHat(p, 'v9:gesammelt', l0), `Holz ${s.res.holz}`);
  pruef('Aufbau: Holz gesammelt → Haus bauen', s.schritt === 'b-haus', s.schritt);
  // ---------- Bauen (über die Tafel) ----------
  await p.evaluate(() => __v9.gib({ holz: 200, stein: 120, nahrung: 150, kristall: 20 }));
  await tp(p, 140.5, 34); await p.keyboard.press('KeyB'); await warte(p, 300);
  pruef('Siedlungs-Tafel öffnet (B)', await p.locator('.v9-kasten').isVisible());
  await p.locator('.v9-platz[data-p="p5"]').click(); await p.locator('[data-bau="haus"]').click(); await warte(p, 200);
  await p.locator('.v9-platz[data-p="p6"]').click(); await p.locator('[data-bau="lager"]').click(); await warte(p, 200);
  s = await z9(p); pruef('Haus und Lager gebaut', s.bauten.p5 && s.bauten.p5.typ === 'haus' && s.bauten.p6 && s.bauten.p6.typ === 'lager', JSON.stringify(Object.values(s.bauten).map((b) => b.typ)));
  pruef('Gesperrt in der Urzeit: Turm', await p.locator('.v9-platz[data-p="p9"]').click().then(() => p.locator('[data-bau="turm"]').isDisabled()));
  await p.locator('[data-rek="sammler"]').click(); await warte(p, 120); await p.locator('[data-rek="sammler"]').click(); await warte(p, 120);
  s = await z9(p); pruef('Zwei Sammler geholt', s.einheiten.filter((e) => e.typ === 'sammler').length === 2);
  pruef('Helfer-Platz: 2 + 2 je Haus-Stufe', s.platz === 4, String(s.platz));
  await bild(p, 'desktop-2-siedlung-tafel.png');
  await p.keyboard.press('Escape'); await warte(p, 200);
  pruef('Aufbau: nach Lager → Händler begleiten', s.schritt === 'b-haendler' || (await z9(p)).schritt === 'b-haendler', (await z9(p)).schritt);
  // Sammler arbeiten
  l0 = await logLen(p);
  const helferGeliefert = await warteAuf(p, (a) => __v7.spiel.log.slice(a).some((e) => e.typ === 'v9:gesammelt' && e.helfer), l0, 20000);
  pruef('Sammler sammeln und liefern ab (Lager/Herz)', helferGeliefert);
  await tp(p, 139, 27.5); await warte(p, 400); await bild(p, 'desktop-3-siedlung.png');
  // ---------- Händler begleiten ----------
  s = await z9(p); pruef('Händler wartet am Reisestein im Dorf', s.haendler && !s.haendler.folgt && Math.hypot(s.haendler.x - 42, s.haendler.y - 28.5) < 2, JSON.stringify(s.haendler));
  await p.evaluate(() => __v7.karteAuf()); await warte(p, 300); await p.locator('.v9-reise button', { hasText: 'Dorfland' }).click(); await warte(p, 900);
  await tp(p, 43, 29); await warte(p, 700); s = await z9(p);
  pruef('Händler folgt, wenn man ihn abholt', s.haendler.folgt);
  await p.keyboard.down('KeyD'); await warte(p, 1500); await p.keyboard.up('KeyD'); s = await z9(p);
  pruef('Händler läuft mit', s.haendler.x > 44, `x ${s.haendler.x.toFixed(1)}`);
  await tp(p, 139, 33); await p.evaluate(() => __v9.haendlerZu(137, 33)); await warte(p, 900); s = await z9(p);
  pruef('Händler kommt an der Siedlung an (v9:begleitet) → Antike', s.haendler && s.haendler.angekommen && s.schritt === 'b-antike', s.schritt);
  // ---------- Epoche ----------
  l0 = await logLen(p);
  await p.keyboard.press('KeyB'); await warte(p, 200); await p.locator('[data-a="epoche"]').click(); await warte(p, 500);
  s = await z9(p); pruef('Aufstieg in die Antike (v9:epoche)', s.epoche === 'antike' && await logHat(p, 'v9:epoche', l0));
  pruef('Epochen-Meldung sichtbar', await p.locator('.v9-banner').isVisible() && /Antike/.test(await p.locator('.v9-banner h2').innerText()));
  await bild(p, 'desktop-4-epoche-antike.png');
  // Vorschau startet einmalig nach dem ersten Aufstieg
  const vorschauAuto = await warteAuf(p, () => __v9.zustand().teaser.offen, null, 6000);
  pruef('V10-Vorschau startet nach dem ersten Epochen-Aufstieg', vorschauAuto);
  await warte(p, 2600); await bild(p, 'desktop-5-vorschau-flug.png');
  await p.locator('.v9-teaser-skip').click(); await warte(p, 700);
  s = await z9(p); pruef('Vorschau überspringbar, Tafel mit genau dem Text', s.teaser.karte && s.teaser.text === TEASER, s.teaser.text);
  pruef('Vorschau-Tafel: „Überspringen“ weg, nur „Schließen“', !(await p.locator('.v9-teaser-skip').isVisible()) && await p.locator('.v9-teaser-zu').isVisible());
  pruef('Vorschau-Tafel: kein Link, kein Formular, keine Eingabe', await p.locator('.v9-teaser a, .v9-teaser form, .v9-teaser input').count() === 0);
  await bild(p, 'desktop-6-vorschau-tafel.png');
  await p.locator('.v9-teaser-zu').click(); await warte(p, 300);
  pruef('Vorschau geschlossen, Spiel läuft weiter', !(await z9(p)).teaser.offen && !(await p.evaluate(() => __v7.spiel.pausiert)));
  const nochmal = await p.evaluate(() => { __v7.spiel.log.push({ typ: 'monster:besiegt', boss: true, gegner: 'test' }); return true; }); await warte(p, 500);
  pruef('Vorschau startet nur einmal von selbst', nochmal && !(await z9(p)).teaser.offen);
  // ---------- Antike: Turm, Werkstatt, Wächter, Bogenschützen ----------
  await p.evaluate(() => { __v9.gib({ holz: 300, stein: 300, nahrung: 200 }); __v9.bauen('p9', 'turm'); __v9.bauen('p10', 'werkstatt'); __v9.bauen('p1', 'haus'); });
  await p.evaluate(() => { __v9.rekrutieren('waechter'); __v9.rekrutieren('waechter'); __v9.rekrutieren('schuetze'); __v9.rekrutieren('schuetze'); });
  s = await z9(p); pruef('Turm, Werkstatt, Wächter und Bogenschützen', s.bauten.p9.typ === 'turm' && s.einheiten.filter((e) => e.typ === 'waechter').length === 2 && s.einheiten.filter((e) => e.typ === 'schuetze').length === 2, `Helfer ${s.einheiten.length}/${s.platz}`);
  pruef('Aufbau: Turm gebaut → Welle halten', s.schritt === 'b-welle', s.schritt);
  // ---------- Befehle ----------
  await p.locator('.v9-befehle-k').click(); await warte(p, 200);
  pruef('Befehlsleiste (C/Knopf)', await p.locator('.v9-befehle').isVisible());
  await p.locator('.v9-wahl [data-w="waechter"]').click(); await p.locator('.v9-cmd [data-b="folgen"]').click(); await warte(p, 200);
  s = await z9(p); pruef('Wächter: Folgen', s.helfer.filter((x) => x.typ === 'waechter').every((x) => x.befehl === 'folgen') && s.helfer.filter((x) => x.typ === 'sammler').every((x) => x.befehl === 'sammeln'));
  await p.locator('.v9-wahl [data-w="schuetze"]').click(); await p.locator('.v9-cmd [data-b="hierher"]').click(); await warte(p, 100);
  pruef('Hierher: Hinweis „Tippe auf das Ziel“', await p.locator('.v9-hinweis').isVisible());
  await p.mouse.click(900, 300); await warte(p, 300);
  s = await z9(p); pruef('Bogenschützen: Hierher (Klick auf die Karte)', s.helfer.filter((x) => x.typ === 'schuetze').every((x) => x.befehl === 'hierher'));
  await p.locator('.v9-cmd [data-b="verteidigen"]').click(); await p.locator('.v9-wahl [data-w="alle"]').click(); await p.locator('.v9-cmd [data-b="verteidigen"]').click(); await warte(p, 100);
  await p.locator('.v9-wahl [data-w="sammler"]').click(); await p.locator('.v9-cmd [data-b="sammeln"]').click();
  s = await z9(p); pruef('Alle verteidigen, Sammler sammeln wieder', s.helfer.filter((x) => x.typ !== 'sammler').every((x) => x.befehl === 'verteidigen') && s.helfer.filter((x) => x.typ === 'sammler').every((x) => x.befehl === 'sammeln'));
  await p.keyboard.press('KeyC'); await warte(p, 100);
  await tp(p, 139, 27.5); await warte(p, 2500); await bild(p, 'desktop-7-helfer-im-einsatz.png');
  // ---------- Verteidigungswelle ----------
  l0 = await logLen(p);
  await p.evaluate(() => __v9.welleJetzt()); await warte(p, 400);
  pruef('Welle: Warnung und Start', await logHat(p, 'v9:welle:warnung', l0) && await logHat(p, 'v9:welle:start', l0));
  const anzahl = await p.evaluate(() => __v7.spiel.monster.filter((m) => m.welle && !m.tot).length);
  pruef('Wellen-Wildlinge sind da', anzahl >= 2, String(anzahl));
  await p.evaluate(() => { window.__heil = setInterval(() => __v7.spiel.vollHeilen(), 400); }); // Test: Spielerin bleibt heil
  const kampf = await warteAuf(p, (a) => __v7.spiel.log.slice(a).some((e) => e.typ === 'v9:schaden' && e.quelle === 'helfer'), l0, 15000);
  pruef('Turm und Helfer kämpfen (Schaden durch Helfer)', kampf);
  pruef('Wellen-Anzeige im HUD', await p.locator('.v9-welle').isVisible(), await p.locator('.v9-welle').innerText().catch(() => ''));
  const m0 = await p.evaluate(() => { const m = __v7.spiel.monster.find((x) => x.welle && !x.tot); return m ? { x: m.x / 32, y: m.y / 32 } : null; });
  if (m0) await tp(p, m0.x - 3, m0.y + 2, 1, 0); await warte(p, 900); await bild(p, 'desktop-8-verteidigungswelle.png');
  await p.evaluate(() => { clearInterval(window.__heil); __v9.welleBeenden(); }); await warte(p, 700);
  s = await z9(p); pruef('Welle gehalten: Belohnung, Zähler, Aufbau weiter', await logHat(p, 'v9:welle:gehalten', l0) && s.wellenNr.gehalten === 1 && ['b-berge', 'b-kristall'].includes(s.schritt), s.schritt); // Gebirge war schon entdeckt → Schritt gleich erfüllt
  const geb = await p.evaluate(() => Object.values(__v9.reich.bauten).every((b) => b.leben >= 1)); pruef('Gebäude werden nie zerstört (nur beschädigt)', geb);
  // ---------- Kampf: Ausweichen, Kombos, Fernkampf, Heiler ----------
  await tp(p, 60, 92); await warte(p, 500); await p.evaluate(() => { for (const m of __v7.spiel.monster) if (Math.hypot(m.x / 32 - 60, m.y / 32 - 92) < 14) m.tot = 999; __v7.spiel.vollHeilen(); });
  l0 = await logLen(p);
  await p.keyboard.press('Space'); await warte(p, 60); const rollt = (await z9(p)).rolle;
  const vorher = await p.evaluate(() => __v7.spiel.spieler.leben); await p.evaluate(() => __v8.schaden(2)); const nachher = await p.evaluate(() => __v7.spiel.spieler.leben);
  pruef('Ausweichen (Leertaste): Rolle mit Schutz', rollt && vorher === nachher && await logHat(p, 'v9:ausweichen', l0) && await logHat(p, 'v9:ausgewichen', l0), `${vorher}→${nachher}`);
  await warte(p, 400); const nochRolle = await p.evaluate(() => __v7.spiel.ausweichen({ x: 1, y: 0 })); pruef('Ausweichen hat eine kurze Abklingzeit', nochRolle === false);
  await warte(p, 900);
  const mid = await p.evaluate(() => { const s = __v7.spiel.spieler; const m = __v7.spiel.gegnerSetzen('glutling', s.x + 40, s.y, { stufe: 2 }); m.leben = m.maxLeben = 80; return m.id; });
  await p.evaluate(() => { __v7.spiel.spieler.fx = 1; __v7.spiel.spieler.fy = 0; });
  await p.evaluate(() => __v7.wirke('wasser')); await warte(p, 250); await p.evaluate(() => __v7.wirke('feuer')); await warte(p, 300);
  pruef('Kombo: Wasser + Feuer = Dampf (betäubt)', await p.evaluate(([a, id]) => __v7.spiel.log.slice(a).some((e) => e.typ === 'v9:kombo' && e.kombo === 'dampf' && e.id === id), [l0, mid]));
  await bild(p, 'desktop-9-kampf-kombo.png');
  await p.evaluate(() => { const s = __v7.spiel.spieler; __v7.spiel.gegnerSetzen('schleuderling', s.x + 4 * 32, s.y + 32, { stufe: 2 }); __v7.spiel.gegnerSetzen('funkler', s.x - 4 * 32, s.y - 20, { stufe: 2 }); });
  await p.evaluate(() => { window.__heil = setInterval(() => __v7.spiel.vollHeilen(), 400); });
  const wurf = await warteAuf(p, (a) => __v7.spiel.log.slice(a).some((e) => e.typ === 'v9:wurf'), l0, 8000);
  pruef('Fernkampf-Wildlinge zielen und werfen', wurf);
  await warte(p, 350); await bild(p, 'desktop-10-kampf-fernkampf.png'); await p.evaluate(() => clearInterval(window.__heil));
  await p.evaluate(() => { const s = __v7.spiel.spieler; const a = __v7.spiel.gegnerSetzen('pflegling', s.x + 6 * 32, s.y, {}); const b = __v7.spiel.gegnerSetzen('brocken', s.x + 7 * 32, s.y + 20, {}); b.leben = 2; });
  pruef('Pflegling heilt andere Wildlinge', await warteAuf(p, (a) => __v7.spiel.log.slice(a).some((e) => e.typ === 'v9:geheilt'), l0, 8000));
  const stufe2 = await p.evaluate(() => __v7.spiel.monster.filter((m) => m.stufe >= 2).length); pruef('Gefahrenstufen: Wildlinge im Süden/Gebirge stärker', stufe2 > 5, String(stufe2));
  // ---------- Speichern, Neuladen ----------
  const ls = await p.evaluate(() => ({ reich: JSON.parse(localStorage.getItem('universal-v9-reich')), stand: localStorage.getItem('universal-v9-spielstand'), nebel: localStorage.getItem('universal-v9-nebel'), teaser: localStorage.getItem('universal-v9-teaser') }));
  pruef('Speichern unter universal-v9-*', ls.reich && ls.reich.epoche === 'antike' && !!ls.stand && !!ls.nebel && ls.teaser === '1');
  await p.goto(URL0 + '?test&welt=moderne&figur=maya'); await p.waitForFunction(() => window.__v9 && __v9.zustand()); await warte(p, 600);
  s = await z9(p); pruef('Nach Neuladen: Epoche, Bauten, Helfer, Reisesteine bleiben', s.epoche === 'antike' && Object.keys(s.bauten).length >= 5 && s.einheiten.length >= 6 && await p.evaluate(() => __v9.reich.reisesteinAktiv('rs-siedlung')));
  // ---------- Bildrate in der Siedlung (lite=0) ----------
  await tp(p, 140.5, 37); await warte(p, 3000);
  const m = await p.evaluate(() => ({ fps: __v7.zustand().fps, ...__v7.spiel.messung() }));
  pruef('Bildrate Siedlung mit Helfern ≥ 30 fps (lite=0)', m.fps >= 30, `${m.fps} fps, Ø ${m.mittelMs.toFixed(2)} ms, p95 ${m.p95Ms.toFixed(2)} ms`);
  console.log('    FPS-Desktop ' + JSON.stringify(m));
  pruef('desktop: keine Seitenfehler', seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef('desktop: keine externen Anfragen', extern.length === 0, extern.slice(0, 3).join(' '));
  await ctx.close();
}

async function migration(browser) {
  console.log('\n== V8 → V9: Fortschritt übernehmen');
  const { ctx, p, seitenFehler } = await neueSeite(browser, { viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.clear();
    localStorage.setItem('universal-v8-spielstand', JSON.stringify({ v: 1, ep: 130, welten: { moderne: { schritt: 3, zaehler: 1, fertig: false, start: 1, ende: null, besiegt: 5, niederlagen: 0, funde: 2, epStart: 0 } }, statistik: { besiegt: 5, staerke: 2, niederlagen: 0, funde: 2, bosse: 0 } }));
    localStorage.setItem('universal-v8-entdeckt', JSON.stringify({ orte: ['dorfplatz'], funde: [] })); localStorage.setItem('universal-v8-tutorial', '1'); } });
  await p.goto(URL0 + '?test&welt=moderne&figur=doris'); await p.waitForFunction(() => window.__v8 && __v8.zustand().welt); await warte(p, 500);
  const z = await p.evaluate(() => ({ ...__v8.zustand(), v8: localStorage.getItem('universal-v8-spielstand'), v9: localStorage.getItem('universal-v9-spielstand') }));
  pruef('EP und Stufe aus V8 übernommen', z.ep >= 130 && z.stufe >= 3, `EP ${z.ep}, Stufe ${z.stufe}`);
  pruef('V8-Auftragskette übernommen (Schritt 4)', z.kette && z.kette.schritt === 3, z.schritt);
  pruef('V8-Schlüssel bleiben unverändert stehen', JSON.parse(z.v8).ep === 130 && !!z.v9);
  pruef('Migration: keine Seitenfehler', seitenFehler.length === 0, seitenFehler.join(' | '));
  await ctx.close();
}

async function startbild(browser) {
  console.log('\n== Startbildschirm: V10 Vorschau');
  const { ctx, p, seitenFehler, extern } = await neueSeite(browser, { viewport: { width: 1280, height: 720 } });
  await p.goto(URL0 + '?test'); await p.waitForSelector('.v7-welt'); await p.evaluate(() => document.fonts.ready); await warte(p, 400);
  pruef('Knopf „V10 Vorschau“ auf dem Startbildschirm', await p.locator('.v9-start-vorschau').isVisible());
  await bild(p, 'desktop-0-start-vorschau-knopf.png');
  await p.locator('.v9-start-vorschau').click(); await warte(p, 300);
  const namen = new Set(); for (const t of [0.5, 3, 6.2, 9.4, 12.6]) { await p.evaluate((t) => __v9.teaserSpringe(t), t); namen.add(await p.locator('.v9-teaser-info').innerText()); }
  pruef('Vorschau: Reise zu 4 Planeten auf verschiedenen Bahnen', [...namen].filter((n) => /Ziel: /.test(n)).length === 4, [...namen].join(' | '));
  await p.evaluate(() => __v9.teaserSpringe(7.6)); await bild(p, 'desktop-11-vorschau-zickzack.png');
  await p.evaluate(() => __v9.teaserSpringe(16)); await warte(p, 700);
  pruef('Vorschau-Tafel: genau der Text', (await p.locator('.v9-teaser-text').innerText()) === TEASER);
  await bild(p, 'desktop-12-vorschau-ende.png');
  await p.keyboard.press('Escape'); await warte(p, 200); pruef('Vorschau schließt (Esc)', !(await p.locator('.v9-teaser').isVisible()));
  pruef('Start: keine Seitenfehler/externen Anfragen', seitenFehler.length === 0 && extern.length === 0, [...seitenFehler, ...extern].join(' | '));
  await ctx.close();
}

async function handy(browser) {
  console.log('\n== iPhone 390×844 (lite, Touch)');
  const { ctx, p, seitenFehler, extern } = await neueSeite(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await start(p, '&lite=1');
  pruef('Handy: Aktionsknöpfe sichtbar', await p.locator('.v9-aktionen .v9-akt').count() === 4 && await p.locator('.v9-rolle').isVisible());
  // Überlappung HUD
  const r = await p.evaluate(() => { const b = (s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    return { ziel: b('.v8-ziel'), ziel9: b('.v9-ziel'), mini: b('.v7-mini'), res: b('.v9-res'), akt: b('.v9-aktionen'), el: b('.v7-elemente'), wer: b('.v7-wer'), acts: b('.uvt-acts') }; });
  const ueber = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const paare = [['ziel', 'ziel9'], ['ziel9', 'mini'], ['ziel9', 'res'], ['mini', 'res'], ['akt', 'el'], ['wer', 'acts'], ['res', 'acts']].filter(([a, b]) => ueber(r[a], r[b]));
  pruef('Handy: HUD ohne Überlappung', paare.length === 0, paare.map((x) => x.join('/')).join(', '));
  await p.evaluate(() => __v9.gib({ holz: 200, stein: 120, nahrung: 150, kristall: 20 }));
  await tp(p, 140.5, 34); await warte(p, 500);
  await p.locator('.v9-siedlung').tap(); await warte(p, 300);
  pruef('Handy: Siedlung per Tipp', await p.locator('.v9-kasten').isVisible());
  await p.locator('.v9-platz[data-p="p5"]').tap(); await p.locator('[data-bau="haus"]').tap(); await warte(p, 150);
  await p.locator('.v9-platz[data-p="p6"]').tap(); await p.locator('[data-bau="lager"]').tap(); await warte(p, 150);
  await p.locator('[data-rek="sammler"]').tap(); await warte(p, 100); await p.locator('[data-rek="sammler"]').tap(); await warte(p, 150);
  let s = await z9(p); pruef('Handy: bauen und Sammler holen per Tipp', s.bauten.p5 && s.bauten.p6 && s.einheiten.length === 2);
  await bild(p, 'iphone-1-siedlung-tafel.png');
  await p.locator('.v9-kasten .v8-x').tap(); await warte(p, 200);
  await p.locator('[data-a="epoche"]').count();
  await p.evaluate(() => { localStorage.setItem('universal-v9-teaser', '1'); __v9.aufsteigen(); }); await warte(p, 400);
  await bild(p, 'iphone-2-epoche.png'); await warte(p, 3200);
  await p.evaluate(() => { __v9.gib({ holz: 300, stein: 300, nahrung: 200 }); __v9.bauen('p9', 'turm'); __v9.bauen('p10', 'werkstatt'); __v9.bauen('p1', 'haus'); __v9.rekrutieren('waechter'); __v9.rekrutieren('schuetze'); });
  await p.locator('.v9-befehle-k').tap(); await warte(p, 200);
  pruef('Handy: Befehlsleiste per Tipp', await p.locator('.v9-befehle').isVisible());
  await p.locator('.v9-wahl [data-w="waechter"]').tap(); await p.locator('.v9-cmd [data-b="hierher"]').tap(); await warte(p, 100);
  await p.touchscreen.tap(250, 420); await warte(p, 300);
  s = await z9(p); pruef('Handy: Wächter „Hierher“ per Tipp auf die Karte', s.helfer.filter((x) => x.typ === 'waechter').every((x) => x.befehl === 'hierher'));
  await warte(p, 1500); await bild(p, 'iphone-3-befehle-helfer.png');
  await p.locator('.v9-befehle-k').tap(); await warte(p, 100);
  const baum = await naechsteQuelle(p, 'baum', 140, 30); await tp(p, baum.x - 1.1, baum.y + 0.2, 1, 0); await warte(p, 400); const h0 = (await z9(p)).res.holz;
  pruef('Handy: Sammeln-Knopf leuchtet an der Quelle', await p.locator('.v9-sammeln.bereit').count() === 1);
  await p.locator('.v9-sammeln').tap(); await warte(p, 450); await p.locator('.v9-sammeln').tap(); await warte(p, 300);
  pruef('Handy: Sammeln per Tipp', (await z9(p)).res.holz > h0);
  const l0 = await logLen(p); await p.locator('.v9-rolle').tap(); await warte(p, 60);
  pruef('Handy: Ausweichen per Tipp', await logHat(p, 'v9:ausweichen', l0));
  await tp(p, 147, 25); await p.evaluate(() => { window.__heil = setInterval(() => __v7.spiel.vollHeilen(), 400); __v9.welleJetzt(); }); await warte(p, 7000);
  const wm = await p.evaluate(() => { const m = __v7.spiel.monster.find((x) => x.welle && !x.tot); return m ? { x: m.x / 32, y: m.y / 32 } : null; }); if (wm) await tp(p, wm.x - 2, wm.y + 1.5, 1, 0); await warte(p, 500); await bild(p, 'iphone-4-welle.png');
  pruef('Handy: Welle erreicht die Siedlung', await p.evaluate(() => __v7.spiel.monster.some((m) => m.welle && !m.tot && Math.hypot(m.x / 32 - 145, m.y / 32 - 28) < 14))); await p.evaluate(() => { clearInterval(window.__heil); __v9.welleBeenden(); }); await warte(p, 500);
  await p.locator('.v7-mini').tap(); await warte(p, 500); pruef('Handy: Karte mit Schnellreise', await p.locator('.v9-reise button').count() === 5);
  await bild(p, 'iphone-5-karte.png'); await p.locator('.v7-karte-x').tap(); await warte(p, 200);
  await p.evaluate(() => __v9.vorschau()); await warte(p, 3600); await bild(p, 'iphone-6-vorschau-flug.png');
  await p.locator('.v9-teaser-skip').tap(); await warte(p, 700);
  pruef('Handy: Vorschau-Tafel mit genau dem Text', (await p.locator('.v9-teaser-text').innerText()) === TEASER);
  const kb = await p.locator('.v9-teaser-karte').boundingBox(); pruef('Handy: Tafel ganz im Bild', kb && kb.x >= 0 && kb.x + kb.width <= 390 && kb.y >= 0 && kb.y + kb.height <= 844, JSON.stringify(kb));
  await bild(p, 'iphone-7-vorschau-tafel.png'); await p.locator('.v9-teaser-zu').tap();
  await tp(p, 140.5, 37); await warte(p, 2500);
  const m = await p.evaluate(() => ({ fps: __v7.zustand().fps, ...__v7.spiel.messung() }));
  pruef('Handy lite: Bildrate ≥ 30 fps', m.fps >= 30, `${m.fps} fps, Ø ${m.mittelMs.toFixed(2)} ms`); console.log('    FPS-iPhone ' + JSON.stringify(m));
  pruef('iphone: keine Seitenfehler', seitenFehler.length === 0, seitenFehler.slice(0, 3).join(' | '));
  pruef('iphone: keine externen Anfragen', extern.length === 0, extern.join(' '));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  try { await desktop(browser); await migration(browser); await startbild(browser); await handy(browser); }
  catch (e) { fehler.push('Abbruch: ' + e.message); console.error(e); }
  await browser.close();
  console.log(`\nV9-BROWSER-TEST: ${fehler.length ? fehler.length + ' Fehler' : 'alle Prüfungen grün'}`);
  if (fehler.length) { for (const f of fehler) console.log('  - ' + f); process.exit(1); }
})();
