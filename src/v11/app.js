// Universal V11 · 2D-Weltraum mit Planetenflug im Cockpit-Rahmen, Schiffsdeck mit Stationen, Aufträge, Spielwährung, Kids-Edition.
// Kein Login, kein Mehrspieler, keine Sprache, kein echtes Geld. Spielstand nur lokal (localStorage).
import CSS from './stil.css';
import * as R from './regeln.js';
import { figur, sivaHolo, schiff, planetMalen, cockpitRahmen } from './zeichnen.js';

const $ = (sel, el = document) => el.querySelector(sel);
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v); } for (const c of kids) if (c != null) e.append(c); return e; };
const sp = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; } })();
const EDITION_KEY = 'univ-v11-edition';

export function starteV11() {
  const params = new URLSearchParams(location.search);
  document.head.append(h('style', {}, CSS));
  const cv = document.getElementById('game'); const ctx = cv.getContext('2d');
  const wurzel = h('div', { id: 'v11' }); document.body.append(wurzel);
  let W = 0, H = 0, DPR = 1;
  function groesse() { DPR = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  window.addEventListener('resize', groesse); groesse();

  let gespeichert = R.ladeStand(sp);
  let wunschEdition = params.get('edition') === 'kids' ? 'kids' : params.get('edition') === 'standard' ? 'standard' : (sp.getItem(EDITION_KEY) || 'standard');
  let stand = null, szene = 'start', offen = null, t = 0, letztePause = 0, toastZeit = 0;
  const touch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches) || params.has('touch');

  // ---------- Oberfläche ----------
  const hud = h('div', { class: 'v11-hud', hidden: '' });
  const chips = h('div', { class: 'v11-chips' });
  const knopfe = h('div', { class: 'v11-knopfe' },
    h('button', { class: 'zweit', id: 'v11-deck', onclick: () => wechsel(szene === 'deck' ? 'raum' : 'deck') }, 'Deck'),
    h('button', { class: 'zweit', onclick: () => oeffneMenue() }, '☰ Menü'));
  hud.append(chips, knopfe);
  const auftragZeile = h('div', { class: 'v11-auftrag' });
  const hinweis = h('div', { class: 'v11-hinweis' });
  const toastEl = h('div', { class: 'v11-toast', style: 'opacity:0' });
  const ebene = h('div', { class: 'v11-ebene', hidden: '' });
  // Touch: Joystick (Raum), Pfeile (Deck), Aktionsknöpfe
  const tc = h('div', { class: 'v11-touch', hidden: '' });
  const stick = h('div', { class: 'v11-stick' }); const basis = h('div', { class: 'v11-stick-basis' }); const knauf = h('div', { class: 'v11-stick-knopf' }); basis.append(knauf); stick.append(basis);
  const pfeile = h('div', { class: 'v11-pfeile' });
  const tk = h('div', { class: 'v11-tk' });
  const tAktion = h('button', {}, 'Landen'); const tFeuer = h('button', { class: 'zweit' }, 'Feuer');
  tk.append(tFeuer, tAktion); tc.append(stick, pfeile, tk);
  wurzel.append(hud, auftragZeile, hinweis, toastEl, tc, ebene);

  const tasten = new Set(); let joy = { an: false, x: 0, y: 0 }, touchLinks = false, touchRechts = false, touchFeuer = false;
  const fester = (b, an, aus) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); an(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, aus); };
  const bL = h('button', { class: 'zweit', 'aria-label': 'links' }, '◀'), bR = h('button', { class: 'zweit', 'aria-label': 'rechts' }, '▶'); pfeile.append(bL, bR);
  fester(bL, () => { touchLinks = true; }, () => { touchLinks = false; }); fester(bR, () => { touchRechts = true; }, () => { touchRechts = false; });
  fester(tFeuer, () => { touchFeuer = true; }, () => { touchFeuer = false; });
  tAktion.addEventListener('click', () => aktion());
  let stickId = null, sx0 = 0, sy0 = 0;
  stick.addEventListener('pointerdown', (e) => { stickId = e.pointerId; stick.setPointerCapture(e.pointerId); const r = stick.getBoundingClientRect(); sx0 = e.clientX; sy0 = e.clientY; basis.style.left = (e.clientX - r.left) + 'px'; basis.style.top = (e.clientY - r.top) + 'px'; basis.style.bottom = 'auto'; joy = { an: true, x: 0, y: 0 }; });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId !== stickId) return; let dx = e.clientX - sx0, dy = e.clientY - sy0; const m = Math.hypot(dx, dy), max = 55; if (m > max) { dx *= max / m; dy *= max / m; } knauf.style.transform = `translate(${dx}px,${dy}px)`; joy = { an: true, x: dx / max, y: dy / max }; });
  const stickAus = (e) => { if (e.pointerId !== stickId) return; stickId = null; joy = { an: false, x: 0, y: 0 }; knauf.style.transform = ''; };
  stick.addEventListener('pointerup', stickAus); stick.addEventListener('pointercancel', stickAus);

  window.addEventListener('keydown', (e) => {
    if (offen) { if (e.key === 'Escape') schliesse(); return; }
    if (szene === 'start') return;
    tasten.add(e.key.toLowerCase());
    if (e.key === 'Escape') oeffneMenue();
    else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') aktion();
    else if (e.key === 'q' || e.key === 'Q') wechsel(szene === 'deck' ? 'raum' : 'deck');
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => tasten.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => tasten.clear());
  const taste = (...k) => k.some((x) => tasten.has(x));

  function toast(text) { toastEl.textContent = text; toastEl.style.opacity = 1; toastZeit = t + 2.6; }
  function speichern() { if (stand) { stand.ort = szene === 'raum' ? 'raum' : 'deck'; R.speichereStand(sp, stand); } }
  setInterval(speichern, 10000); window.addEventListener('pagehide', speichern);

  function karte(...inhalt) { ebene.replaceChildren(h('div', { class: 'v11-karte' }, ...inhalt)); ebene.hidden = false; }
  function schliesse() { ebene.hidden = true; offen = null; ebene.replaceChildren(); }
  function oeffne(name, ...inhalt) { offen = name; karte(...inhalt); }
  function setzeEdition(id) { wunschEdition = id; try { sp.setItem(EDITION_KEY, id); } catch { /* */ } document.documentElement.style.setProperty('--u', R.edition(id).uiFaktor); }

  // ---------- Startbildschirm, Figurenwahl, Hilfe ----------
  function figurBild(f, b = 110, hh = 170) { const c = h('canvas', { width: b * 2, height: hh * 2, style: `width:${b}px;height:${hh}px` }); const x = c.getContext('2d'); x.scale(2, 2); figur(x, f, b / 2, hh - 8, (hh - 20) / 135, 0, 1); return c; }
  function startBildschirm() {
    szene = 'start'; hud.hidden = true; tc.hidden = true; auftragZeile.textContent = ''; hinweis.textContent = '';
    setzeEdition(wunschEdition); gespeichert = R.ladeStand(sp);
    const ed = (id, txt) => h('button', { class: wunschEdition === id ? '' : 'zweit', 'data-edition': id, onclick: () => { setzeEdition(id); startBildschirm(); } }, txt);
    oeffne('start',
      h('h1', {}, 'Universal'), h('p', { class: 'v11-klein' }, 'V11 · Weltraum-Abenteuer · interner Test'),
      h('p', {}, 'Fliege mit deinem Raumschiff zu fünf Planeten, erledige Aufträge und verdiene Coins. An Bord warten Bar, Kabine, Garderobe und Händler.'),
      h('div', { class: 'v11-reihe' }, ed('standard', 'Standard'), ed('kids', 'Kids-Edition')),
      R.edition(wunschEdition).id === 'kids' ? h('p', { class: 'v11-klein' }, 'Kids-Edition: nur vorgegebene Sätze, keine Käufe, keine Waffen, Pausen-Erinnerung nach 45 Minuten, größere Knöpfe.') : null,
      h('div', { class: 'v11-spalte' },
        gespeichert ? h('button', { id: 'v11-weiter', onclick: () => spielStarten(gespeichert) }, 'Weiterspielen') : null,
        h('button', { id: 'v11-neu', class: gespeichert ? 'zweit' : '', onclick: () => figurWahl() }, 'Neues Spiel'),
        h('button', { class: 'zweit', onclick: () => hilfe(startBildschirm) }, 'Steuerung')));
  }
  function figurWahl(imSpiel = false) {
    let wahl = imSpiel ? (R.istKleid(stand.figur) ? 'girlfriend_female' : 'user_male') : 'user_male';
    const reihe = h('div', { class: 'v11-wahl' });
    const malen = () => { reihe.replaceChildren(...['user_male', 'girlfriend_female'].map((id) => h('div', { class: wahl === id ? 'an' : '', 'data-figur': id, onclick: () => { wahl = id; malen(); } },
      figurBild(R.FIGUR_VORLAGEN[id]), h('div', {}, id === 'user_male' ? 'Anzug' : 'Kleid')))); };
    malen();
    oeffne('figur', h('h2', {}, imSpiel ? 'Garderobe' : 'Wähle deine Figur'), h('p', { class: 'v11-klein' }, 'Zwei Grund-Outfits, im Code gezeichnet. Wechseln jederzeit an der Garderobe.'), reihe,
      h('div', { class: 'v11-reihe' }, h('button', { id: 'v11-figur-ok', onclick: () => {
        const outfit = wahl === 'user_male' ? 'anzug' : 'kleid';
        if (imSpiel) { stand.outfit = outfit; stand.figur = R.pruefeFigur(R.FIGUR_VORLAGEN[wahl]); speichern(); schliesse(); toast('Outfit gewechselt'); }
        else { const s = R.neuerStand(wunschEdition, outfit); s.figur = R.pruefeFigur(R.FIGUR_VORLAGEN[wahl]); spielStarten(s, true); }
      } }, imSpiel ? 'Anziehen' : 'Los geht es'), h('button', { class: 'zweit', onclick: () => imSpiel ? schliesse() : startBildschirm() }, 'Zurück')));
  }
  function hilfe(zurueck) {
    const z = (a, b) => h('tr', {}, h('td', { html: a }), h('td', {}, b));
    oeffne('hilfe', h('h2', {}, 'Steuerung'),
      h('p', {}, h('b', {}, 'Tastatur')),
      h('table', { class: 'v11-tasten' }, z('<kbd>W</kbd>/<kbd>↑</kbd>', 'Schub (im Deck: –)'), z('<kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd>', 'Drehen (im Deck: laufen)'),
        z('<kbd>S</kbd>/<kbd>↓</kbd>', 'Bremsen'), z('<kbd>Leertaste</kbd>', 'Bordlaser (falls gekauft)'), z('<kbd>E</kbd>/<kbd>Enter</kbd>', 'Landen / Station benutzen'),
        z('<kbd>Q</kbd>', 'Deck ↔ Weltraum'), z('<kbd>Esc</kbd>', 'Menü')),
      h('p', {}, h('b', {}, 'Handy und Tablet')),
      h('p', {}, 'Weltraum: linke Bildhälfte ziehen = Joystick (Richtung und Schub). Rechts: „Landen“ und „Feuer“. Deck: Pfeile ◀ ▶ und „Benutzen“.'),
      h('p', {}, 'Ziel: Lande auf einem Planeten, nimm den Auftrag an und erledige ihn. Der gelbe Pfeil am Rand zeigt zum Ziel. Spielstand wird automatisch gespeichert.'),
      h('div', { class: 'v11-reihe' }, h('button', { onclick: () => { schliesse(); zurueck && zurueck(); } }, 'Verstanden')));
  }
  function oeffneMenue() {
    if (szene === 'start') return;
    oeffne('menue', h('h2', {}, 'Menü'), h('p', { class: 'v11-klein' }, `Edition: ${R.edition(stand.edition).name} · ${stand.tag ? 'Tag' : 'Nacht'}`),
      h('div', { class: 'v11-spalte' }, h('button', { onclick: schliesse }, 'Weiterspielen'),
        h('button', { class: 'zweit', onclick: () => { speichern(); toast('Gespeichert'); schliesse(); } }, 'Speichern'),
        h('button', { class: 'zweit', onclick: () => hilfe(oeffneMenue) }, 'Steuerung'),
        h('button', { class: 'zweit', onclick: () => { speichern(); schliesse(); startBildschirm(); } }, 'Zum Startbildschirm')));
  }
  function onboarding() {
    const schritte = [
      ['Willkommen an Bord!', 'Du bist auf dem Deck deines Raumschiffs. Siva, deine Begleiterin, fliegt mit.'],
      ['Stationen', touch ? 'Lauf mit ◀ ▶ zu einer Station und tippe „Benutzen“: Bar, Kabine (Schlafen), Garderobe, Händler und Brücke.' : 'Lauf mit A/D oder ←/→ zu einer Station und drücke E: Bar, Kabine (Schlafen), Garderobe, Händler und Brücke.'],
      ['Fliegen', touch ? 'An der Brücke startest du. Im Weltraum lenkst du mit dem Joystick links. Nahe an einem Planeten tippst du „Landen“.' : 'An der Brücke startest du. Im Weltraum: W Schub, A/D drehen, S bremsen. Nahe an einem Planeten drückst du E zum Landen.'],
      ['Aufträge', 'Jeder Planet hat Aufträge. Belohnung: Coins und Gutschrift aufs Gehaltskonto. Alles reine Spielwährung.'],
    ];
    let i = 0; const zeig = () => { const [a, b] = schritte[i]; oeffne('tutorial', h('h2', {}, a), h('p', {}, b), h('p', { class: 'v11-klein' }, `${i + 1} / ${schritte.length}`),
      h('div', { class: 'v11-reihe' }, h('button', { id: 'v11-tut-weiter', onclick: () => { if (++i < schritte.length) zeig(); else { stand.tutorial = true; speichern(); schliesse(); } } }, i < schritte.length - 1 ? 'Weiter' : 'Los!'),
        h('button', { class: 'zweit', onclick: () => { stand.tutorial = true; speichern(); schliesse(); } }, 'Überspringen'))); };
    zeig();
  }

  // ---------- Spielzustand ----------
  const deck = { x: 700, dir: 1, phase: 0, breite: 1700 };
  const STATIONEN = [
    { id: 'bruecke', name: 'Brücke', x: 180, farbe: '#6bc8ff' }, { id: 'bar', name: 'Bar', x: 520, farbe: '#ff9f5a' },
    { id: 'garderobe', name: 'Garderobe', x: 860, farbe: '#c9b6f2' }, { id: 'kabine', name: 'Kabine', x: 1180, farbe: '#7fd18b' },
    { id: 'haendler', name: 'Händler', x: 1500, farbe: '#ffe14a' }];
  const stationen = () => STATIONEN.filter((s) => s.id !== 'haendler' || R.ladenSichtbar(stand.edition));
  let ship = { x: 0, y: 0, vx: 0, vy: 0, w: 0, schub: false }, kamera = { x: 0, y: 0 }, sterne = [], asteroiden = [], schuesse = [], objekte = [], gelandet = null, laserCd = 0, trefferCd = 0;
  const zufall = (a, b) => a + Math.random() * (b - a);
  function weltAufbauen() {
    sterne = Array.from({ length: 420 }, () => ({ x: zufall(0, R.WELT.b), y: zufall(0, R.WELT.h), r: zufall(0.5, 2), p: zufall(0, 6) }));
    asteroiden = Array.from({ length: 34 }, () => neuerAsteroid());
  }
  function neuerAsteroid() {
    for (;;) { const a = { x: zufall(0, R.WELT.b), y: zufall(0, R.WELT.h), vx: zufall(-30, 30), vy: zufall(-30, 30), r: zufall(16, 34), w: zufall(0, 6), dw: zufall(-1, 1) };
      if (R.PLANETEN.every((p) => Math.hypot(p.x - a.x, p.y - a.y) > p.r + 260) && Math.hypot(a.x - ship.x, a.y - ship.y) > 400) return a; }
  }
  function spielStarten(s, neu = false) {
    stand = s; setzeEdition(stand.edition); schliesse(); letztePause = stand.spielzeit;
    ship = { x: stand.schiff.x, y: stand.schiff.y, vx: 0, vy: 0, w: stand.schiff.w, schub: false };
    weltAufbauen(); objekteFuerAuftrag(); hud.hidden = false;
    wechsel(stand.ort === 'raum' ? 'raum' : 'deck', true);
    if (neu || !stand.tutorial) onboarding();
    speichern();
  }
  function wechsel(ziel, still = false) {
    if (!stand || offen) return;
    if (ziel === 'raum') { szene = 'raum'; gelandet = null; if (!still) toast('Start frei! Kurs auf einen Planeten.'); }
    else { stand.schiff = { x: ship.x, y: ship.y, w: ship.w }; ship.vx = ship.vy = 0; szene = 'deck'; gelandet = null; }
    $('#v11-deck', hud).textContent = szene === 'deck' ? 'Brücke' : 'Deck';
    tc.hidden = !touch; stick.hidden = szene !== 'raum'; pfeile.hidden = szene !== 'deck'; tFeuer.hidden = !(szene === 'raum' && hatLaser());
    speichern();
  }
  const hatLaser = () => stand.besitz.includes('laser') && R.edition(stand.edition).waffenKaeufe;
  const naechsteStation = () => stationen().find((s) => Math.abs(s.x - deck.x) < 80);
  const naherPlanet = () => R.PLANETEN.find((p) => Math.hypot(p.x - ship.x, p.y - ship.y) < p.r + 90);

  // ---------- Aufträge ----------
  function aktiverAuftrag() { return stand.aktiv ? { ...R.auftrag(stand.aktiv.id), ...(stand.aktiv.wiederholung ? { coins: Math.round(R.auftrag(stand.aktiv.id).coins / 2), gehalt: Math.round(R.auftrag(stand.aktiv.id).gehalt / 2) } : {}), fortschritt: stand.aktiv.fortschritt || 0 } : null; }
  function objekteFuerAuftrag() {
    objekte = []; const a = aktiverAuftrag(); if (!a) return; const p = R.planet(a.ziel);
    if (a.typ === 'sammeln') for (let i = 0; i < a.anzahl - a.fortschritt; i++) { const w = (i / a.anzahl) * Math.PI * 2 + 0.4, d = p.r + zufall(140, 300); objekte.push({ art: 'kristall', x: p.x + Math.cos(w) * d, y: p.y + Math.sin(w) * d }); }
    if (a.typ === 'ringe') for (let i = a.fortschritt; i < a.anzahl; i++) { const w = -Math.PI / 2 + (i / a.anzahl) * Math.PI * 1.6, d = p.r + 260; objekte.push({ art: 'ring', nr: i, x: p.x + Math.cos(w) * d, y: p.y + Math.sin(w) * d }); }
  }
  function auftragText() {
    const a = aktiverAuftrag(); if (!a) return szene === 'raum' ? 'Kein Auftrag: Lande auf einem Planeten und frag nach Arbeit.' : '';
    const z = R.planet(a.ziel).name, g = R.planet(a.geber).name;
    if (a.typ === 'liefern') return `Auftrag „${a.titel}“: Lande auf ${z}.`;
    if (a.typ === 'sammeln') return a.fortschritt >= a.anzahl ? `Alles gesammelt! Lande auf ${g}.` : `Auftrag „${a.titel}“: ${a.fortschritt} / ${a.anzahl} gesammelt bei ${z}.`;
    if (a.typ === 'ringe') return `Auftrag „${a.titel}“: Ring ${a.fortschritt + 1} von ${a.anzahl} bei ${z}.`;
    if (a.typ === 'scannen') return `Auftrag „${a.titel}“: Scan ${Math.min(100, Math.round(a.fortschritt / a.sekunden * 100))} % – bleib im Orbit von ${z}.`;
    return '';
  }
  function zielPunkt() {
    const a = aktiverAuftrag(); if (!a) return null;
    if (a.typ === 'sammeln' && a.fortschritt >= a.anzahl) return R.planet(a.geber);
    if ((a.typ === 'sammeln' || a.typ === 'ringe') && objekte.length) { if (a.typ === 'ringe') return objekte[0]; return objekte.reduce((m, o) => Math.hypot(o.x - ship.x, o.y - ship.y) < Math.hypot(m.x - ship.x, m.y - ship.y) ? o : m); }
    return R.planet(a.ziel);
  }
  function abschliessen() {
    const a = aktiverAuftrag(); R.belohne(stand, a); objekte = []; speichern();
    toast(`Auftrag erledigt! +${a.coins} Coins · +${R.zahl(a.gehalt)} Gehaltskonto`);
  }
  function planetBesuch(p) {
    gelandet = p; ship.vx = ship.vy = 0; const a = aktiverAuftrag();
    if (a && a.typ === 'liefern' && a.ziel === p.id) abschliessen();
    else if (a && a.typ === 'sammeln' && a.fortschritt >= a.anzahl && a.geber === p.id) abschliessen();
    const neu = R.auftragFuer(stand, p.id); const jetzt = aktiverAuftrag();
    oeffne('planet', h('h2', {}, `Gelandet auf ${p.name}`), h('p', { class: 'v11-klein' }, p.text),
      jetzt ? h('p', {}, 'Laufender Auftrag: ', h('b', {}, jetzt.titel), ` – ${jetzt.text}`) : h('p', {}, h('span', { class: 'v11-dialog-wer' }, 'Auftrag: '), h('b', {}, neu.titel + (neu.wiederholung ? ' (nochmal)' : '')), ` – ${neu.text} Belohnung: ${neu.coins} Coins und ${R.zahl(neu.gehalt)} aufs Gehaltskonto.`),
      h('div', { class: 'v11-reihe' },
        jetzt ? null : h('button', { id: 'v11-annehmen', onclick: () => { stand.aktiv = { id: neu.id, wiederholung: neu.wiederholung, fortschritt: 0 }; objekteFuerAuftrag(); speichern(); schliesse(); toast('Auftrag angenommen!'); } }, 'Annehmen'),
        jetzt ? h('button', { class: 'zweit', onclick: () => { stand.aktiv = null; objekte = []; speichern(); schliesse(); toast('Auftrag abgebrochen'); } }, 'Auftrag abbrechen') : null,
        h('button', { class: 'zweit', id: 'v11-abheben', onclick: () => { schliesse(); abheben(); } }, 'Abheben')));
  }
  function abheben() { if (!gelandet) return; const p = gelandet; const w = Math.atan2(ship.y - p.y, ship.x - p.x) || -Math.PI / 2; ship.x = p.x + Math.cos(w) * (p.r + 130); ship.y = p.y + Math.sin(w) * (p.r + 130); ship.w = w; gelandet = null; }

  // ---------- Stationen ----------
  function aktion() {
    if (!stand || offen) return;
    if (szene === 'deck') { const s = naechsteStation(); if (s) station(s.id); }
    else if (szene === 'raum') { const p = naherPlanet(); if (p) planetBesuch(p); }
  }
  function station(id) {
    if (id === 'bruecke') return wechsel('raum');
    if (id === 'garderobe') return figurWahl(true);
    if (id === 'kabine') return oeffne('kabine', h('h2', {}, 'Kabine'), h('p', {}, stand.tag ? 'Ein gemütliches Bett. Schlafen bis zur Nacht? Die Hülle wird dabei repariert.' : 'Schlafen bis zum Morgen? Die Hülle wird dabei repariert.'),
      h('div', { class: 'v11-reihe' }, h('button', { id: 'v11-schlafen', onclick: () => { const tag = R.schlafen(stand); speichern(); schliesse(); toast(tag ? 'Guten Morgen! Ein neuer Tag beginnt.' : 'Gute Nacht! Die Sterne leuchten.'); } }, 'Schlafen'), h('button', { class: 'zweit', onclick: schliesse }, 'Später')));
    if (id === 'bar') return bar('start');
    if (id === 'haendler') return laden();
  }
  function bar(knoten) {
    if (!knoten) return schliesse(); const k = R.BAR[knoten];
    oeffne('bar', h('h2', {}, 'Bar'), h('p', {}, h('span', { class: 'v11-dialog-wer' }, k.wer + ': '), k.text(stand.tag)),
      h('div', { class: 'v11-spalte' }, ...k.wahl.map(([txt, ziel]) => h('button', { class: ziel ? 'zweit' : '', onclick: () => bar(ziel) }, txt))));
  }
  function laden() {
    const zeilen = R.LADEN.filter((i) => R.kaufErlaubt(stand.edition, i)).map((i) => h('div', { class: 'v11-laden-zeile' }, h('div', {}, h('b', {}, i.name), h('div', { class: 'v11-klein' }, i.text)),
      h('button', { disabled: stand.besitz.includes(i.id) || stand.coins < i.coins ? '' : null, onclick: () => { const r = R.kaufe(stand, i.id); toast(r.ok ? `${i.name} an Bord!` : r.grund); speichern(); laden(); wechsel(szene, true); } }, stand.besitz.includes(i.id) ? 'An Bord' : `${i.coins} Coins`)));
    for (const z of zeilen) { const b = z.querySelector('button'); if (b.getAttribute('disabled') === null) b.removeAttribute('disabled'); }
    oeffne('laden', h('h2', {}, 'Händler'), h('p', { class: 'v11-klein' }, `Coins: ${stand.coins} · Gehaltskonto: ${R.zahl(stand.gehalt)} · reine Spielwährung`),
      h('div', { class: 'v11-laden-zeile' }, h('div', {}, h('b', {}, 'Coins tauschen'), h('div', { class: 'v11-klein' }, `${R.zahl(R.TAUSCH.gehalt)} vom Gehaltskonto → ${R.TAUSCH.coins} Coins`)),
        h('button', { onclick: () => { const r = R.tausche(stand); toast(r.ok ? `+${R.TAUSCH.coins} Coins` : r.grund); speichern(); laden(); } }, 'Tauschen')),
      ...zeilen, h('div', { class: 'v11-reihe' }, h('button', { class: 'zweit', onclick: schliesse }, 'Schließen')));
  }

  // ---------- Aktualisieren ----------
  function update(dt) {
    if (!stand || szene === 'start') return;
    if (toastZeit && t > toastZeit) { toastEl.style.opacity = 0; toastZeit = 0; }
    if (offen) return;
    stand.spielzeit += dt;
    if (R.pauseFaellig(stand.edition, stand.spielzeit, letztePause)) { letztePause = stand.spielzeit; oeffne('pause', h('h2', {}, 'Zeit für eine Pause!'), h('p', {}, 'Du spielst schon 45 Minuten. Steh kurz auf, trink etwas und schau aus dem Fenster. Das Raumschiff wartet auf dich.'), h('div', { class: 'v11-reihe' }, h('button', { id: 'v11-pause-ok', onclick: schliesse }, 'Okay'))); return; }
    if (szene === 'deck') {
      const v = (taste('arrowright', 'd') || touchRechts ? 1 : 0) - (taste('arrowleft', 'a') || touchLinks ? 1 : 0);
      if (v) { deck.dir = v; deck.x = Math.max(60, Math.min(deck.breite - 60, deck.x + v * 260 * dt)); deck.phase += dt * 12; } else deck.phase = 0;
      const s = naechsteStation(); hinweis.textContent = s ? (touch ? `${s.name}: „Benutzen“ tippen` : `${s.name}: E drücken`) : '';
      tAktion.textContent = 'Benutzen'; tAktion.hidden = !s;
      auftragZeile.textContent = stand.aktiv ? auftragText() : '';
    } else if (szene === 'raum') raumUpdate(dt);
    chips.replaceChildren(
      h('span', { class: 'v11-chip' }, 'Gehaltskonto ', h('b', {}, R.zahl(stand.gehalt))), h('span', { class: 'v11-chip', id: 'v11-coins' }, 'Coins ', h('b', {}, String(stand.coins))),
      h('span', { class: 'v11-chip' }, 'Hülle ', h('b', {}, Math.round(stand.huelle) + ' %')), h('span', { class: 'v11-chip' }, stand.tag ? '☀ Tag' : '☾ Nacht'),
      stand.edition === 'kids' ? h('span', { class: 'v11-chip' }, 'Kids') : null);
  }
  function raumUpdate(dt) {
    const turbo = stand.besitz.includes('turbo'), max = turbo ? 560 : 420; let schub = 0, dreh = 0, bremse = false;
    if (joy.an && Math.hypot(joy.x, joy.y) > 0.2) { const ziel = Math.atan2(joy.y, joy.x); let d = ziel - ship.w; d = Math.atan2(Math.sin(d), Math.cos(d)); dreh = Math.max(-1, Math.min(1, d * 3)); schub = Math.min(1, Math.hypot(joy.x, joy.y)) * (Math.abs(d) < 1.2 ? 1 : 0.2); }
    if (taste('w', 'arrowup')) schub = 1; if (taste('a', 'arrowleft')) dreh = -1; if (taste('d', 'arrowright')) dreh = 1; if (taste('s', 'arrowdown')) bremse = true;
    ship.w += dreh * 3.4 * dt; ship.schub = schub > 0.05;
    ship.vx += Math.cos(ship.w) * 300 * schub * dt; ship.vy += Math.sin(ship.w) * 300 * schub * dt;
    const reib = bremse ? 2.5 : 0.35; ship.vx -= ship.vx * reib * dt; ship.vy -= ship.vy * reib * dt;
    const v = Math.hypot(ship.vx, ship.vy); if (v > max) { ship.vx *= max / v; ship.vy *= max / v; }
    ship.x = Math.max(40, Math.min(R.WELT.b - 40, ship.x + ship.vx * dt)); ship.y = Math.max(40, Math.min(R.WELT.h - 40, ship.y + ship.vy * dt));
    for (const p of R.PLANETEN) { const d = Math.hypot(ship.x - p.x, ship.y - p.y), m = p.r + 22; if (d < m) { const nx = (ship.x - p.x) / d, ny = (ship.y - p.y) / d; ship.x = p.x + nx * m; ship.y = p.y + ny * m; const dot = ship.vx * nx + ship.vy * ny; if (dot < 0) { ship.vx -= dot * nx * 1.5; ship.vy -= dot * ny * 1.5; } } }
    // Asteroiden
    trefferCd -= dt; laserCd -= dt;
    for (const a of asteroiden) { a.x += a.vx * dt; a.y += a.vy * dt; a.w += a.dw * dt; if (a.x < 0 || a.x > R.WELT.b) a.vx *= -1; if (a.y < 0 || a.y > R.WELT.h) a.vy *= -1;
      const d = Math.hypot(a.x - ship.x, a.y - ship.y); if (d < a.r + 18) { const nx = (ship.x - a.x) / d, ny = (ship.y - a.y) / d; ship.vx = nx * 220; ship.vy = ny * 220;
        if (trefferCd <= 0) { trefferCd = 0.8; if (R.edition(stand.edition).schaden) { stand.huelle -= stand.besitz.includes('schild') ? 5 : 10; toast('Rumms! Asteroid getroffen.'); } else toast('Bumm! Abgeprallt.'); } } }
    if (stand.huelle <= 0) { stand.huelle = 100; stand.coins = Math.max(0, stand.coins - 10); ship.x = R.SCHIFF_START.x; ship.y = R.SCHIFF_START.y; ship.vx = ship.vy = 0; toast('Notlandung! Das Schiff wurde repariert (−10 Coins).'); }
    if (hatLaser() && (taste(' ') || touchFeuer) && laserCd <= 0) { laserCd = 0.25; schuesse.push({ x: ship.x + Math.cos(ship.w) * 30, y: ship.y + Math.sin(ship.w) * 30, vx: Math.cos(ship.w) * 900 + ship.vx, vy: Math.sin(ship.w) * 900 + ship.vy, l: 1 }); }
    for (const s of schuesse) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; for (const a of asteroiden) if (s.l > 0 && Math.hypot(a.x - s.x, a.y - s.y) < a.r) { s.l = 0; a.tot = true; stand.coins += 2; } }
    schuesse = schuesse.filter((s) => s.l > 0); asteroiden = asteroiden.map((a) => a.tot ? neuerAsteroid() : a);
    // Auftragsobjekte
    const a = aktiverAuftrag();
    if (a && a.typ === 'sammeln') for (const o of objekte) if (!o.weg && Math.hypot(o.x - ship.x, o.y - ship.y) < 40) { o.weg = true; stand.aktiv.fortschritt++; toast(`Kristall ${stand.aktiv.fortschritt} / ${a.anzahl}`); }
    if (a && a.typ === 'ringe' && objekte[0] && Math.hypot(objekte[0].x - ship.x, objekte[0].y - ship.y) < 55) { objekte.shift(); stand.aktiv.fortschritt++; if (stand.aktiv.fortschritt >= a.anzahl) abschliessen(); else toast(`Ring ${stand.aktiv.fortschritt} / ${a.anzahl}`); }
    if (a && a.typ === 'scannen') { const p = R.planet(a.ziel), d = Math.hypot(p.x - ship.x, p.y - ship.y); if (d < p.r + 260) { stand.aktiv.fortschritt += dt; if (stand.aktiv.fortschritt >= a.sekunden) abschliessen(); } }
    objekte = objekte.filter((o) => !o.weg);
    const p = naherPlanet(); hinweis.textContent = p ? (touch ? `${p.name}: „Landen“ tippen` : `${p.name}: E zum Landen`) : '';
    tAktion.textContent = 'Landen'; tAktion.hidden = !p; tFeuer.hidden = !hatLaser();
    auftragZeile.textContent = auftragText();
    kamera.x = ship.x; kamera.y = ship.y;
  }

  // ---------- Zeichnen ----------
  function sternHintergrund(cx, cy, nacht) {
    ctx.fillStyle = nacht ? '#03050c' : '#070c1c'; ctx.fillRect(0, 0, W, H);
    for (const s of sterne) { const px = ((s.x - cx * 0.5) % W + W) % W, py = ((s.y - cy * 0.5) % H + H) % H; ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.5 + s.p); ctx.fillStyle = '#fff'; ctx.fillRect(px, py, s.r, s.r); }
    ctx.globalAlpha = 1;
  }
  function zeichneRaum() {
    sternHintergrund(kamera.x, kamera.y, !stand.tag);
    ctx.save(); ctx.translate(W / 2 - kamera.x, H / 2 - kamera.y);
    for (const p of R.PLANETEN) { if (Math.abs(p.x - kamera.x) < W / 2 + p.r * 2 && Math.abs(p.y - kamera.y) < H / 2 + p.r * 2) { planetMalen(ctx, p, p.x, p.y, t); ctx.font = '700 20px Philosopher, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(p.name, p.x, p.y + p.r + 30); } }
    for (const a of asteroiden) { ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.w); ctx.fillStyle = '#8b8575'; ctx.strokeStyle = '#14121c'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 7; i++) { const w = i / 7 * Math.PI * 2, r = a.r * (0.8 + 0.2 * Math.sin(i * 2.3 + a.r)); ctx.lineTo(Math.cos(w) * r, Math.sin(w) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    for (const o of objekte) { if (o.art === 'kristall') { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(t); ctx.fillStyle = '#7fe0ff'; ctx.strokeStyle = '#14121c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 0); ctx.lineTo(0, 14); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
      else { ctx.strokeStyle = o === objekte[0] ? '#ffe14a' : 'rgba(255,225,74,.4)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(o.x, o.y, 36, 0, Math.PI * 2); ctx.stroke(); } }
    ctx.fillStyle = '#ffe14a'; for (const s of schuesse) { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); }
    schiff(ctx, ship.x, ship.y, ship.w, !gelandet && (taste('w', 'arrowup') || (joy.an && Math.hypot(joy.x, joy.y) > 0.2)), t);
    ctx.restore();
    // Zielpfeil am Rand
    const z = zielPunkt();
    if (z) { const dx = z.x - ship.x, dy = z.y - ship.y, d = Math.hypot(dx, dy); if (d > Math.min(W, H) * 0.4) { const w = Math.atan2(dy, dx), r = Math.min(W, H) * 0.38; ctx.save(); ctx.translate(W / 2 + Math.cos(w) * r, H / 2 + Math.sin(w) * r); ctx.rotate(w); ctx.fillStyle = '#ffe14a'; ctx.strokeStyle = '#14121c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -11); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } }
    cockpitRahmen(ctx, W, H, t, !stand.tag);
  }
  function zeichneDeck() {
    const nacht = !stand.tag, boden = H * 0.74, sk = Math.min(1.6, Math.max(0.8, H / 560));
    const kx = Math.max(0, Math.min(deck.breite * sk - W, deck.x * sk - W / 2));
    ctx.fillStyle = nacht ? '#161a2b' : '#2a3350'; ctx.fillRect(0, 0, W, boden);
    ctx.fillStyle = nacht ? '#10131f' : '#1f2640'; ctx.fillRect(0, boden, W, H - boden);
    ctx.fillStyle = '#14121c'; ctx.fillRect(0, boden - 3, W, 6);
    ctx.save(); ctx.translate(-kx, 0);
    // Fenster mit Sternen
    for (let i = 0; i < 6; i++) { const fx = (120 + i * 300) * sk, fy = boden * 0.14, fw = 190 * sk, fh = boden * 0.34; ctx.fillStyle = '#050813'; ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#fff'; for (let k = 0; k < 9; k++) ctx.fillRect(fx + ((k * 53 + i * 17) % 100) / 100 * fw, fy + ((k * 31 + i * 7) % 100) / 100 * fh, 2, 2);
      ctx.strokeStyle = '#14121c'; ctx.lineWidth = 4; ctx.strokeRect(fx, fy, fw, fh); }
    for (const s of stationen()) { const sx = s.x * sk, bw = 120 * sk, bh = 110 * sk; ctx.fillStyle = s.farbe; ctx.strokeStyle = '#14121c'; ctx.lineWidth = 4; ctx.fillRect(sx - bw / 2, boden - bh, bw, bh); ctx.strokeRect(sx - bw / 2, boden - bh, bw, bh);
      ctx.fillStyle = '#14121c'; ctx.font = `700 ${Math.round(18 * sk)}px Philosopher, serif`; ctx.textAlign = 'center'; ctx.fillText(s.name, sx, boden - bh / 2 + 6); }
    const fx = deck.x * sk, fy = boden + (H - boden) * 0.45;
    figur(ctx, stand.figur, fx, fy, 1.15 * sk, deck.phase, deck.dir);
    sivaHolo(ctx, fx - deck.dir * 70 * sk, fy - 130 * sk, t, sk);
    ctx.restore();
    cockpitRahmen(ctx, W, H, t, nacht);
  }
  function zeichneStart() {
    sternHintergrund(t * 20, t * 8, false);
    const x = W * 0.5 + Math.cos(t * 0.3) * W * 0.25, y = H * 0.3 + Math.sin(t * 0.4) * 30;
    schiff(ctx, x, y, Math.PI / 2 + Math.sin(t * 0.3) * 0.2, true, t, 1.4);
  }
  function zeichne() { if (szene === 'raum' && stand) zeichneRaum(); else if (szene === 'deck' && stand) zeichneDeck(); else zeichneStart(); }

  // ---------- Hauptschleife ----------
  sterne = Array.from({ length: 200 }, () => ({ x: zufall(0, 3000), y: zufall(0, 3000), r: zufall(0.5, 2), p: zufall(0, 6) }));
  let letzte = performance.now();
  function schleife(jetzt) {
    const dt = Math.min(0.05, (jetzt - letzte) / 1000); letzte = jetzt; t += dt;
    try { update(dt); zeichne(); } catch (e) { console.error(e); }
    requestAnimationFrame(schleife);
  }
  startBildschirm();
  requestAnimationFrame(schleife);
  const url = new URLSearchParams(location.search);
  if (url.has('test')) window.__v11 = { get stand() { return stand; }, get szene() { return szene; } };
}
