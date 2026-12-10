// Integration Shiva × AP1.1 (lokal): Bewohner öffnen Shivas Bäume über setOnTalk; HUD = 0 Draw-Calls (Robin Hood, Magic Eric).
// URL = vorschau/mit-ap11, NS = vorschau/nur-shiva (HUD aus), MV = vorschau/mit-vorschlag (HUD an, ohne AP1.1), BASIS = c14fbd7
const { chromium } = require(process.env.PW || '/tmp/pw/node_modules/playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:18914/';
const MV = process.env.MV || 'http://127.0.0.1:18913/', BASIS = process.env.BASIS || 'http://127.0.0.1:18921/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(base, fig, q) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript((fig) => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.clear(); localStorage.setItem('universal-v2-figur', fig); localStorage.setItem('universal-howto-seen', '1'); } }, fig);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + q);
    await p.waitForFunction(() => window.__uvt && window.__uantike && window.__uvt.stats().frames > 5, null, { timeout: 180000 });
    return { ctx, p, errs };
  }
  const tp = (p, x, z) => p.evaluate(([x, z]) => { const k = window.__uvt; k.controller.stop(); k.controller.teleport(x, z); k.cam.yaw = 0; k.cam.pitch = 0.15; k.cam.first = true; }, [x, z]);
  // 1) Bewohner → Bäume
  let { ctx, p, errs } = await open(URL0, 'magice', '?test=1&lite=0&welt=antike');
  check(await p.evaluate(() => !!(window.__uap11 && window.__uap11.bewohner)), 'AP1.1 eingehängt (__uap11)');
  for (const [id, tree, word] of [['bewohner-gelehrte', 'bewohner-gelehrte-antike', 'jeden Stein'], ['bewohner-waechter', 'bewohner-waechter-antike', 'Rundtempel']]) {
    const ev = await p.evaluate((id) => { const got = []; const off = window.__uvt.events.on('dialog:open', (e) => got.push(e)); window.__uap11.bewohner.talk(id); return new Promise((r) => setTimeout(() => { if (typeof off === 'function') off(); r(got); }, 600)); }, id);
    const st = await p.evaluate(() => { const d = window.__uworld.dialog; const el = document.querySelector('.udlg'); return { open: d.isOpen, tree: d.tree && d.tree.id, input: window.__uvt.input.enabled, text: el ? el.innerText : '', opts: document.querySelectorAll('.udlg button, .udlg [data-opt]').length }; });
    check(st.open && st.tree === tree, `${id}: Shivas Baum „${tree}“ offen (${st.tree})`);
    check(ev.length >= 1 && ev.every((e) => e.treeId === tree), `${id}: dialog:open mit treeId ${tree} (${ev.length}×)`);
    check(!st.input, `${id}: Eingabe gesperrt`);
    const txt = await p.waitForFunction((w) => { const e = document.querySelector('.udlg-text'); return e && e.innerText.includes(w) ? e.innerText : false; }, word, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => p.evaluate(() => (document.querySelector('.udlg-text') || {}).innerText || ''));
    check(txt.includes(word), `${id}: Begrüßung nennt „${word}“: ${txt.slice(0, 90)}`);
    await p.keyboard.press('Escape'); await T(500);
    check(await p.evaluate(() => !window.__uworld.dialog.isOpen && window.__uvt.input.enabled), `${id}: Esc schließt, Eingabe frei`);
  }
  check(await p.evaluate(() => document.body.classList.contains('uhud-gesperrt')) === false, 'HUD nach Gespräch wieder frei');
  check(errs.length === 0, 'keine Seitenfehler ' + errs.join(' | '));
  await ctx.close();
  // 2) Budget: HUD fügt 0 Draw-Calls hinzu (gleicher Blickpunkt, gleiche Figur)
  for (const fig of ['robinhood', 'magice']) {
    const r = {};
    for (const [n, base] of [['basis', BASIS], ['mit-vorschlag', MV]]) {
      ({ ctx, p } = await open(base, fig, '?test=1&lite=0&welt=antike')); await T(800); await tp(p, 0, 30); await T(5000);
      r[n] = await p.evaluate(() => { const s = window.__uvt.stats(); return { tri: s.triangles, calls: s.drawCalls }; }); await ctx.close();
    }
    console.log(`INFO  Budget ${fig}: Basis ${r.basis.tri}/${r.basis.calls}, mit HUD ${r['mit-vorschlag'].tri}/${r['mit-vorschlag'].calls}`);
    check(r.basis.calls === r['mit-vorschlag'].calls && r.basis.tri === r['mit-vorschlag'].tri, `HUD +0 Draw-Calls/+0 Dreiecke mit ${fig}`);
  }
  await browser.close();
  console.log(`ERGEBNIS ${nOk} OK / ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
