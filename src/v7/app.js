// V9 (auf V7/V8-Basis; große Welt, Siedlung, Epochen, Helfer, Wellen) · Start: Weltwahl (Moderne/Antike) → Figurwahl mit Comic-Karten → Spiel. Oberfläche (HUD, Touch) und Spielschleife.
// Spielstand lokal (src/save, Cloud-Adapter bleibt aus), Google-Anmeldung und Sprechtaste bleiben aus, bis sie eingerichtet sind.
import css from './stil.css';
import { createSpiel } from './spiel.js';
import { createEingabe } from './eingabe.js';
import { createSprechblase } from './dialog.js';
import { createChatFenster } from './chat-ui.js';
import { kartenGrund, zeichneKarte } from './karte.js';
import { FIG, STARTKARTEN, elementeVon, nameVon, rolleVon } from './regeln.js';
import { bilderFuer, zeichneKatze } from './zeichnen.js';
import { baueWelt, T } from './welt.js';
import { createGelaende, createObjektBilder } from './kulisse.js';
import { createSpielstand, lokalerAdapter, konfliktDialog } from '../save/index.js';
import { SCHLUESSEL } from '../save/start.js';
import { createVoice } from '../net/voice/index.js';
import CS from '../dialogues/data/character-select.json' with { type: 'json' };
import { createAbenteuer } from '../v8/abenteuer.js';
import { createStrategie } from '../v9/strategie.js';
import { SCHLUESSEL_V9, migriereV8 } from '../v9/reich.js';

const WELTEN = [
  { id: 'moderne', titel: 'Moderne', zeile: 'Erde, Dorf, Hafen' },
  { id: 'antike', titel: 'Antike', zeile: 'Sonnige Küste, Olivenhain, Akropolis' },
];
const ICON = {
  erde: '<svg viewBox="0 0 40 40"><path d="M4 32 L9 14 L19 8 L31 11 L37 30 Z" fill="#e0b070" stroke="#1b1410" stroke-width="3" stroke-linejoin="round"/><path d="M19 9 L16 20 L22 24 L19 32" fill="none" stroke="#1b1410" stroke-width="2.5" stroke-linecap="round"/></svg>',
  wasser: '<svg viewBox="0 0 40 40"><path d="M20 4 C27 15 32 20 32 26 A12 12 0 0 1 8 26 C8 20 13 15 20 4 Z" fill="#9fd8ff" stroke="#1b1410" stroke-width="3" stroke-linejoin="round"/><path d="M14 27 Q16 32 21 32" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
  feuer: '<svg viewBox="0 0 40 40"><path d="M20 3 C24 12 32 16 31 26 A11 11 0 0 1 9 26 C8 19 13 17 14 10 C17 14 18 16 20 17 C21 12 20 8 20 3 Z" fill="#ffb03a" stroke="#1b1410" stroke-width="3" stroke-linejoin="round"/><path d="M20 21 C23 25 25 27 24 30 A4.5 4.5 0 0 1 16 30 C15 27 18 25 20 21 Z" fill="#fff3a0" stroke="#1b1410" stroke-width="2" stroke-linejoin="round"/></svg>',
  luft: '<svg viewBox="0 0 40 40"><path d="M4 14 H24 A5 5 0 1 0 19 9" fill="none" stroke="#1b1410" stroke-width="7" stroke-linecap="round"/><path d="M4 14 H24 A5 5 0 1 0 19 9" fill="none" stroke="#e8fbfb" stroke-width="3.5" stroke-linecap="round"/><path d="M4 24 H30 A5 5 0 1 1 25 29" fill="none" stroke="#1b1410" stroke-width="7" stroke-linecap="round"/><path d="M4 24 H30 A5 5 0 1 1 25 29" fill="none" stroke="#e8fbfb" stroke-width="3.5" stroke-linecap="round"/></svg>',
};
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const chip = (el) => `<span class="v7-chip" style="--f:${FIG.elemente[el].hell}">${FIG.elemente[el].name}</span>`;

