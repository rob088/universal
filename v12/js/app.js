// Universal V12 · Einstieg: 3D-Welt (three.js r160, lokal unter vendor/three, kein CDN).
// Szenen: Raumhafen (Hub) mit Portalen und Sternenkarte, Raumflug, eigenes Haus, Outfits anprobieren, Garagen + Auto-Gameplay,
// Heidelberg (Platzhalter aus austauschbarer JSON-Karte). Kids-Edition: ?edition=kids. 2D-Ersatz, wenn WebGL fehlt: ?render=2d.
import { lade, speichere, edition, pauseFaellig, qualitaetStufe, SZENEN, SZENEN_NAMEN, kartenPfadErlaubt } from './logik.js';

const url = new URLSearchParams(location.search);
const stand = lade(globalThis.localStorage);
if (url.get('edition') === 'kids') stand.edition = 'kids';
else if (url.get('edition') === 'standard') stand.edition = 'standard';
const ed = edition(stand.edition);
document.documentElement.classList.toggle('kids', ed.id === 'kids');
document.getElementById('edition').textContent = ed.id === 'kids' ? 'Kids-Edition' : 'Standard-Edition';
const kartenPfad = kartenPfadErlaubt(url.get('karte') || '') ? url.get('karte') : './karten/heidelberg-platzhalter.json';

// Öffentliche Schnittstelle (Haken für Aras 3D-Figuren usw.)
const api = window.UniV12 = window.UniV12 || {};
api.version = '12'; api.edition = ed.id; api.stand = stand;
let wartenderBauer = api._wartenderBauer || null;
api.setCharacterBuilder = (fn) => { wartenderBauer = fn; if (api._figur) return api._figur.setzeBauer(fn); return true; };

function webglDa() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}

async function start2D(grund) {
  document.documentElement.classList.add('modus-2d');
  const { starte2D } = await import('./fallback2d.js');
  api.modus = '2d';
  starte2D({ stand, ed, kartenPfad, grund, speichern: () => speichere(localStorage, stand) });
}

