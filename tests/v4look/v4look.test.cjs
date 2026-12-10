// V4-Look · Browser-Tests für src/world/atmosphere-v4.js. Nur lokal, startet eigenen statischen Server (127.0.0.1) und Chrome mit Software-WebGL.
// Da src/main.js nicht geändert wird, lädt der Test die normale Seite (?test=1&welt=…) und hängt das Modul per dynamischem import() ein –
// genau die Zeile, die Ara in main.js einsetzen soll (siehe HANDOVER-V4-LOOK.md).
// Aufruf (Repo-Root): node tests/v4look/v4look.test.cjs     Optional: ONLY=desktop,erde,lite,tablet,mobil,api  CHROME=/pfad  SHOTS=<ordner>
// playwright-core: wird aus node_modules gesucht (PLAYWRIGHT_CORE=/pfad/zu/playwright-core überschreibt).
const path = require('path'), fs = require('fs'), http = require('http');
let pw; for (const c of [process.env.PLAYWRIGHT_CORE, 'playwright-core', path.resolve(__dirname, '../../../universal-iter1-ap11/tests/ap11/node_modules/playwright-core'), '/workspace/universal-iter1-ap11/tests/ap11/node_modules/playwright-core'].filter(Boolean)) { try { pw = require(c); break; } catch (_) { /* weiter */ } }
if (!pw) { console.error('playwright-core nicht gefunden (PLAYWRIGHT_CORE setzen)'); process.exit(2); }
const { chromium, devices } = pw;
const ROOT = path.resolve(__dirname, '../..');
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean); const want = (k) => !ONLY.length || ONLY.includes(k);
const SHOTS = process.env.SHOTS || path.join(ROOT, 'shots');
const BUDGET = { desktop: { triangles: 159069, drawCalls: 67 }, lite: { triangles: 40820, drawCalls: 36 } };
const FIGS = [['magice', 'Magic Eric'], ['holyc', 'Christine Fee'], ['robinhood', 'Robin Hood']];
const fails = []; let nOk = 0; const report = { budget: {}, notes: [] };
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
function serve() {
  return new Promise((res) => {
    const s = http.createServer((q, r) => {
      let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
      const f = path.join(ROOT, path.normalize(u)); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
      fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); });
    });
    s.listen(0, '127.0.0.1', () => res(s));
  });
}
// Blickpunkte: Landeplatz, Forum/Stadt, Weitblick (Antike). Erde: Dorf, Weitblick.
const VIEWS = { antike: [['land', 'Landeplatz (3,95)', 3, 95, 0, 0.15], ['forum', 'Forum/Stadt (0,22)', 0, 22, 0, 0.15], ['weit', 'Weitblick (118,0) Blick West', 118, 0, 1.5708, 0.05]],
  erde: [['dorf', 'Dorf (0,28)', 0, 28, 0, 0.15], ['weit', 'Weitblick (0,60)', 0, 60, 3.14, 0.05]] };
