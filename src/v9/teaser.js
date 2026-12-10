// V9 · Vorschau auf Universal V10 (nur Animation, im Code gezeichnet): Ein Sternengleiter reist auf verschiedenen Bahnen
// zu vier erfundenen Planeten. Am Ende eine Tafel mit dem Hinweis (reiner Text, keine Links, kein Formular, kein Kauf).
// Überspringbar, handytauglich, mit ?lite=1 sparsamer (weniger Sterne, Pixeldichte 1).
export const TEASER_TEXT = 'Universal V10 · Reise zu vielen Planeten · ab 01.01.2027 · 5,99 € · nur 200 Plätze';
const INK = '#1b1410';

/** Planeten (erfundene Namen) und die Bahn, auf der man sie erreicht. Koordinaten in einer gedachten Sternenkarte. */
export const PLANETEN = [
  { id: 'heimat', name: 'Heimatwelt', x: 0, y: 0, r: 70, farben: ['#3b9be2', '#8fd062', '#2f86c8'], bahn: null },
  { id: 'sonnenfels', name: 'Sonnenfels', x: 900, y: -380, r: 80, farben: ['#f0a040', '#ffd25a', '#c86a2a'], ringe: true, bahn: 'bogen', bahnName: 'Bogenbahn' },
  { id: 'smaragda', name: 'Smaragda', x: 1700, y: 260, r: 64, farben: ['#3fbf7a', '#9af0b0', '#2a8a56'], wolken: true, bahn: 'spirale', bahnName: 'Spiralbahn' },
  { id: 'eisperle', name: 'Eisperle', x: 2600, y: -200, r: 58, farben: ['#bfeaff', '#ffffff', '#7ab8e0'], kristalle: true, bahn: 'zickzack', bahnName: 'Zickzack durch den Felsengürtel' },
  { id: 'wolkenhain', name: 'Wolkenhain', x: 3500, y: 300, r: 90, farben: ['#d88ae0', '#ffd0f0', '#8a4ab0'], mond: true, bahn: 'schleife', bahnName: 'Schleife um den Mond' },
];
const SEG = 3.2, INTRO = 1.8, OUTRO = 2.6; export const TEASER_DAUER = INTRO + SEG * (PLANETEN.length - 1) + OUTRO;

/** Punkt auf der Bahn von a nach b (u = 0..1), je nach Bahn-Art unterschiedlich geformt. */
export function bahnPunkt(a, b, art, u) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  let x = a.x + dx * u, y = a.y + dy * u;
  if (art === 'bogen') { const h = Math.sin(u * Math.PI) * d * 0.35; x += nx * h; y += ny * h; }
  if (art === 'spirale') { const w = u * Math.PI * 4, r = Math.sin(u * Math.PI) * 130; x += Math.cos(w) * r; y += Math.sin(w) * r * 0.7; }
  if (art === 'zickzack') { const z = Math.asin(Math.sin(u * Math.PI * 7)) / (Math.PI / 2); const h = z * 90 * Math.sin(u * Math.PI); x += nx * h; y += ny * h; }
  if (art === 'schleife') { const m = 0.6; if (u > m - 0.25 && u < m + 0.25) { const v = (u - (m - 0.25)) / 0.5; const w = v * Math.PI * 2; x = a.x + dx * m + Math.cos(w - Math.PI / 2) * 0 + Math.sin(w) * 150; y = a.y + dy * m - (1 - Math.cos(w)) * 150; } }
  return { x, y };
}