export function starteV7() {
  const params = new URLSearchParams(location.search);
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const root = document.getElementById('v7'); const canvas = document.getElementById('game');
  const geraet = matchMedia('(pointer: coarse)').matches ? 'handy' : 'pc';
  const stand = createSpielstand({ adapter: lokalerAdapter(), geraet, onKonflikt: konfliktDialog });
  // Kleiner Ereignis-Bus für die (unveränderte) V6-Anmeldung: welt:wandel löst den Cloud-Abgleich aus
  const hoerer = {}; const events = { on: (t, f) => (hoerer[t] = hoerer[t] || []).push(f), emit: (t, d) => (hoerer[t] || []).forEach((f) => f(d)) };
  // Welt und Figur zusätzlich in die bisherigen Speicherstellen schreiben, die der Cloud-Abgleich (src/save/start.js) kennt
  const merke = (welt, figur) => { try { localStorage.setItem(SCHLUESSEL.welt, welt === 'moderne' ? 'erde' : welt); localStorage.setItem(SCHLUESSEL.figur, figur); } catch (_) { /* gesperrt */ } events.emit('welt:wandel', { welt }); };

  const sicher = (() => { try { const k = '__v7probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (_) { return null; } })();
  migriereV8(sicher); // V9: V8-Fortschritt (EP, Aufträge, Entdecktes) einmalig übernehmen, V8-Schlüssel bleiben stehen
  const spiel = createSpiel(canvas, { speicher: sicher, entdeckenSchluessel: SCHLUESSEL_V9.entdeckt, lite: params.get('lite') === '1' });
  let v9 = null; // V9-Aufbau (siehe unten)
  const ein = createEingabe(window);
  const flaeche = h('div', 'v7-flaeche'); root.appendChild(flaeche); ein.flaeche(flaeche);
  root.appendChild(h('div', 'v7-rahmen'));
  const wechsel = h('div', 'v7-wechsel'); root.appendChild(wechsel);

  // ---------- HUD ----------
  const hud = h('div', 'v7-hud'); hud.hidden = true; root.appendChild(hud);
  const wer = h('div', 'v7-wer', '<canvas width="80" height="80"></canvas><div><b></b><small></small></div>'); hud.appendChild(wer);
  const acts = h('div', 'uvt-acts'); hud.appendChild(acts);
  const kWelt = h('button', '', 'Welt'); kWelt.type = 'button'; kWelt.setAttribute('aria-label', 'Welt wählen');
  const kFigur = h('button', '', 'Figur'); kFigur.type = 'button'; kFigur.setAttribute('aria-label', 'Figur wählen');
  acts.append(kWelt, kFigur);
  const elBox = h('div', 'v7-elemente'); hud.appendChild(elBox);
  const reden = h('button', 'v7-knopf v7-reden', 'Reden'); reden.type = 'button'; reden.hidden = true; hud.appendChild(reden);
  if (geraet === 'handy') document.body.classList.add('v7-touch');
  const hilfe = h('div', 'v7-hilfe', geraet === 'handy' ? 'Links ziehen: laufen · Knöpfe: Element, Ausweichen, Sammeln' : 'WASD/Pfeile: laufen · 1–4: Element · Leertaste: ausweichen · F: sammeln · B: Siedlung · E: reden · Q: Aufträge'); hud.appendChild(hilfe);
  // Erkunden: Mini-Karte, Zähler, Gruppe, Hinweis bei Entdeckungen (V7-Ausbau)
  const mini = h('button', 'v7-mini', '<canvas></canvas><span class="v7-zaehler"></span>'); mini.type = 'button'; mini.setAttribute('aria-label', 'Karte öffnen (M)'); hud.appendChild(mini);
  const gruppeEl = h('div', 'v7-gruppe'); hud.appendChild(gruppeEl);
  const toast = h('div', 'v7-toast'); toast.hidden = true; hud.appendChild(toast);
  const stick = h('div', 'v7-stick', '<div class="v7-stick-knopf"></div>'); hud.appendChild(stick); ein.stickEinbauen(stick);
  const elKnoepfe = {};
  function hudFuerFigur(f) {
    wer.querySelector('b').textContent = nameVon(f);
    wer.querySelector('small').textContent = [rolleVon(f), elementeVon(f).map((e) => FIG.elemente[e].name).join(', ')].filter(Boolean).join(' · ');
    const c = wer.querySelector('canvas'); const x = c.getContext('2d'); x.clearRect(0, 0, 80, 80); const b = bilderFuer(f, 2.4).vorn[0]; x.drawImage(b.c, 40 - b.ox, 40 - b.oy + 82);
    elBox.innerHTML = ''; for (const k in elKnoepfe) delete elKnoepfe[k];
    for (const e of elementeVon(f)) {
      const k = h('button', 'v7-el', `${ICON[e]}<span class="v7-taste">${FIG.elemente[e].taste}</span><span class="v7-ab"></span>`); k.type = 'button';
      k.style.setProperty('--f', FIG.elemente[e].farbe); k.dataset.element = e; k.setAttribute('aria-label', `${FIG.elemente[e].faehigkeitName} (${FIG.elemente[e].name}, Taste ${FIG.elemente[e].taste})`);
      k.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); const r = spiel.wirke(e); if (r && r.ok && ev.pointerType !== 'mouse' && navigator.vibrate) { try { navigator.vibrate(12); } catch (_) { /* */ } } k.classList.remove('druck'); void k.offsetWidth; k.classList.add('druck'); });
      elBox.appendChild(k); elKnoepfe[e] = k;
    }
    elBox.style.gridTemplateColumns = `repeat(${Math.min(2, elementeVon(f).length)}, auto)`;
  }
  spiel.onAbgelehnt = (e, grund) => { const k = elKnoepfe[e]; if (k && grund !== 'abklingen') { k.classList.remove('nein'); void k.offsetWidth; k.classList.add('nein'); } };

  // ---------- Karte ----------
  const gross = h('div', 'v7-karte-gross v7-raster', '<div class="v7-karte-rahmen"><h2 class="v7-held">Karte</h2><span class="v7-karte-zahl"></span><button type="button" class="v7-knopf v7-karte-x" aria-label="Karte schließen">✕</button><canvas></canvas></div>');
  gross.hidden = true; gross.style.setProperty('--c', '#ffcf3f'); root.appendChild(gross);
  let grund = null, grundWelt = null;
  const holeGrund = () => { if (spiel.welt && grundWelt !== spiel.welt) { grund = kartenGrund(spiel.welt); grundWelt = spiel.welt; } return grund; };
  const figurPunkte = () => spiel.figurenNpc.map((f) => ({ x: f.x, y: f.y, gruppe: spiel.gruppe.hat(f.art) }));
  function zeichneMini() {
    if (!spiel.welt) return; const cv = mini.querySelector('canvas'); const r = cv.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(r.width * d), H = Math.round(r.height * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const x = cv.getContext('2d'); const s = W / 72; // V9: Ausschnitt (72 Kacheln breit) um die Spielfigur statt der ganzen großen Welt
    const px = spiel.spieler.x / T, py = spiel.spieler.y / T; const ox = Math.min(0, Math.max(W - spiel.welt.w * s, W / 2 - px * s)), oy = Math.min(0, Math.max(H - spiel.welt.h * s, H / 2 - py * s));
    x.fillStyle = '#2f86c8'; x.fillRect(0, 0, W, H);
    zeichneKarte(x, { grund: holeGrund(), welt: spiel.welt, s, ox, oy, spieler: spiel.spieler, figuren: figurPunkte(), ent: spiel.ent, dpr: d, sicht: spiel.sicht(), ...(v9 ? v9.kartenOpts(false) : {}) });
  }
  function zaehlerText() { const z = spiel.ent.zaehler(); return `Orte ${z.orte}/${z.orteGesamt} · Funde ${z.funde}/${z.fundeGesamt}`; }
  function zeigeZaehler() { mini.querySelector('.v7-zaehler').textContent = zaehlerText(); gross.querySelector('.v7-karte-zahl').textContent = zaehlerText(); }
  function karteAuf() {
    if (!spiel.welt) return; chatF.zu(); blase.zu(); gross.hidden = false; spiel.pausiert = true; ein.loslassen(); ein.an = false; zeigeZaehler();
    requestAnimationFrame(() => {
      const cv = gross.querySelector('canvas'); const r = cv.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
      const x = cv.getContext('2d'); const s = Math.min(cv.width / spiel.welt.w, cv.height / spiel.welt.h); x.fillStyle = '#2f86c8'; x.fillRect(0, 0, cv.width, cv.height);
      zeichneKarte(x, { grund: holeGrund(), welt: spiel.welt, s, ox: (cv.width - spiel.welt.w * s) / 2, oy: (cv.height - spiel.welt.h * s) / 2, spieler: spiel.spieler, figuren: figurPunkte(), ent: spiel.ent, dpr: d, voll: true, ...(v9 ? v9.kartenOpts(true) : {}) });
    });
    if (v9) v9.karteReise(gross, karteZu); // V9: Schnellreise zu aktivierten Reisesteinen
  }
  function karteZu() { if (gross.hidden) return; gross.hidden = true; spiel.pausiert = false; ein.an = true; }
  mini.addEventListener('click', (e) => { e.stopPropagation(); karteAuf(); });
  mini.addEventListener('pointerdown', (e) => e.stopPropagation());
  gross.querySelector('.v7-karte-x').addEventListener('click', (e) => { e.stopPropagation(); karteZu(); });
  gross.addEventListener('click', (e) => { if (e.target === gross) karteZu(); });
  let toastT = null;
  function melde(text) { toast.textContent = text; toast.hidden = false; toast.classList.remove('neu'); void toast.offsetWidth; toast.classList.add('neu'); clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, 2600); }
  spiel.onEntdeckt = (n) => { melde(n.typ === 'ort' ? `Entdeckt: ${n.name}` : `Gefunden: ${n.name}`); zeigeZaehler(); };
  spiel.onGruppe = (liste) => {
    gruppeEl.textContent = '';
    for (const a of liste) { const c = h('span', 'v7-gruppe-chip'); c.textContent = nameVon(a); gruppeEl.appendChild(c); }
    gruppeEl.hidden = !liste.length;
  };

  // ---------- Sprechblasen ----------
  const blase = createSprechblase(root, {
    zustand: () => ({ figure: spiel.figur, trades: 1, total: { fell: 1 }, res: {}, done: {} }), // V7: kein Handels-Auftrag, der Kapitän nimmt gleich mit
    speicher: localStorage,
    hooks: { schiffReise: (e) => reise(e.ziel === 'erde' ? 'moderne' : 'antike') },
    onZu: () => { spiel.pausiert = false; ein.an = true; },
  });
  const chatF = createChatFenster(root, {
    spiel,
    onAuf: () => { blase.zu(); ein.loslassen(); ein.an = false; spiel.hinweisAus = true; },
    onZu: () => { spiel.hinweisAus = false; if (gross.hidden) ein.an = true; },
    onDialog: (art) => { if (art === 'magiceric') { const e = spiel.figurEnt(art); spiel.pausiert = true; ein.loslassen(); ein.an = false; blase.open('eric-huette', () => spiel.kopf(e)); } },
  });
  function sprich() {
    if (chatF.offen) { chatF.zu(); return; }
    if (blase.offen) { blase.zu(); return; }
    const g = spiel.gespraech(); if (!g) return;
    if (g.chat) { chatF.auf(g.chat); return; }
    if (g.baum) { spiel.pausiert = true; ein.loslassen(); ein.an = false; blase.open(g.baum, () => spiel.kopf(g.ent)); }
    else blase.kurz(g.kurz.name, g.kurz.zeile, () => spiel.kopf(g.ent));
  }
  reden.addEventListener('click', (e) => { e.stopPropagation(); sprich(); });
  ein.onReden = sprich; ein.onElement = (e) => spiel.wirke(e);
  ein.onZahl = (z) => blase.zahl(z);
  ein.onEsc = () => { if (!gross.hidden) karteZu(); else if (chatF.offen) chatF.zu(); else if (blase.offen) blase.zu(); };
  ein.onKarte = () => { if (ab8.offen || (v9 && v9.offen)) return; if (gross.hidden) karteAuf(); else karteZu(); };
  function reise(ziel) {
    wechsel.classList.add('zu');
    chatF.zu(); setTimeout(() => { spiel.ladeWelt(ziel, 'anleger'); ab8.betreten(ziel); v9.betreten(); zeigeZaehler(); stand.aendern({ welt: ziel }); merke(ziel, spiel.figur); wechsel.classList.remove('zu'); }, 480);
  }

  // ---------- V8: Abenteuer (Aufträge, Kampf, Stufen) ----------
  const ab8 = createAbenteuer({ root, hud, wer, acts, spiel, ein, speicher: sicher, melde, reise, test: params.has('test'), schluessel: SCHLUESSEL_V9 });

  // ---------- Sprechtaste (aus, bis voice.json eingeschaltet ist) ----------
  createVoice({ events: { emit() {} }, input: { get enabled() { return ein.an; } } }, { kanal: { send() {} } });

  // ---------- Startbildschirme ----------
  const wWahl = h('div', 'v7-start v7-raster'); wWahl.style.setProperty('--c', '#4aa6e0');
  wWahl.innerHTML = '<h1 class="v7-held">Welt wählen</h1><div class="v7-welten"></div>';
  const fWahl = h('div', 'v7-start v7-raster'); fWahl.style.setProperty('--c', '#ffcf3f'); fWahl.hidden = true;
  fWahl.innerHTML = `<h1 class="v7-held">${CS.ui.titel}</h1><p class="v7-unter">${CS.ui.frage}</p><div class="v7-karten"></div><div class="v7-start-fuss"><button type="button" class="v7-knopf" data-a="zurueck">Welt</button><button type="button" class="v7-knopf v7-los" data-a="los" disabled>${CS.ui.bestaetigen}</button></div>`;
  root.append(wWahl, fWahl);
  // ---------- V9: Aufbau, Siedlung, Epochen, Helfer, Wellen, Schnellreise, V10-Vorschau ----------
  v9 = createStrategie({ root, hud, spiel, ein, speicher: sicher, melde, ab8, wechsel, test: params.has('test'), lite: params.get('lite') === '1', startBox: wWahl });
  const alt = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const wAlt = alt(SCHLUESSEL.welt) === 'erde' ? 'moderne' : alt(SCHLUESSEL.welt);
  let gewWelt = [stand.stand.welt, wAlt].find((w) => WELTEN.some((x) => x.id === w)) || null;
  let gewFigur = [stand.stand.figur, alt(SCHLUESSEL.figur)].find((f) => STARTKARTEN.includes(f)) || null;
  const dpr = Math.min(2, devicePixelRatio || 1);
  for (const w of WELTEN) {
    const b = h('button', 'v7-welt', `<canvas></canvas><span class="v7-titel v7-held">${w.titel}</span><span class="v7-zeile">${w.zeile}</span>`); b.type = 'button'; b.dataset.welt = w.id;
    b.addEventListener('click', () => { gewWelt = w.id; wWahl.hidden = true; zeigeFiguren(); });
    wWahl.querySelector('.v7-welten').appendChild(b);
  }
  function weltVorschau(cv, id) {
    const r = cv.getBoundingClientRect(); cv.width = Math.max(10, Math.round(r.width * dpr)); cv.height = Math.max(10, Math.round(r.height * dpr));
    const wl = baueWelt(id); const s = (cv.height / ((id === 'antike' ? 13 : 17) * T)); const g = createGelaende(wl); g.setSkala(s); const ob = createObjektBilder(); ob.setSkala(s);
    const cx = (id === 'antike' ? 44 : 40.5) * T, cy = (id === 'antike' ? 13 : 31) * T; const kx = cx - cv.width / s / 2, ky = cy - cv.height / s / 2;
    const x = cv.getContext('2d'); g.zeichne(x, kx, ky, cv.width / s, cv.height / s);
    for (const o of wl.obj.filter((o) => o.x > kx - 6 * T && o.x < kx + cv.width / s + 6 * T && o.y > ky - 2 * T && o.y < ky + cv.height / s + 6 * T).sort((a, b) => a.y - b.y)) { const bi = ob.bild(o, id); x.drawImage(bi.c, Math.round((o.x - kx) * s - bi.ox), Math.round((o.y - ky) * s - bi.oy)); }
  }
  function zeigeFiguren() {
    fWahl.hidden = false; const box = fWahl.querySelector('.v7-karten'); box.innerHTML = '';
    for (const id of STARTKARTEN) {
      const els = elementeVon(id);
      const k = h('button', 'v7-karte', `<div class="v7-bild v7-raster" style="--c:${FIG.elemente[els[0]].hell}"><canvas></canvas></div><div class="v7-name">${nameVon(id)}</div><div class="v7-rolle">${rolleVon(id)}</div><div class="v7-chips">${els.map(chip).join('')}</div>`);
      k.type = 'button'; k.dataset.figur = id; k.setAttribute('aria-pressed', String(id === gewFigur));
      k.addEventListener('click', () => { gewFigur = id; box.querySelectorAll('.v7-karte').forEach((x) => x.setAttribute('aria-pressed', String(x === k))); fWahl.querySelector('[data-a="los"]').disabled = false; });
      k.addEventListener('dblclick', () => starten());
      box.appendChild(k);
    }
    fWahl.querySelector('[data-a="los"]').disabled = !gewFigur;
    requestAnimationFrame(() => box.querySelectorAll('.v7-karte').forEach((k) => kartenBild(k.querySelector('canvas'), k.dataset.figur)));
  }
  function kartenBild(cv, id) {
    const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const s = Math.min(cv.height / 70, cv.width / 46); const b = bilderFuer(id, s).vorn[0]; const x = cv.getContext('2d');
    const fx = id === 'maya' ? cv.width * 0.42 : cv.width / 2, fy = cv.height * 0.93;
    x.drawImage(b.c, Math.round(fx - b.ox), Math.round(fy - b.oy));
    if (id === 'maya') { x.save(); x.translate(cv.width * 0.78, fy); x.scale(s * 1.1, s * 1.1); x.lineJoin = 'round'; x.lineCap = 'round'; x.scale(-1, 1); zeichneKatze(x, 0, false); x.restore(); }
  }
  fWahl.querySelector('[data-a="zurueck"]').addEventListener('click', () => { fWahl.hidden = true; wWahl.hidden = false; });
  fWahl.querySelector('[data-a="los"]').addEventListener('click', () => starten());
  function starten() {
    if (!gewWelt || !gewFigur) return;
    fWahl.hidden = true; wWahl.hidden = true; hud.hidden = false;
    chatF.zu(); karteZu(); spiel.setzeFigur(gewFigur); spiel.ladeWelt(gewWelt, 'start'); hudFuerFigur(gewFigur); ab8.betreten(gewWelt); v9.betreten(); zeigeZaehler();
    merke(gewWelt, gewFigur);
    stand.aendern({ welt: gewWelt, figur: gewFigur, elemente: Object.fromEntries(elementeVon(gewFigur).map((e) => [e, 1])) });
    spiel.pausiert = false; ein.an = true; setTimeout(() => hilfe.classList.add('weg'), 9000);
  }
  kWelt.addEventListener('click', () => { blase.zu(); chatF.zu(); karteZu(); hud.hidden = true; spiel.pausiert = true; wWahl.hidden = false; requestAnimationFrame(() => wWahl.querySelectorAll('canvas').forEach((c) => weltVorschau(c, c.parentElement.dataset.welt))); });
  kFigur.addEventListener('click', () => { blase.zu(); chatF.zu(); karteZu(); hud.hidden = true; spiel.pausiert = true; gewWelt = spiel.welt ? spiel.welt.id : gewWelt; zeigeFiguren(); });

  // ---------- Größe, Schleife ----------
  function groesse() { spiel.groesse(); }
  addEventListener('resize', groesse); groesse();
  requestAnimationFrame(() => wWahl.querySelectorAll('canvas').forEach((c) => weltVorschau(c, c.parentElement.dataset.welt)));
  let letzt = performance.now(), n = 0, acc = 0, posT = 0;
  function schleife(t) {
    const dt = Math.min(0.05, (t - letzt) / 1000); letzt = t; n++; acc += dt; if (acc >= 1) { spiel.setFps(Math.round(n / acc)); n = 0; acc = 0; }
    if (!hud.hidden || spiel.welt) {
      spiel.update(dt, ein.richtung()); if (spiel.welt && !hud.hidden) { ab8.tick(dt); v9.tick(dt); } spiel.zeichne(); blase.update(dt, innerWidth, innerHeight);
      reden.hidden = !spiel.naechster || blase.offen || chatF.offen || hud.hidden;
      if (n % 4 === 0 && !hud.hidden) zeichneMini();
      for (const [e, k] of Object.entries(elKnoepfe)) k.querySelector('.v7-ab').style.setProperty('--a', spiel.ab.anteil(e, spiel.zeit).toFixed(3));
      posT += dt; if (posT > 5 && spiel.welt) { posT = 0; stand.aendern({ position: { x: Math.round(spiel.spieler.x), y: Math.round(spiel.spieler.y) } }); }
    }
    requestAnimationFrame(schleife);
  }
  requestAnimationFrame(schleife);
  const lad = document.getElementById('loading'); if (lad) { lad.classList.add('gone'); setTimeout(() => lad.remove(), 500); }

  // Direktstart für Tests und Links: ?welt=moderne|antike&figur=<id>
  const pw = params.get('welt'), pf = params.get('figur');
  if (pw && WELTEN.some((w) => w.id === pw)) { gewWelt = pw; wWahl.hidden = true; if (pf && STARTKARTEN.includes(pf)) { gewFigur = pf; starten(); } else zeigeFiguren(); }

  if ('serviceWorker' in navigator && !params.has('test') && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});

  if (params.has('test')) {
    window.__v7 = { spiel, blase, stand, ein,
      zustand: () => ({ welt: spiel.welt && spiel.welt.id, figur: spiel.figur, x: spiel.spieler.x / T, y: spiel.spieler.y / T, fps: spiel.fps, log: spiel.log.slice(),
        objekte: spiel.welt ? spiel.welt.obj.map((o) => ({ id: o.id, art: o.art, zustand: o.zustand, x: o.x / T, y: o.y / T })) : [],
        monster: spiel.monster.map((m) => ({ id: m.id, leben: m.leben, tot: m.tot, x: m.x / T, y: m.y / T })),
        figuren: spiel.figurenNpc.map((f) => ({ art: f.art, x: f.x / T, y: f.y / T, fuehrer: f.fuehrer })),
        elementKnoepfe: Object.keys(elKnoepfe), blase: blase.offen, messung: spiel.messung(),
        welt_groesse: spiel.welt ? { w: spiel.welt.w, h: spiel.welt.h } : null, zaehler: spiel.ent.zaehler(), gruppe: spiel.gruppe.liste,
        chat: { offen: chatF.offen, partner: chatF.partner, verlauf: chatF.chat.verlauf.slice() }, blasen: [...spiel.blasen.entries()].map(([w, b]) => ({ wer: w, text: b.text, emote: b.emote })), karte: !gross.hidden }),
      chatAuf: (art) => chatF.auf(art), chatZu: () => chatF.zu(), phrase: (id) => chatF.phrase(id), emote: (id) => chatF.emote(id), frei: (t) => chatF.frei(t),
      karteAuf, karteZu, entdeckenZuruecksetzen: () => { spiel.ent.zuruecksetzen(); zeigeZaehler(); },
      teleport(tx, ty, fx = 0, fy = 1) { spiel.spieler.x = tx * T; spiel.spieler.y = ty * T; spiel.spieler.fx = fx; spiel.spieler.fy = fy; },
      wirke: (e) => spiel.wirke(e), sprich, waehle: (i) => blase.waehle(i), starten: (w, f) => { gewWelt = w; gewFigur = f; starten(); },
    };
  }
  return { events, spiel };
}