async function start3D() {
  const THREE = await import('./three.js');
  const figur = await import('./figur.js');
  const { erstelleEingabe } = await import('./steuerung.js');
  api._figur = figur;
  if (wartenderBauer) figur.setzeBauer(wartenderBauer);

  const leinwand = document.getElementById('welt');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: url.has('aufnahme') }); }
  catch (e) { return start2D('WebGL konnte nicht starten.'); }
  leinwand.addEventListener('webglcontextlost', (e) => { e.preventDefault(); laufen = false; start2D('Die 3D-Ansicht ist abgestürzt.'); });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  let qualitaet = qualitaetStufe(url.get('q') || stand.qualitaet);
  const wendeQualitaetAn = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, qualitaet === 'hoch' ? 2 : 1));
    renderer.shadowMap.enabled = qualitaet === 'hoch'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('qualitaet').textContent = qualitaet === 'hoch' ? 'Grafik: hoch' : 'Grafik: niedrig';
  };
  wendeQualitaetAn();
  const kamera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
  const groesse = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); };
  addEventListener('resize', groesse); groesse();

  const el = (id) => document.getElementById(id);
  const hud = {
    hinweis: (t) => { el('hinweis').textContent = t || ''; },
    aktion: (t) => { el('aktion').textContent = t ? 'E · ' + t : ''; el('aktion').hidden = !t; el('t-aktion').hidden = !t; },
    info: (t) => { el('info').textContent = t || ''; el('info').hidden = !t; },
    meldung(t, ms = 2500) { const m = el('meldung'); m.textContent = t; m.hidden = false; clearTimeout(hud._mt); hud._mt = setTimeout(() => (m.hidden = true), ms); },
    panel(html) { const p = el('panel'); if (html == null) { p.hidden = true; p.innerHTML = ''; return p; } p.innerHTML = html; p.hidden = false; return p; },
    titel: (t) => { el('szenen-titel').textContent = t; document.title = 'Universal V12 · ' + t; },
  };
  const eingabe = erstelleEingabe();
  const ctx = { THREE, renderer, kamera, eingabe, stand, ed, hud, url, kartenPfad, figur,
    get qualitaet() { return qualitaet; },
    speichern: () => speichere(localStorage, stand),
    wechsel: (name, param) => wechsel(name, param) };

  const cache = new Map(); let aktuell = null, aktuellName = '', laufen = true, wechselt = false;
  async function wechsel(name, param) {
    if (!SZENEN.includes(name) || wechselt) return;
    wechselt = true; el('laden').classList.remove('weg'); el('laden').textContent = 'Lade ' + SZENEN_NAMEN[name] + ' …';
    try {
      if (aktuell && aktuell.verlassen) aktuell.verlassen();
      hud.panel(null); hud.aktion(null); hud.info(null);
      if (!cache.has(name)) { const mod = await import(`./szenen/${name}.js`); cache.set(name, await mod.erstelle(ctx)); }
      aktuell = cache.get(name); aktuellName = name; api.szene = name; api.szeneBereit = null;
      hud.titel(SZENEN_NAMEN[name]); hud.hinweis(aktuell.hilfe || '');
      if (aktuell.betreten) await aktuell.betreten(param);
      for (const b of document.querySelectorAll('#menue [data-szene]')) b.classList.toggle('an', b.dataset.szene === name);
      ctx.speichern(); bilderSeitWechsel = 0;
    } catch (e) { console.error(e); hud.meldung('Konnte ' + SZENEN_NAMEN[name] + ' nicht laden.'); }
    el('laden').classList.add('weg'); wechselt = false;
  }
  api.wechsel = (n, p) => wechsel(n, p);
  for (const b of document.querySelectorAll('#menue [data-szene]')) b.addEventListener('click', () => wechsel(b.dataset.szene));
  el('qualitaet').addEventListener('click', () => { qualitaet = qualitaet === 'hoch' ? 'niedrig' : 'hoch'; stand.qualitaet = qualitaet; wendeQualitaetAn(); ctx.speichern(); });
  el('t-aktion').addEventListener('pointerdown', (e) => { e.preventDefault(); eingabe.druecke('e'); setTimeout(() => eingabe.loese('e'), 80); });

  let letzte = performance.now(), zeit = 0, fpsSumme = 0, fpsN = 0, bilderSeitWechsel = 0, letzteErinnerung = stand.pauseMs || 0, speicherUhr = 0;
  function schleife(jetzt) {
    if (!laufen) return;
    requestAnimationFrame(schleife);
    const dt = Math.min(0.1, (jetzt - letzte) / 1000); letzte = jetzt; zeit += dt;
    if (aktuell && !wechselt) {
      aktuell.update(dt, zeit);
      renderer.render(aktuell.szene, aktuell.kamera || kamera);
      if (++bilderSeitWechsel === 8) api.szeneBereit = aktuellName;
    }
    eingabe.rahmenEnde();
    // automatische Qualität (nur wenn "auto")
    fpsSumme += 1 / Math.max(dt, 1e-3); fpsN++;
    if (fpsN >= 120) { const m = fpsSumme / fpsN; fpsSumme = fpsN = 0; if ((url.get('q') || stand.qualitaet) === 'auto') { const q = qualitaetStufe('auto', m); if (q !== qualitaet) { qualitaet = q; wendeQualitaetAn(); } } }
    stand.spielMs += dt * 1000; speicherUhr += dt;
    if (speicherUhr > 10) { speicherUhr = 0; ctx.speichern(); }
    if (pauseFaellig(ed.id, stand.spielMs, letzteErinnerung)) { letzteErinnerung = stand.pauseMs = stand.spielMs; hud.meldung('Zeit für eine kleine Pause! Steh kurz auf und trink etwas.', 8000); }
  }
  const erste = SZENEN.includes(url.get('szene')) ? url.get('szene') : 'hub';
  await wechsel(erste, url.get('ziel') || undefined);
  requestAnimationFrame(schleife);
}

if (url.get('render') === '2d' || !webglDa()) start2D(url.get('render') === '2d' ? '2D-Ansicht gewählt.' : 'Dein Gerät unterstützt kein WebGL.');
else start3D().catch((e) => { console.error(e); start2D('Die 3D-Ansicht konnte nicht laden.'); });