export function createTeaser(root, { lite = false, onZu, test = false } = {}) {
  const el = document.createElement('div'); el.className = 'v9-teaser'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Vorschau auf Universal V10');
  el.innerHTML = `<canvas></canvas><div class="v9-teaser-oben"><span class="v9-teaser-titel v7-held">Vorschau · Universal V10</span><button type="button" class="v7-knopf v9-teaser-skip">Überspringen</button></div>
    <div class="v9-teaser-info" aria-live="polite"></div>
    <div class="v9-teaser-karte" hidden><p class="v9-teaser-text"></p><button type="button" class="v7-knopf v7-los v9-teaser-zu">Schließen</button></div>`;
  el.querySelector('.v9-teaser-text').textContent = TEASER_TEXT;
  root.appendChild(el);
  const cv = el.querySelector('canvas'); const ctx = cv.getContext('2d'); const info = el.querySelector('.v9-teaser-info'); const karte = el.querySelector('.v9-teaser-karte');
  let t = 0, laeuft = false, letzt = 0, dpr = 1, W = 0, H = 0, sterne = [], felsen = [], zuletztInfo = '';
  const zufall = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  function groesse() { dpr = lite ? 1 : Math.min(2, devicePixelRatio || 1); W = el.clientWidth; H = el.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function aufbauen() { sterne = Array.from({ length: lite ? 90 : 260 }, () => ({ x: zufall() * 5200 - 800, y: zufall() * 2000 - 1000, r: 0.6 + zufall() * 1.8, p: zufall() * 6 })); const a = PLANETEN[2], b = PLANETEN[3]; felsen = Array.from({ length: lite ? 10 : 22 }, (_, i) => ({ x: a.x + (b.x - a.x) * (0.15 + 0.7 * zufall()), y: (a.y + b.y) / 2 + (zufall() - 0.5) * 320, r: 8 + zufall() * 16, w: zufall() * 6 })); }
  const pf = (fill, bauen, lw = 3) => { ctx.beginPath(); bauen(ctx); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } };
  function planet(p, z) {
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.ringe) { ctx.save(); ctx.rotate(-0.3); pf(null, (k) => k.ellipse(0, 0, p.r * 1.7, p.r * 0.45, 0, Math.PI, 0), 0); ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 9; ctx.stroke(); ctx.restore(); }
    pf(p.farben[0], (k) => k.arc(0, 0, p.r, 0, 7), 4);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.clip();
    if (p.id === 'heimat') { ctx.fillStyle = p.farben[1]; for (const [x, y, r] of [[-20, -18, 30], [26, 14, 26], [-8, 34, 18]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0.4, 0, 7); ctx.fill(); } }
    else { ctx.fillStyle = p.farben[1]; for (let i = -3; i <= 3; i++) { ctx.globalAlpha = 0.45; ctx.fillRect(-p.r, i * p.r * 0.28 + Math.sin(z + i) * 4, p.r * 2, p.r * 0.12); } ctx.globalAlpha = 1; }
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.arc(p.r * 0.45, p.r * 0.35, p.r * 1.05, 0, 7); ctx.fill();
    if (p.kristalle) for (const [x, y] of [[-20, -10], [12, 18], [24, -24]]) pf('#9ae4ff', (k) => { k.moveTo(x - 6, y + 8); k.lineTo(x, y - 12); k.lineTo(x + 6, y + 8); k.closePath(); }, 2);
    ctx.restore();
    if (p.wolken) for (let i = 0; i < 3; i++) { const w = z * 0.6 + i * 2.1; pf('#ffffff', (k) => k.ellipse(Math.cos(w) * p.r * 0.6, Math.sin(w) * p.r * 0.5, 16, 8, 0, 0, 7), 2); }
    if (p.ringe) { ctx.save(); ctx.rotate(-0.3); ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.45, 0, 0, Math.PI); ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 9; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.78, p.r * 0.5, 0, 0, Math.PI); ctx.stroke(); ctx.restore(); }
    if (p.mond) { const m = mondPos(p); ctx.restore(); ctx.save(); pf('#e8e0f0', (k) => k.arc(m.x, m.y, 22, 0, 7), 3); ctx.restore(); ctx.save(); ctx.translate(p.x, p.y); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.font = '700 30px Philosopher, serif'; ctx.textAlign = 'center'; ctx.strokeText(p.name, 0, p.r + 42); ctx.fillText(p.name, 0, p.r + 42);
    ctx.restore();
  }
  const mondPos = (p) => { const a = PLANETEN[3]; const m = 0.6; return { x: a.x + (p.x - a.x) * m, y: a.y + (p.y - a.y) * m - 150 }; };
  function gleiter(x, y, w, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(w); ctx.scale(s, s);
    for (let i = 0; i < 3; i++) pf(i ? '#ffd25a' : '#ff8a3a', (k) => { k.moveTo(-26, -6 + i * 2); k.lineTo(-48 - Math.random() * 18 - i * 6, 0); k.lineTo(-26, 6 - i * 2); k.closePath(); }, i ? 0 : 2);
    pf('#f2f2f6', (k) => { k.moveTo(-28, -12); k.quadraticCurveTo(10, -18, 34, 0); k.quadraticCurveTo(10, 18, -28, 12); k.closePath(); }, 3);
    pf('#e8432e', (k) => { k.moveTo(-20, -11); k.lineTo(-34, -26); k.lineTo(-8, -13); k.closePath(); }, 2.4); pf('#e8432e', (k) => { k.moveTo(-20, 11); k.lineTo(-34, 26); k.lineTo(-8, 13); k.closePath(); }, 2.4);
    pf('#7bd2ff', (k) => k.ellipse(10, -2, 9, 6, 0, 0, 7), 2.4);
    ctx.restore();
  }
  function lage(z) {
    // Rückgabe: { x, y, w (Winkel), seg, u, karte }
    if (z < INTRO) { const p = PLANETEN[0]; return { x: p.x + 40, y: p.y - p.r - 30, w: 0, seg: -1, u: 0 }; }
    const k = Math.min(PLANETEN.length - 2, Math.floor((z - INTRO) / SEG)); const u = Math.min(1, (z - INTRO - k * SEG) / SEG);
    if (z >= INTRO + SEG * (PLANETEN.length - 1)) { const p = PLANETEN[PLANETEN.length - 1]; return { x: p.x - 40, y: p.y - p.r - 30, w: 0, seg: PLANETEN.length - 2, u: 1, ende: true }; }
    const a = PLANETEN[k], b = PLANETEN[k + 1]; const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const p0 = bahnPunkt(a, b, b.bahn, e), p1 = bahnPunkt(a, b, b.bahn, Math.min(1, e + 0.01));
    return { x: p0.x, y: p0.y, w: Math.atan2(p1.y - p0.y, p1.x - p0.x), seg: k, u };
  }
  function zeichne() {
    const L = lage(t); const ende = t >= INTRO + SEG * (PLANETEN.length - 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#0b1020'); g.addColorStop(1, '#2a1a4a'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    // Kamera: folgt dem Gleiter, am Ende Gesamtansicht
    const kurz = Math.min(W, H); let zoom = Math.max(0.45, Math.min(1.1, kurz / 620)); let cx = L.x, cy = L.y;
    if (ende) { const a = Math.min(1, (t - (INTRO + SEG * (PLANETEN.length - 1))) / 1.4); const zg = Math.min(W / 4300, H / 1150); zoom = zoom + (zg - zoom) * a; cx = L.x + (1750 - L.x) * a; cy = L.y + (0 - L.y) * a; }
    ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, (W / 2 - cx * zoom) * dpr, (H / 2 - cy * zoom) * dpr);
    for (const s of sterne) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.r / zoom, s.r / zoom); } ctx.globalAlpha = 1;
    // Bahnen (gestrichelt), bereits geflogene hell
    for (let k = 1; k < PLANETEN.length; k++) { const a = PLANETEN[k - 1], b = PLANETEN[k]; ctx.save(); ctx.setLineDash([14, 12]); ctx.lineWidth = 4 / zoom * 0.8; ctx.strokeStyle = k - 1 < L.seg || ende ? 'rgba(255,225,74,.85)' : 'rgba(255,255,255,.25)'; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const p = bahnPunkt(a, b, b.bahn, i / 60); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.restore(); }
    for (const f of felsen) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.w + t * 0.4); pf('#8a7a6a', (k) => { k.moveTo(-f.r, 0); k.lineTo(-f.r * 0.4, -f.r * 0.8); k.lineTo(f.r * 0.7, -f.r * 0.6); k.lineTo(f.r, 0.2 * f.r); k.lineTo(0, f.r * 0.8); k.closePath(); }, 2.4); ctx.restore(); }
    for (const p of PLANETEN) planet(p, t);
    gleiter(L.x, L.y, L.w, ende ? 1 / Math.max(0.6, zoom) * 0.8 : 1);
    // Text: Ziel und Bahn
    let txt = 'Start: Heimatwelt';
    if (L.seg >= 0 && !ende) { const b = PLANETEN[L.seg + 1]; txt = `Ziel: ${b.name} · ${b.bahnName}`; } if (ende) txt = 'Viele Planeten, viele Wege';
    if (txt !== zuletztInfo) { info.textContent = txt; zuletztInfo = txt; }
  }
  function schritt(now) {
    if (!laeuft) return; const dt = Math.min(0.05, (now - letzt) / 1000); letzt = now; t += dt; zeichne();
    if (t >= TEASER_DAUER - 0.6 && karte.hidden) zeigeKarte();
    requestAnimationFrame(schritt);
  }
  function zeigeKarte() { karte.hidden = false; karte.classList.add('an'); el.querySelector('.v9-teaser-skip').hidden = true; }
  const api = {
    get offen() { return !el.hidden; }, get zeit() { return t; }, get karteSichtbar() { return !karte.hidden; }, get text() { return el.querySelector('.v9-teaser-text').textContent; }, get info() { return info.textContent; },
    auf() { el.hidden = false; karte.hidden = true; el.querySelector('.v9-teaser-skip').hidden = false; karte.classList.remove('an'); t = 0; groesse(); aufbauen(); laeuft = true; letzt = performance.now(); zeichne(); requestAnimationFrame(schritt); },
    skip() { t = TEASER_DAUER; zeichne(); zeigeKarte(); },
    zu() { if (el.hidden) return; el.hidden = true; laeuft = false; onZu && onZu(); },
    /** Für Tests und Bilder: Zeitpunkt setzen. */
    springe(z) { t = z; zeichne(); if (t >= TEASER_DAUER - 0.6) zeigeKarte(); },
  };
  el.querySelector('.v9-teaser-skip').addEventListener('click', (e) => { e.stopPropagation(); api.skip(); });
  el.querySelector('.v9-teaser-zu').addEventListener('click', (e) => { e.stopPropagation(); api.zu(); });
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  addEventListener('resize', () => { if (!el.hidden) { groesse(); zeichne(); } });
  addEventListener('keydown', (e) => { if (el.hidden) return; if (e.code === 'Escape') { e.stopPropagation(); if (karte.hidden) api.skip(); else api.zu(); } });
  return api;
}
