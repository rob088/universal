// Mobil-Prüfung Shiva (lokal): Dialog, Chakra-/Auftrags-HUD auf Handys (Hoch/Quer). Nur DOM-Messung + 2 Screenshots 390×844.
// URL = vorschau/mit-ap11 (HUD + Bewohner eingehängt). SHOTS = Zielordner.
const { chromium } = require(process.env.PW || '/tmp/pw/node_modules/playwright-core');
const URL0 = process.env.URL || 'http://127.0.0.1:18914/';
const SHOTS = process.env.SHOTS || __dirname + '/../screenshots/';
const fails = []; let nOk = 0;
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); if (c) nOk++; else fails.push(m); };
const T = (ms) => new Promise((r) => setTimeout(r, ms));
const VIEWS = [['390×844 hoch', 390, 844, true], ['360×740 hoch', 360, 740, false], ['430×932 hoch', 430, 932, false], ['844×390 quer', 844, 390, true], ['740×360 quer', 740, 360, false]];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, w, h, shot] of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.clear(); localStorage.setItem('universal-v2-figur', 'magice'); localStorage.setItem('universal-howto-seen', '1'); localStorage.setItem('uvt-control-mode', 'joystick');
      localStorage.setItem('uv3.chakras', JSON.stringify({ v: 1, figures: { magiceric: { unlocked: ['wurzel'] } } })); } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(URL0 + '?test=1&lite=1&welt=antike');
    await p.waitForFunction(() => window.__uvt && window.__uantike && window.__uvt.stats().frames > 5 && document.querySelector('.uhud-chakra'), null, { timeout: 180000 });
    await p.evaluate(() => { const k = window.__uvt; k.controller.teleport(-4.6, 6.5); k.cam.yaw = 0; k.cam.pitch = 0.1; }); await T(2500);
  for (const phase of ['Start', 'Aufträge offen']) {
    if (phase !== 'Start') { await p.evaluate(() => { const r = document.querySelector('.ug-res'); if (r && r.classList.contains('min')) r.querySelector('button').click(); }); await T(1500); }
    const lay = await p.evaluate(() => {
      const vis = (e) => { if (!e) return null; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
      const all = (sel) => [...document.querySelectorAll(sel)].map((e) => ({ sel: sel + (e.className ? '.' + String(e.className).split(' ')[0] : ''), r: vis(e) })).filter((x) => x.r);
      const hud = all('.uhud-chakra').concat(all('.uhud-quests'));
      const ctrl = all('.uvt-joy').concat(all('.uvt-acts'), all('.uvt-acts button'), all('.uvt-mini'), all('.ug-res'), all('#banner'), all('.uvt-prompt'), all('.uvt-keys'), all('button.uvt-help, .uvt-top button, header button'));
      const minFont = Math.min(...[...document.querySelectorAll('.uhud, .uhud *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize)));
      return { hud, ctrl, minFont, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight };
    });
    const ov = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    const hits = [];
    for (const x of lay.hud) for (const c of lay.ctrl) if (ov(x.r, c.r)) hits.push(`${x.sel}×${c.sel}`);
    check(lay.hud.length >= 1, `${name} ${phase}: HUD sichtbar (${lay.hud.map((x) => x.sel).join(', ')})`);
    check(hits.length === 0, `${name} ${phase}: HUD überdeckt keine Steuerung/Minikarte/Vorrat ${hits.join(' ')}`);
    check(lay.hud.every((x) => x.r.l >= 0 && x.r.t >= 0 && x.r.r <= lay.iw && x.r.b <= lay.ih), `${name} ${phase}: HUD ganz im Bild`);
    check(lay.sw <= lay.iw && lay.sh <= lay.ih, `${name} ${phase}: kein Überlauf (scroll ${lay.sw}×${lay.sh} / ${lay.iw}×${lay.ih})`);
    check(lay.minFont >= 11, `${name} ${phase}: HUD-Schrift ≥ 11 px (${lay.minFont})`);
    console.log(`INFO  ${name} Steuerung: ${lay.ctrl.map((c) => `${c.sel}[${Math.round(c.r.l)},${Math.round(c.r.t)},${Math.round(c.r.r)},${Math.round(c.r.b)}]`).join(' ')}`);
    console.log(`INFO  ${name} HUD: ${lay.hud.map((c) => `${c.sel}[${Math.round(c.r.l)},${Math.round(c.r.t)},${Math.round(c.r.r)},${Math.round(c.r.b)}]`).join(' ')}`);
    if (shot && phase !== 'Start') await p.screenshot({ path: SHOTS + `0${name.includes('hoch') ? 5 : 6}-mobil-${w}x${h}-hud.png` }).catch(() => {});
  }
    // Dialog (Gelehrte, 3–4 Antworten)
    await p.evaluate(() => window.__uap11.bewohner.talk('bewohner-gelehrte'));
    await p.waitForFunction(() => { const e = document.querySelector('.udlg-typed'); return window.__uworld.dialog.isOpen && document.querySelectorAll('.udlg-opt').length && e && e.textContent.length > 20; }, null, { timeout: 20000 }).catch(() => {});
    await T(2500);
    const d = await p.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
      const panel = document.querySelector('.udlg-panel') || document.querySelector('.udlg');
      const opts = [...document.querySelectorAll('.udlg-opt')].filter((e) => e.offsetParent).map(r);
      const x = document.querySelector('.udlg-x');
      const fonts = [...document.querySelectorAll('.udlg-typed, .udlg-opt')].map((e) => parseFloat(getComputedStyle(e).fontSize)); const spk = parseFloat(getComputedStyle(document.querySelector('.udlg-speaker')).fontSize);
      const o = document.querySelector('.udlg-options');
      return { spk, panel: r(panel), opts, x: x && x.offsetParent ? r(x) : null, fonts, optScroll: o ? o.scrollHeight - o.clientHeight : 0, sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
        txtOver: [...document.querySelectorAll('.udlg-opt')].some((e) => e.scrollWidth > e.clientWidth + 1) };
    });
    check(d.opts.length >= 1 && d.opts.length <= 4, `${name}: Dialog ${d.opts.length} Antworten sichtbar`);
    check(d.opts.every((o) => o.h >= 44 && o.w >= 44), `${name}: Antworten ≥ 44 px (min ${Math.round(Math.min(...d.opts.map((o) => o.h)))} px hoch)`);
    check(d.opts.every((o) => o.l >= 0 && o.r <= d.iw && o.b <= d.ih && o.t >= 0), `${name}: alle Antworten im Bild`);
    check(d.panel.l >= 0 && d.panel.r <= d.iw && d.panel.b <= d.ih + 1, `${name}: Gesprächsbox im Bild [${Math.round(d.panel.l)},${Math.round(d.panel.t)},${Math.round(d.panel.r)},${Math.round(d.panel.b)}]`);
    check(!d.txtOver && d.sw <= d.iw, `${name}: kein waagerechter Überlauf im Dialog`);
    check(Math.min(...d.fonts) >= 14, `${name}: Dialogtext und Antworten ≥ 14 px (${[...new Set(d.fonts)].join('/')})`);
    check(d.spk >= 12, `${name}: Sprechername ≥ 12 px (${d.spk})`);
    check(!d.x || (d.x.w >= 44 && d.x.h >= 44), `${name}: Schließen-Knopf ≥ 44 px (mit vorschlaege/dialog.css.patch)`);
    console.log(`INFO  ${name} Schließen-Knopf: ${d.x ? Math.round(d.x.w) + '×' + Math.round(d.x.h) : 'nicht sichtbar'} · Antworten-Scroll ${d.optScroll}px`);
    check(await p.evaluate(() => getComputedStyle(document.querySelector('.uhud-chakra')).opacity < 0.5), `${name}: HUD tritt im Gespräch zurück`);
    if (shot) await p.screenshot({ path: SHOTS + `0${name.includes('hoch') ? 7 : 8}-mobil-${w}x${h}-dialog.png` }).catch(() => {});
    check(errs.length === 0, `${name}: keine Seitenfehler ${errs.join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
  console.log(`ERGEBNIS ${nOk} OK / ${fails.length} FEHL`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