// Integrationszeile, die Ara in main.js einsetzt (dynamischer import statt statischem – gleiche Wirkung)
const inject = (p, preset, zeit) => p.evaluate(async ([preset, zeit]) => {
  const M = await import('/src/world/atmosphere-v4.js'); window.__look = M.applyLookV4(window.__uvt, { preset, zeit }); return { zeit: window.__look.zeit };
}, [preset, zeit || null]);

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await serve(); const URL0 = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(ctxOpts, welt, q, fig) {
    const ctx = await browser.newContext(ctxOpts); const p = await ctx.newPage(); const errs = [];
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    await p.addInitScript((f) => { if (!sessionStorage.getItem('v4init')) { sessionStorage.setItem('v4init', '1'); localStorage.clear(); if (f) localStorage.setItem('universal-v2-figur', f); localStorage.setItem('universal-howto-seen', '1'); } }, fig);
    await p.goto(URL0 + `?test=1&welt=${welt}` + q);
    const ok = await p.waitForFunction(() => window.__uvt && window.__uvt.stats().frames > 5, null, { timeout: 120000 }).then(() => true).catch(() => false);
    return { ctx, p, errs, ok };
  }
  const tp = (p, x, z, yaw, pitch) => p.evaluate(([x, z, yaw, pitch]) => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(x, z); k.cam.yaw = yaw; k.cam.pitch = pitch; k.cam.first = true; }, [x, z, yaw, pitch]);
  const frames = (p, n) => p.evaluate((n) => new Promise((r) => { const f0 = window.__uvt.stats().frames; const t = () => (window.__uvt.stats().frames - f0 >= n ? r() : requestAnimationFrame(t)); t(); }), n);
  // Misst Dreiecke/Draw-Calls je Blickpunkt (und macht optional Screenshots)
  async function measure(p, welt, shotPrefix) {
    const out = {};
    for (const [id, name, x, z, yaw, pi] of VIEWS[welt]) {
      await tp(p, x, z, yaw, pi); await T(2500); await frames(p, 3);
      out[id] = await p.evaluate(() => { const s = window.__uvt.stats(); return { triangles: s.triangles, drawCalls: s.drawCalls }; });
      if (shotPrefix) await p.screenshot({ path: path.join(SHOTS, `${shotPrefix}-${id}.png`) });
    }
    return out;
  }
  const names = (w) => Object.fromEntries(VIEWS[w].map((v) => [v[0], v[1]]));
  // Netto-0-Regel: nachher darf an keinem Blickpunkt mehr Dreiecke oder Draw-Calls haben als vorher
  function delta(tag, welt, before, after, B) {
    report.budget[tag] = { before, after };
    for (const id of Object.keys(after)) {
      const a = after[id], b = before[id];
      console.log(`  ${tag} · ${names(welt)[id]}: vorher ${b.triangles} / ${b.drawCalls}  nachher ${a.triangles} / ${a.drawCalls}  Δ ${a.triangles - b.triangles} / ${a.drawCalls - b.drawCalls}`);
      check(a.triangles <= b.triangles && a.drawCalls <= b.drawCalls, `${tag} netto 0 · ${names(welt)[id]}: Δ Dreiecke ${a.triangles - b.triangles}, Δ Draw-Calls ${a.drawCalls - b.drawCalls}`);
      if (B) report.notes.push(`${tag} ${id}: ${a.triangles}/${a.drawCalls} (Budget ${B.triangles}/${B.drawCalls}${a.triangles <= B.triangles && a.drawCalls <= B.drawCalls ? ' eingehalten' : ' schon vorher überschritten, nicht durch den Look'})`);
    }
  }
  const sceneInfo = (p) => p.evaluate(() => { const k = window.__uvt; let meshes = 0, lights = 0, pts = 0; k.scene.traverse((o) => { if (o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) meshes++; if (o.isLight) lights++; if (o.isPoints || o.isLine) pts++; }); return { meshes, lights, pts, keys: Object.keys(localStorage).sort().join('|') }; });

  // ===================== Desktop: je Figur, Antike =====================
  if (want('desktop')) {
    for (const [fig, figName] of FIGS) {
      const { ctx, p, errs, ok } = await open({ viewport: { width: 1280, height: 800 } }, 'antike', '&lite=0', fig);
      check(ok, `Desktop ${figName}: Antike startet (lite=0)`);
      const shot = fig === 'robinhood';
      const info0 = await sceneInfo(p);
      const before = await measure(p, 'antike', shot ? 'desktop-vorher' : null);
      const r = await inject(p, 'antike'); check(r.zeit === 'tag', 'Desktop: Look angewendet, Standard-Tageszeit Antike = tag');
      await frames(p, 3);
      const after = await measure(p, 'antike', shot ? 'desktop-nachher' : null);
      delta(`Desktop ${figName}`, 'antike', before, after, BUDGET.desktop);
      const info1 = await sceneInfo(p);
      check(info1.meshes === info0.meshes && info1.pts === info0.pts, `Desktop ${figName}: keine neuen Meshes/Points/Lines (${info0.meshes} → ${info1.meshes})`);
      check(info1.lights === info0.lights + 1, `Desktop ${figName}: genau 1 neues Licht (schattenloses Gegenlicht), ${info0.lights} → ${info1.lights}`);
      check(info1.keys === info0.keys, 'Desktop: keine neuen localStorage-Schlüssel');
      if (shot) {
        // Tageszeiten: Wechsel ohne Fehler, Zahlen unverändert, Screenshots Landeplatz
        await tp(p, 3, 95, 0, 0.15);
        for (const z of ['morgen', 'abend', 'tag']) {
          await p.evaluate((z) => window.__look.setZeit(z, 0), z); await T(1500); await frames(p, 3);
          const s = await p.evaluate(() => { const s = window.__uvt.stats(); return { t: s.triangles, d: s.drawCalls }; });
          check(s.t <= before.land.triangles && s.d <= before.land.drawCalls, `Tageszeit ${z}: ${s.t} / ${s.d} ≤ vorher ${before.land.triangles} / ${before.land.drawCalls}`);
          if (z !== 'tag') await p.screenshot({ path: path.join(SHOTS, `desktop-nachher-land-${z}.png`) });
        }
        // weicher Übergang
        await p.evaluate(() => window.__look.setZeit('abend', 1.0)); await T(1600);
        check(await p.evaluate(() => window.__look.zeit === 'abend'), 'setZeit(abend, 1 s) überblendet ohne Fehler');
        await p.evaluate(() => window.__look.setZeit('tag', 0)); await frames(p, 3);
        // Leichtmodus zur Laufzeit
        await p.evaluate(() => window.__uvt.perf.setLite(true)); await T(1500); await frames(p, 3);
        const lt = await p.evaluate(() => ({ grade: getComputedStyle(document.getElementById('v4look-grade')).display, rim: window.__look.rim.visible, s: window.__uvt.stats() }));
        check(lt.grade === 'none' && lt.rim === false, 'Laufzeit-Umschaltung auf Leicht: Grading aus, Gegenlicht aus');
        await p.evaluate(() => window.__uvt.perf.setLite(false)); await T(1000); await frames(p, 3);
        // dispose stellt den Ausgangszustand her (Zahlen wie vorher)
        await p.evaluate(() => window.__look.dispose()); await tp(p, 3, 95, 0, 0.15); await T(2000); await frames(p, 3);
        const d = await p.evaluate(() => { const s = window.__uvt.stats(); return { triangles: s.triangles, drawCalls: s.drawCalls, ov: !!document.getElementById('v4look-vignette') }; });
        check(d.drawCalls === before.land.drawCalls && d.triangles === before.land.triangles && !d.ov, `dispose(): Zahlen wie vorher (${d.triangles} / ${d.drawCalls}), Overlays entfernt`);
      }
      check(errs.length === 0, `Desktop ${figName}: 0 Konsolenfehler ` + JSON.stringify(errs.slice(0, 3)));
      await ctx.close();
    }
  }
  // ===================== Desktop Erde =====================
  if (want('erde')) {
    // Screenshots live (Look an), Fehlerprüfung
    const { ctx, p, errs, ok } = await open({ viewport: { width: 1280, height: 800 } }, 'erde', '&lite=0', 'robinhood');
    check(ok, 'Desktop Erde startet');
    await measure(p, 'erde', null); const bShots = await measure(p, 'erde', 'desktop-erde-vorher');
    const r = await inject(p, 'nordisch'); check(r.zeit === 'morgen', 'Erde: Standard-Tageszeit = morgen');
    await frames(p, 3); await measure(p, 'erde', 'desktop-erde-nachher');
    check(errs.length === 0, 'Desktop Erde: 0 Konsolenfehler ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
    // Zahlen auf der Erde: Tiere/Vegetation ändern die Zählung von Bild zu Bild (auch ohne Look, gemessen: 118 → 126 → 157 Draw-Calls am selben Punkt),
    // darum hier eingefrorene Szene: Spielschleife anhalten, dasselbe Bild einmal ohne und einmal mit Look von Hand rendern.
    const bef = {}, aft = {};
    for (const [id, name, x, z, yaw, pi] of VIEWS.erde) {
      const c = await open({ viewport: { width: 1280, height: 800 } }, 'erde', '&lite=0', 'robinhood');
      await tp(c.p, x, z, yaw, pi); await T(3000); await frames(c.p, 3);
      const out = await c.p.evaluate(async ([preset]) => {
        const k = window.__uvt; k.stop(); await new Promise((r) => setTimeout(r, 300));
        const rd = () => { k.renderer.render(k.scene, k.camera); const i = k.renderer.info.render; return { triangles: i.triangles, drawCalls: i.calls }; };
        const A = rd(), A2 = rd(); const M = await import('/src/world/atmosphere-v4.js'); const look = M.applyLookV4(k, { preset }); const B = rd(); look.dispose(); const C = rd();
        return { A, A2, B, C };
      }, ['nordisch']);
      bef[id] = out.A; aft[id] = out.B;
      check(out.A.drawCalls === out.A2.drawCalls && out.C.drawCalls === out.A.drawCalls, `Erde ${name}: eingefrorene Szene ist stabil und dispose() stellt Zahlen wieder her (${out.A.triangles}/${out.A.drawCalls})`);
      check(c.errs.length === 0, `Erde ${name}: 0 Konsolenfehler`);
      await c.ctx.close();
    }
    delta('Desktop Erde (Robin Hood, eingefroren)', 'erde', bef, aft, BUDGET.desktop);
  }
  // ===================== Mobil / Lite =====================
  async function mobil(tag, vp, q, fig, shotName) {
    const dev = { viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent };
    const { ctx, p, errs, ok } = await open(dev, 'antike', q, fig);
    check(ok, `${tag}: Antike startet (${q}, ${vp.width}×${vp.height}, Touch, DSF 2)`);
    const before = await measure(p, 'antike', shotName ? `${shotName}-vorher` : null);
    const info0 = await sceneInfo(p);
    await inject(p, 'antike'); await frames(p, 3);
    const after = await measure(p, 'antike', shotName ? `${shotName}-nachher` : null);
    const lite = await p.evaluate(() => window.__uvt.stats().lite);
    delta(tag, 'antike', before, after, lite ? BUDGET.lite : BUDGET.desktop);
    const info1 = await sceneInfo(p);
    check(info1.meshes === info0.meshes && info1.pts === info0.pts && info1.keys === info0.keys, `${tag}: keine neuen Meshes/Points, keine neuen Storage-Schlüssel`);
    // Layout: kein Horizontal-Scroll, Overlays fangen keine Berührung ab, Overlays decken genau den Viewport, Lite: kein Grading, kein Gegenlicht
    const lay = await p.evaluate(() => {
      const v = document.getElementById('v4look-vignette'), g = document.getElementById('v4look-grade'), r = v.getBoundingClientRect();
      const btn = document.querySelector('.ug-btn, #btn-interact, button'); const pts = [[innerWidth / 2, innerHeight / 2], [innerWidth - 40, innerHeight - 60], [40, 60]];
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, ih: innerHeight, vw: r.width, vh: r.height, pe: getComputedStyle(v).pointerEvents + '/' + getComputedStyle(g).pointerEvents, gd: getComputedStyle(g).display,
        top: pts.map(([x, y]) => (document.elementFromPoint(x, y) || {}).id || (document.elementFromPoint(x, y) || {}).tagName), rim: window.__look.rim.visible, lite: window.__uvt.stats().lite };
    });
    check(lay.sw <= lay.iw && lay.sh <= lay.ih, `${tag}: kein Scroll/Überlauf (${lay.sw}×${lay.sh} in ${lay.iw}×${lay.ih})`);
    check(Math.abs(lay.vw - lay.iw) < 1 && Math.abs(lay.vh - lay.ih) < 1, `${tag}: Randabdunklung deckt den Viewport (${lay.vw}×${lay.vh})`);
    check(lay.pe === 'none/none' && !lay.top.some((t) => /v4look/.test(t)), `${tag}: Overlays blocken keine Berührung (${lay.top.join(',')})`);
    if (lay.lite) check(lay.gd === 'none' && lay.rim === false, `${tag}: Leicht → kein Grading, kein Gegenlicht`);
    // Tippen auf den Boden geht weiter durch (Spiel reagiert) – kurzer Tap in die Bildmitte, keine Fehler
    await p.touchscreen.tap(Math.round(lay.iw / 2), Math.round(lay.ih * 0.6)); await T(800);
    // Hochkant → Querformat (Drehen) bricht nichts
    await p.setViewportSize({ width: vp.height, height: vp.width }); await T(1200); await frames(p, 3);
    const lay2 = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, v: document.getElementById('v4look-vignette').getBoundingClientRect().width }));
    check(lay2.sw <= lay2.iw && Math.abs(lay2.v - lay2.iw) < 1, `${tag}: Querformat ${lay2.iw}: kein Überlauf, Overlay passt`);
    if (shotName) await p.screenshot({ path: path.join(SHOTS, `${shotName}-nachher-quer.png`) });
    check(errs.length === 0, `${tag}: 0 Konsolenfehler ` + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  if (want('lite')) {
    for (const [fig, figName] of FIGS) await mobil(`Mobil 390×844 Lite ${figName}`, { width: 390, height: 844 }, '&lite=1', fig, fig === 'robinhood' ? 'mobil-390' : null);
  }
  if (want('basis')) await mobil('Mobil 390×844 Lite ohne Figur (Baseline-Methode wie Lead-Paket)', { width: 390, height: 844 }, '&lite=1', null, 'mobil-390-ohnefigur');
  if (want('tablet')) await mobil('Tablet 768×1024 Lite Robin Hood', { width: 768, height: 1024 }, '&lite=1', 'robinhood', 'tablet-768');
  if (want('mobil')) await mobil('Mobil 390×844 ohne lite-Parameter (Auto-Lite)', { width: 390, height: 844 }, '', 'robinhood', null);

  console.log(`\n${nOk} OK, ${fails.length} FEHL`); fails.forEach((f) => console.log(' - ' + f));
  fs.writeFileSync(path.join(SHOTS, `report-${(process.env.ONLY || 'alles').replace(/,/g, '_')}.json`), JSON.stringify(report, null, 1));
  await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);
})();
