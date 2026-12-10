// V7/V8 · Spielkern: Welt, Figuren, Gegner, Elemente, Kamera und Zeichnen (Canvas2D, Draufsicht im Comic-Stil).
// V8: Kampf mit Element-Schwächen, Gegner-Verhalten (streifen, jagen, ausholen), Herzen, Rastplatz, Zwischengegner, Zielpfeil.
// V9: große Welt (Objekt-Raster zum Ausblenden), Ausweichrolle, Element-Kombos, Fernkampf-/Heiler-Wildlinge, Gefahrenstufen,
// Geschosse, Wellen-Wildlinge und Ziele der Siedlung (Helfer, Gebäude) über Haken (zusatzZiele, sortierZusatz …).
import { baueWelt, T, istFest, blockSetzen } from './welt.js';
import { createEntdecken } from './entdecken.js';
import { createGelaende, createObjektBilder, zeichneFlamme } from './kulisse.js';
import { bilderFuer, INK } from './zeichnen.js';
import { createEffekte, LAUT } from './effekte.js';
import { GEGNER, BOSSE, artVon, lebenVon, schadenAn, gegnerSchaden, grundSchaden, abklingFaktor } from '../v8/regeln8.js';
import { zeichneGegner, zeichneZahl, zeichneZielpfeil } from '../v8/gegner.js';
import { stufeLeben, stufeSchaden, ausholZeit, AUSWEICHEN, KOMBO_FENSTER, komboAus, serienBonus } from '../v9/regeln9.js';
import { FIG, elementeVon, pruefeWirken, createAbklingen, trifft, wirkung, REICHWEITE, SCHUB, imKegel, abstandZurStrecke, nameVon, rolleVon, paarVon } from './regeln.js';

const TEMPO = 4.4 * T, NPC_TEMPO = 2 * T;
const ZIELE = { erde: ['fels'], wasser: ['feuer'], feuer: ['dornen', 'schale'], luft: ['laub'] };
// V8: Gegner-Rudel je Lagerplatz (Welt-Lagerplätze aus V7: monsterOrte), Versatz in Kacheln
const RUDEL = {
  moderne: [['glutling', 'boeling'], ['pfuetzling', 'brocken', 'glutling'], ['boeling', 'brocken']],
  antike: [['brocken', 'glutling', 'boeling'], ['pfuetzling', 'boeling'], ['glutling', 'pfuetzling', 'brocken']],
};
const VERSATZ = [[0, 0], [1.7, 0.9], [-1.5, 1.1]];
const BOSS_ORT = { sturmkoloss: { welt: 'moderne', x: 91, y: 19 }, glutkoloss: { welt: 'antike', x: 88, y: 20 } };

export function createSpiel(canvas, o = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const eff = createEffekte();
  const obild = createObjektBilder();
  let welt = null, gel = null, figur = null;
  const ab = createAbklingen();
  const spieler = { id: 'spieler', art: 'doris', x: 0, y: 0, fx: 0, fy: 1, laeuft: false, bildT: 0, wirkT: 0, wirkEl: null, leben: 5, maxLeben: 5, schutzT: 0, trefferT: 0, kvx: 0, kvy: 0, ruheT: 0 };
  let stufe = 1, checkpoint = null, niederlageT = 0; const zahlen = [];
  const geschosse = []; let raster = new Map(), zusatz = []; const RCH = 8 * T; // V9
  let figurenNpc = [], dialogNpc = [], monster = [], katze = null;
  let zeit = 0, breite = 0, hoehe = 0, dpr = 1, zoom = 1, skala = 1, kx = 0, ky = 0;
  const sprites = new Map(); let spriteSkala = 0;
  const log = []; const fpsL = []; let fps = 0;
  const ent = createEntdecken(o.speicher, o.entdeckenSchluessel);
  let gruppe = []; // Arten, die der Spielerfigur folgen (Reihenfolge = Kette)
  const blasen = new Map(); // wer ('spieler' oder Art) → { text, emote, t, dauer }
  let wackel = 0, wackelStark = 0, staubT = 0; const kam = { x: 0, y: 0 }; // Kamera rückt etwas zur Gruppe, damit sie im Bild bleibt
  const api = { log, ent, get fps() { return fps; }, get welt() { return welt; }, get figur() { return figur; }, spieler, eff, ab,
    get monster() { return monster; }, get figurenNpc() { return figurenNpc; }, get dialogNpc() { return dialogNpc; }, get zeit() { return zeit; },
    pausiert: false, onWirken: null, onAbgelehnt: null, onNaehe: null, onEntdeckt: null, onGruppe: null,
    // V8-Rückrufe
    onSpielerTreffer: null, onNiederlage: null, onBesiegt: null, onGegnerTreffer: null, onStampf: null, zielPunkt: null, lite: !!o.lite };

  // ---------- Aufbau ----------
  function bild(art) {
    if (spriteSkala !== skala) { sprites.clear(); spriteSkala = skala; }
    let b = sprites.get(art); if (!b) { b = bilderFuer(art, skala); sprites.set(art, b); } return b;
  }
  function figurEnt(art, p, extra = {}) { return { id: art, art, x: p.x, y: p.y, heim: { ...p }, fx: 0, fy: 1, laeuft: false, bildT: Math.random(), wirkT: 0, ziel: null, warte: Math.random() * 2, ...extra }; }
  api.ladeWelt = (id, ort = 'start') => {
    welt = baueWelt(id); gel = createGelaende(welt); gel.setSkala(skala); eff.leeren();
    const p = ort === 'anleger' ? welt.anleger : welt.start; spieler.x = p.x; spieler.y = p.y; spieler.fx = 0; spieler.fy = ort === 'anleger' ? -1 : 1;
    dialogNpc = welt.npc.map((n) => ({ ...n, fx: 0, fy: 1, laeuft: false, bildT: 0, wirkT: 0, heim: { x: n.x, y: n.y } }));
    monster = []; let n = 0; geschosse.length = 0;
    if (welt.lager) welt.lager.forEach((mo) => mo.typen.forEach((typ, j) => { // V9: Lager mit gemischten Typen und Gefahrenstufe
      const v = VERSATZ[j % 3]; const p = freierPlatz(mo.x + v[0] * T + (j > 2 ? T : 0), mo.y + v[1] * T, mo);
      monster.push(gegnerEnt('monster:' + id + ':' + n++, typ, p, mo.stufe || 1));
    }));
    else welt.monsterOrte.forEach((mo, i) => (RUDEL[id] || RUDEL.moderne)[i % 3].forEach((typ, j) => {
      const p = freierPlatz(mo.x + VERSATZ[j][0] * T, mo.y + VERSATZ[j][1] * T, mo);
      monster.push(gegnerEnt('monster:' + id + ':' + n++, typ, p));
    }));
    raster = new Map(); for (const ob of welt.obj) { const k = Math.floor(ob.x / RCH) + ',' + Math.floor(ob.y / RCH); let l = raster.get(k); if (!l) raster.set(k, (l = [])); l.push(ob); }
    spieler.rollT = 0; spieler.rollAb = 0;
    setzeFiguren(ort); ent.setzeWelt(welt); blasen.clear(); zahlen.length = 0;
    checkpoint = { x: p.x, y: p.y, name: ort === 'anleger' ? 'Anleger' : 'Start' }; spieler.leben = spieler.maxLeben; spieler.schutzT = 0; niederlageT = 0;
  };
  function gegnerEnt(id, typ, p, st = 1) {
    const a = artVon(typ); const l = a.boss ? lebenVon(typ, welt.id) : stufeLeben(lebenVon(typ, welt.id), st);
    return { id, typ, element: a.element, boss: !!a.boss, x: p.x, y: p.y, heim: { x: p.x, y: p.y }, leben: l, maxLeben: l, tot: 0, trefferT: 0, t: Math.random() * 3, ziel: null, warte: Math.random(), zustand: 'streifen', zT: 0, zT0: 0, phase: 1,
      stufe: st, betaeubtT: 0, langsamT: 0, wurfT: 1 + Math.random(), heilT: 2, letztes: null };
  }
  /** V9: Wildling setzen (Wellen). opts: { stufe, welle } */
  api.gegnerSetzen = (typ, x, y, opts = {}) => { if (!welt || !artVon(typ)) return null; const m = gegnerEnt('w9:' + typ + ':' + Math.round(zeit * 1000) + ':' + monster.length, typ, freierPlatz(x, y), opts.stufe || 1); m.welle = !!opts.welle; if (m.welle) m.zustand = 'streifen'; monster.push(m); return m; };
  /** Nächste begehbare Stelle um (x,y) (Spiralsuche in halben Kacheln), sonst Ersatzpunkt. */
  function freierPlatz(x, y, ersatz) {
    for (let r = 0; r <= 8; r++) for (let a = 0; a < (r ? 8 * r : 1); a++) {
      const w = (a / (r ? 8 * r : 1)) * Math.PI * 2; const px = x + Math.cos(w) * r * T * 0.5, py = y + Math.sin(w) * r * T * 0.5;
      if (welt && !istFest(welt, px, py - 1) && !istFest(welt, px - 12, py) && !istFest(welt, px + 12, py) && !istFest(welt, px, py - 10)) return { x: px, y: py };
    }
    return ersatz ? { x: ersatz.x, y: ersatz.y } : { x, y };
  }
  api.freierPlatz = freierPlatz;
  /** V8: Zwischengegner der Welt erscheinen lassen (einmal). Rückgabe: Gegner oder null. */
  api.bossSetzen = (typ) => {
    const b = BOSS_ORT[typ]; if (!welt || !b || b.welt !== welt.id) return null;
    const da = monster.find((m) => m.typ === typ); if (da) return da;
    const m = gegnerEnt('boss:' + typ, typ, freierPlatz(b.x * T, b.y * T)); monster.push(m); log.push({ typ: 'boss:erschienen', id: m.id, boss: typ }); return m;
  };
  api.bossOrt = (typ) => (BOSS_ORT[typ] ? { x: BOSS_ORT[typ].x * T, y: BOSS_ORT[typ].y * T, welt: BOSS_ORT[typ].welt } : null);
  api.setzeStufe = (n, max) => { stufe = n; if (max) { const plus = max - spieler.maxLeben; spieler.maxLeben = max; if (plus > 0) spieler.leben = Math.min(max, spieler.leben + plus); } };
  api.heile = (n = 1) => { const v = spieler.leben; spieler.leben = Math.min(spieler.maxLeben, spieler.leben + n); if (spieler.leben > v) zahl('+' + (spieler.leben - v), spieler.x, spieler.y - 70, '#7ef08a'); return spieler.leben - v; };
  api.vollHeilen = () => { spieler.leben = spieler.maxLeben; };
  api.schadeSpieler = (n, vonX = spieler.x, vonY = spieler.y + 1) => spielerTreffer(n, vonX, vonY);
  Object.defineProperty(api, 'checkpoint', { get: () => checkpoint });
  Object.defineProperty(api, 'zahlen', { get: () => zahlen });
  function zahl(text, x, y, farbe = '#fff', gross = false) { zahlen.push({ text, x: x + (Math.random() - 0.5) * 12, y, farbe, gross, t: 0, dauer: 0.9 }); if (zahlen.length > 24) zahlen.shift(); }
  function spielerTreffer(n, vonX, vonY) {
    if (spieler.rollT > 0 && niederlageT <= 0) { if (!spieler.ausgewichenT || zeit - spieler.ausgewichenT > 0.4) { spieler.ausgewichenT = zeit; eff.wort('VORBEI!', spieler.x + 20, spieler.y - 70, '#9ff0ff'); log.push({ typ: 'v9:ausgewichen' }); } return false; } // V9: Rolle weicht aus
    if (spieler.schutzT > 0 || niederlageT > 0 || spieler.leben <= 0) return false;
    spieler.leben = Math.max(0, spieler.leben - n); spieler.schutzT = 1.1; spieler.trefferT = 0.3; spieler.ruheT = 0;
    const d = Math.hypot(spieler.x - vonX, spieler.y - vonY) || 1; spieler.kvx = ((spieler.x - vonX) / d) * 7 * T; spieler.kvy = ((spieler.y - vonY) / d) * 7 * T;
    zahl('-' + n, spieler.x, spieler.y - 70, '#ff6a5a', true); api.ruetteln(8, 0.25); eff.partikel('stern', spieler.x, spieler.y - 30, 5);
    log.push({ typ: 'spieler:getroffen', schaden: n, leben: spieler.leben });
    api.onSpielerTreffer && api.onSpielerTreffer(spieler.leben, spieler.maxLeben);
    if (spieler.leben <= 0) { niederlageT = 1.4; spieler.wirkT = 0; log.push({ typ: 'spieler:erschoepft' }); api.onNiederlage && api.onNiederlage(checkpoint); }
    return true;
  }
  function wiederbeleben() {
    const p = checkpoint || welt.start; spieler.x = p.x; spieler.y = p.y; spieler.kvx = spieler.kvy = 0; spieler.leben = spieler.maxLeben; spieler.schutzT = 2;
    for (const m of monster) { if (m.tot && !m.boss) continue; m.x = m.heim.x; m.y = m.heim.y; m.leben = m.maxLeben; m.zustand = 'streifen'; m.ziel = null; m.phase = 1; }
    for (const f of figurenNpc) if (gruppe.includes(f.art)) { f.x = p.x - T; f.y = p.y + 0.5 * T; }
    log.push({ typ: 'spieler:rastplatz', name: p.name || '' });
  }
  function setzeFiguren(ort) {
    const alle = ['doris', 'robinhood', 'simon', 'christine', 'magiceric', 'maya', 'siva'].filter((a) => a !== figur);
    const partner = paarVon(figur);
    gruppe = ['siva', partner].filter((a) => a && a !== figur);
    figurenNpc = alle.map((a) => {
      const nah = gruppe.includes(a);
      const p = nah ? { x: spieler.x + (a === 'siva' ? -1.2 : 1.2) * T, y: spieler.y + 0.8 * T } : welt.figurOrte[a];
      return figurEnt(a, p, { fuehrer: null });
    });
    kette();
    const maya = figur === 'maya' ? spieler : figurenNpc.find((f) => f.art === 'maya');
    katze = maya ? figurEnt('katze', { x: maya.x + 0.9 * T, y: maya.y + 0.4 * T }, { fuehrer: maya === spieler ? 'spieler' : 'maya', abstand: 0.9 }) : null;
  }
  /** Gruppe als Kette: erstes Mitglied folgt der Spielerfigur, jedes weitere dem vorigen. Christine Fee folgt sonst Magic Eric (Paar). */
  function kette() {
    for (const f of figurenNpc) {
      const i = gruppe.indexOf(f.art);
      if (i >= 0) { f.wartet = false; f.fuehrer = i === 0 ? 'spieler' : gruppe[i - 1]; }
      else if (f.art === 'christine' && figur !== 'magiceric' && !f.wartet) f.fuehrer = 'magiceric';
      else f.fuehrer = null;
    }
    api.onGruppe && api.onGruppe(gruppe.slice());
  }
  api.gruppe = {
    get liste() { return gruppe.slice(); },
    hat: (a) => gruppe.includes(a),
    dazu(a) { if (!a || a === figur || gruppe.includes(a) || !figurenNpc.some((f) => f.art === a)) return false; gruppe.push(a); kette(); log.push({ typ: 'gruppe:dazu', art: a }); return true; },
    weg(a) {
      const i = gruppe.indexOf(a); if (i < 0) return false; gruppe.splice(i, 1);
      const f = figurenNpc.find((x) => x.art === a); if (f) { f.heim = { x: f.x, y: f.y }; f.ziel = null; f.warte = 4; f.wartet = true; }
      kette(); log.push({ typ: 'gruppe:weg', art: a }); return true;
    },
  };
  /** Sprechblase über einer Figur (Canvas, nur Text bzw. gezeichnetes Emote). */
  api.sage = (wer, inhalt, dauer = 3.4) => { blasen.set(wer, { text: inhalt.text || '', emote: inhalt.emote || null, t: 0, dauer }); };
  api.blasen = blasen;
  api.figurEnt = (art) => (art === 'spieler' ? spieler : figurenNpc.find((f) => f.art === art) || null);
  api.ruetteln = (st, d = 0.18) => { wackelStark = Math.max(wackelStark, st); wackel = Math.max(wackel, d); };
  api.setzeFigur = (id) => { figur = id; spieler.art = id; if (welt) setzeFiguren('start'); };

  // ---------- Größe ----------
  api.groesse = () => {
    dpr = api.lite ? 1 : Math.min(2, window.devicePixelRatio || 1); breite = canvas.clientWidth; hoehe = canvas.clientHeight;
    canvas.width = Math.round(breite * dpr); canvas.height = Math.round(hoehe * dpr);
    const kurz = Math.min(breite, hoehe);
    zoom = Math.max(0.78, Math.min(2.2, kurz / (12.5 * T)));
    const tp = Math.max(16, Math.round(T * zoom * dpr)); skala = tp / T; // ganze Pixel je Kachel (keine Nähte)
    if (gel) gel.setSkala(skala); obild.setSkala(skala);
  };
  api.bildschirm = (wx, wy) => ({ x: (wx - kx) * skala / dpr, y: (wy - ky) * skala / dpr });

  // ---------- Bewegung ----------
  const blocker = () => { const l = []; for (const e of eff.liste) if (e.typ === 'erde' && e.t < e.dauer - 0.2) for (const s of e.steine) l.push(s); return l; };
  function frei(x, y, r, mitWand) {
    if (istFest(welt, x - r, y) || istFest(welt, x + r, y) || istFest(welt, x, y - r * 0.6) || istFest(welt, x, y + 2)) return false;
    if (mitWand) for (const s of blocker()) if (Math.hypot(s.x - x, s.y - y) < r + 11) return false;
    return true;
  }
  function bewege(e, dx, dy, r = 9, mitWand = false) {
    let bewegt = false;
    if (dx && frei(e.x + dx, e.y, r, mitWand)) { e.x += dx; bewegt = true; }
    if (dy && frei(e.x, e.y + dy, r, mitWand)) { e.y += dy; bewegt = true; }
    return bewegt;
  }
  function blick(e, dx, dy) { const l = Math.hypot(dx, dy); if (l > 0.01) { e.fx = dx / l; e.fy = dy / l; } }

  // ---------- Elemente ----------
  function zielSuche(element) {
    const weite = REICHWEITE[element] * T + T * 0.6; let best = null, bd = 1e9;
    const pruef = (x, y, ref) => { const d = Math.hypot(x - spieler.x, y - spieler.y); if (d > weite || d < 1) return; const dot = ((x - spieler.x) * spieler.fx + (y - spieler.y) * spieler.fy) / d; if (dot < 0.35) return; const s = d * (1.6 - dot); if (s < bd) { bd = s; best = { x, y, ref }; } };
    for (const ob of welt.obj) if (ZIELE[element].includes(ob.art) && wirkung(element, ob.art) && ob.zustand !== 'weg' && !(ob.art === 'feuer' && ob.zustand === 'aus') && !(ob.art === 'schale' && ob.zustand === 'an')) pruef(ob.x, ob.y, ob);
    for (const m of monster) if (!m.tot) pruef(m.x, m.y, m);
    return best;
  }
  function treffeMonster(m, element, nx, ny, schub) {
    if (!trifft('monster') || m.tot) return;
    const sd = { ...schadenAn(element, m.typ, stufe) };
    // V9: Kombo (zwei verschiedene Elemente kurz nacheinander) oder Serie (gleiches Element, nur Figuren mit einem Element)
    const vor = m.letztes && zeit - m.letztes.t < KOMBO_FENSTER ? m.letztes : null; const kombo = vor ? komboAus(vor.el, element) : null; const kopf0 = m.boss ? 100 : 44;
    if (kombo) { sd.wert += kombo.plus; m.letztes = null; }
    else { const serie = vor && vor.el === element ? vor.serie + 1 : 1; m.letztes = { el: element, t: zeit, serie }; const b = elementeVon(figur).length === 1 ? serienBonus(serie) : 0;
      if (b) { sd.wert += b; eff.wort('SERIE ×' + serie, m.x - 24, m.y - kopf0 - 22, '#9ff0ff'); log.push({ typ: 'v9:serie', id: m.id, anzahl: serie }); } }
    const st = (m.boss ? schub * 0.25 : schub) * T, n = 8; for (let i = 0; i < n; i++) bewege(m, (nx * st) / n, (ny * st) / n, 12, false);
    eff.ring(m.x, m.y, FIG.elemente[element].hell, m.boss ? 1.8 : 0.9); api.ruetteln(sd.art === 'stark' || kombo ? 5 : 3, 0.12);
    if (sd.art === 'stark') eff.wort('STARK!', m.x + 26, m.y - kopf0 - 10, '#ffe14a'); else if (sd.art === 'zaeh') eff.wort('ZÄH!', m.x + 22, m.y - kopf0 - 8, '#c8c8d0');
    // Treffer unterbricht das Ausholen (Bosse nur bei Schwäche-Treffern)
    if (m.zustand === 'ausholen' && (!m.boss || sd.art === 'stark' || kombo)) { m.zustand = 'erholen'; m.zT = 0.6; }
    else if (m.zustand === 'streifen') m.zustand = 'jagen';
    log.push({ typ: 'gegner:getroffen', id: m.id, gegner: m.typ, element, schaden: sd.wert, art: sd.art });
    api.onGegnerTreffer && api.onGegnerTreffer(m, sd);
    nimmSchaden(m, sd.wert, sd.art, element, kombo ? '#ffb0f0' : null);
    if (kombo) wendeKombo(m, kombo, nx, ny);
  }
  /** V9: Kombo-Wirkung auf den getroffenen Gegner (und bei Flächen-Kombos auf die Nachbarn). */
  function wendeKombo(m, k, nx, ny) {
    const kopf = m.boss ? 100 : 44; eff.wort(k.text, m.x, m.y - kopf - 26, k.farbe); eff.ring(m.x, m.y, k.farbe, m.boss ? 2.6 : 1.8); eff.partikel('stern', m.x, m.y - 24, 8); api.ruetteln(7, 0.2);
    const fb = m.boss ? 0.4 : 1;
    if (k.wirkung === 'betaeuben' && !m.tot) { m.betaeubtT = k.dauer * fb; if (m.zustand === 'ausholen') { m.zustand = 'erholen'; m.zT = 0.6; } }
    if (k.wirkung === 'bremsen' && !m.tot) m.langsamT = k.dauer;
    if (k.wirkung === 'wegstossen' && !m.tot) { const st = (m.boss ? 0.8 : 3) * T; for (let i = 0; i < 10; i++) bewege(m, (nx * st) / 10, (ny * st) / 10, 12, false); m.betaeubtT = k.dauer * fb; eff.partikel('stein', m.x, m.y - 8, 8); }
    if (k.wirkung === 'flaeche') { eff.partikel('funke', m.x, m.y - 16, 16); for (const o of monster) if (o !== m && !o.tot && Math.hypot(o.x - m.x, o.y - m.y) < k.radius * T) nimmSchaden(o, grundSchaden(stufe), 'kombo', null, k.farbe); }
    const ev = { typ: 'v9:kombo', kombo: k.id, id: m.id, gegner: m.typ }; log.push(ev); api.onKombo && api.onKombo(ev);
  }
  /** Schaden abziehen, Zahl zeigen, ggf. „puff“. quelle: Element (Spielfigur) oder null (Kombo-Fläche, Helfer, Turm). */
  function nimmSchaden(m, wert, art, element, farbe, quelle) {
    if (m.tot) return; m.leben -= wert; m.trefferT = 0.18; const sd = { wert, art };
    const kopf = m.boss ? 100 : 44;
    zahl('-' + wert, m.x, m.y - kopf, farbe || (art === 'stark' ? '#ffe14a' : art === 'zaeh' ? '#c8c8d0' : '#ffffff'), art === 'stark' || !!farbe);
    if (!element) { if (m.zustand === 'streifen') m.zustand = 'jagen'; log.push({ typ: 'v9:schaden', id: m.id, gegner: m.typ, schaden: wert, quelle: quelle || art }); }
    if (m.leben <= 0) {
      m.tot = m.boss ? 1e9 : FIG.monster.wiederSekunden; eff.partikel('rauch', m.x, m.y - 10, m.boss ? 24 : 8); eff.partikel('stern', m.x, m.y - 20, m.boss ? 16 : 4); eff.wort(LAUT.puff, m.x, m.y, '#e8d0ff');
      if (m.boss) api.ruetteln(12, 0.5);
      const ev = { typ: 'monster:besiegt', id: m.id, gegner: m.typ, element: m.element, boss: m.boss, staerke: sd.art === 'stark' }; if (quelle === 'helfer') ev.helfer = true; if (m.welle) ev.welle = true; if (m.stufe > 1) ev.stufe = m.stufe; log.push(ev);
      api.onBesiegt && api.onBesiegt(m, ev);
    }
  }
  function wirkeAuf(ob, element) {
    const w = wirkung(element, ob.art); if (!w) return false;
    if (ob.art === 'feuer' && ob.zustand === 'aus') return false;
    if (ob.art === 'schale' && ob.zustand === 'an') return false;
    log.push({ typ: 'welt:' + w, id: ob.id, art: ob.art, element }); eff.ring(ob.x, ob.y, FIG.elemente[element].hell, 1.1); api.ruetteln(w === 'zerbrochen' ? 6 : 2.5, w === 'zerbrochen' ? 0.22 : 0.12);
    if (w === 'zerbrochen') { ob.zustand = 'weg'; blockSetzen(welt, ob, false); eff.partikel('stein', ob.x, ob.y - 10, 10); eff.wort(LAUT.fels, ob.x, ob.y); eff.spur('geroell', ob.x, ob.y); }
    if (w === 'geloescht') { ob.zustand = 'aus'; eff.partikel('rauch', ob.x, ob.y - 12, 7); eff.wort(LAUT.feuerAus, ob.x, ob.y, '#bfe8ff'); eff.spur('nass', ob.x, ob.y); }
    if (w === 'verbrannt') { ob.zustand = 'brennt'; ob.brennT = 0.7; eff.wort(LAUT.dornen, ob.x, ob.y, '#ffb04a'); }
    if (w === 'entzuendet') { ob.zustand = 'an'; eff.partikel('funke', ob.x, ob.y - 18, 6); eff.wort(LAUT.schale, ob.x, ob.y - 10, '#ffd25a'); }
    if (w === 'verweht') { ob.zustand = 'weg'; eff.partikel('blatt', ob.x, ob.y - 4, 14, spieler.fx * 0.6, spieler.fy * 0.6); eff.wort(LAUT.laub, ob.x, ob.y, '#ffd08a'); }
    return true;
  }
  /** V9: Ausweichrolle (Leertaste/Umschalt oder Knopf): kurz unverwundbar, schnell in Laufrichtung. */
  api.ausweichen = (richtung) => {
    if (!welt || api.pausiert || niederlageT > 0 || spieler.rollT > 0 || zeit < (spieler.rollAb || 0)) return false;
    const r = richtung || { x: 0, y: 0 }; const l = Math.hypot(r.x, r.y);
    spieler.rollX = l > 0.1 ? r.x / l : spieler.fx; spieler.rollY = l > 0.1 ? r.y / l : spieler.fy; blick(spieler, spieler.rollX, spieler.rollY);
    spieler.rollT = AUSWEICHEN.dauer; spieler.rollAb = zeit + AUSWEICHEN.dauer + AUSWEICHEN.abklingen; spieler.schutzT = Math.max(spieler.schutzT, AUSWEICHEN.schutz); spieler.wirkT = 0;
    for (let i = 0; i < 4; i++) eff.staub(spieler.x, spieler.y); eff.wort('WUSCH!', spieler.x, spieler.y - 60, '#ffffff');
    log.push({ typ: 'v9:ausweichen' }); api.onAusweichen && api.onAusweichen(); return true;
  };
  api.ausweichAnteil = () => Math.max(0, Math.min(1, ((spieler.rollAb || 0) - zeit) / (AUSWEICHEN.dauer + AUSWEICHEN.abklingen)));
  /** V9: Schnellreise / Sprung an einen Ort (Gruppe folgt automatisch). */
  api.springeZu = (x, y, name) => { const p = freierPlatz(x, y); spieler.x = p.x; spieler.y = p.y; spieler.kvx = spieler.kvy = 0; geschosse.length = 0; for (const f of figurenNpc) if (f.fuehrer) { f.x = p.x - T; f.y = p.y + 0.5 * T; } if (katze) { katze.x = p.x + T; katze.y = p.y + 0.4 * T; } if (name) checkpoint = { x: p.x, y: p.y, name }; };
  api.zahl = (t, x, y, f, g) => zahl(t, x, y, f, g);
  api.aufBild = (x, y) => [(x - kx) * skala, (y - ky) * skala];
  api.ausBild = (cx, cy) => ({ x: kx + (cx * dpr) / skala, y: ky + (cy * dpr) / skala }); // Bildschirm (CSS-Pixel) → Welt
  Object.defineProperty(api, 'skala', { get: () => skala });
  api.bewege = (e, dx, dy, r) => bewege(e, dx, dy, r);
  api.istFrei = (x, y) => frei(x, y, 8, false);
  api.wirke = (element) => {
    if (!welt || api.pausiert || niederlageT > 0) return { ok: false, grund: 'pause' };
    const r = pruefeWirken(figur, element, ab, zeit);
    if (!r.ok) { api.onAbgelehnt && api.onAbgelehnt(element, r.grund); return r; }
    ab.starten(element, zeit, abklingFaktor(stufe));
    const ziel = zielSuche(element);
    if (ziel) blick(spieler, ziel.x - spieler.x, ziel.y - spieler.y);
    const nx = spieler.fx, ny = spieler.fy; spieler.wirkT = 0.32; spieler.wirkEl = element;
    const fa = FIG.elemente[element].faehigkeit;
    if (element === 'erde') {
      const nahZiel = ziel && Math.hypot(ziel.x - spieler.x, ziel.y - spieler.y) < 2.6 * T;
      const wx = nahZiel ? ziel.x : spieler.x + nx * 1.5 * T, wy = nahZiel ? ziel.y + 2 : spieler.y + ny * 1.5 * T;
      eff.wand(wx, wy, nx, ny); api.ruetteln(4, 0.16); eff.wort(LAUT.erde, wx, wy, FIG.elemente.erde.hell); eff.partikel('stein', wx, wy - 6, 6);
      for (const ob of welt.obj) if (ob.zustand !== 'weg' && Math.hypot(ob.x - wx, ob.y - wy) < 1.5 * T) wirkeAuf(ob, 'erde');
      for (const m of monster) if (Math.hypot(m.x - wx, m.y - wy) < 1.6 * T) treffeMonster(m, 'erde', nx, ny, SCHUB.erde);
    } else if (element === 'wasser') {
      eff.welle(spieler.x + nx * 12, spieler.y + ny * 12 - 6, nx, ny, REICHWEITE.wasser * T); eff.wort(LAUT.wasser, spieler.x + nx * 30, spieler.y, FIG.elemente.wasser.hell); eff.partikel('tropfen', spieler.x + nx * 16, spieler.y - 14, 6, nx * 0.5, ny * 0.5);
    } else if (element === 'feuer') {
      eff.stoss(spieler.x + nx * 10, spieler.y + ny * 10, nx, ny, REICHWEITE.feuer * T); eff.wort(LAUT.feuer, spieler.x + nx * 40, spieler.y + ny * 20, FIG.elemente.feuer.hell);
      for (const ob of welt.obj) if (ob.zustand !== 'weg' && imKegel(spieler.x, spieler.y, nx, ny, ob.x, ob.y, REICHWEITE.feuer * T + 12, 0.62)) wirkeAuf(ob, 'feuer');
      for (const m of monster) if (imKegel(spieler.x, spieler.y, nx, ny, m.x, m.y, REICHWEITE.feuer * T + 12, 0.62)) treffeMonster(m, 'feuer', nx, ny, SCHUB.feuer);
      eff.partikel('funke', spieler.x + nx * 40, spieler.y + ny * 40 - 14, 10, nx * 0.6, ny * 0.6);
    } else if (element === 'luft') {
      eff.boe(spieler.x + nx * 8, spieler.y + ny * 8, nx, ny, REICHWEITE.luft * T); eff.wort(LAUT.luft, spieler.x + nx * 46, spieler.y + ny * 20, FIG.elemente.luft.hell);
      for (const ob of welt.obj) if (ob.zustand !== 'weg' && imKegel(spieler.x, spieler.y, nx, ny, ob.x, ob.y, REICHWEITE.luft * T + 12, 0.55)) wirkeAuf(ob, 'luft');
      for (const m of monster) if (imKegel(spieler.x, spieler.y, nx, ny, m.x, m.y, REICHWEITE.luft * T + 12, 0.55)) treffeMonster(m, 'luft', nx, ny, SCHUB.luft);
    }
    const ev = { typ: 'element:gebaendigt', figur, element, faehigkeit: fa }; log.push(ev); api.onWirken && api.onWirken(ev);
    return { ok: true };
  };

  // ---------- Update ----------
  function npcLaufen(e, dt, tempo) {
    if (e.fuehrer) {
      const f = e.fuehrer === 'spieler' ? spieler : figurenNpc.find((x) => x.art === e.fuehrer) || spieler;
      const d = Math.hypot(f.x - e.x, f.y - e.y);
      if (d > 12 * T) { e.x = f.x - f.fx * T; e.y = f.y - f.fy * T + 4; return; }
      const halt = (e.abstand || 1.6) * T;
      if (d > halt) { const s = Math.min(d - halt, (d > 2.4 * T ? Math.max(tempo, TEMPO * 1.08) : tempo * (d > 1.8 * halt ? 1.6 : 1)) * dt); const dx = ((f.x - e.x) / d) * s, dy = ((f.y - e.y) / d) * s; e.laeuft = bewege(e, dx, dy, 8) ; blick(e, dx, dy); if (!e.laeuft) { e.x += dx; e.y += dy; e.laeuft = true; } }
      else e.laeuft = false;
      return;
    }
    if (e.warte > 0) { e.warte -= dt; e.laeuft = false; return; }
    if (!e.ziel) { const a = Math.random() * Math.PI * 2, r = (1 + Math.random() * 4) * T; e.ziel = { x: e.heim.x + Math.cos(a) * r, y: e.heim.y + Math.sin(a) * r }; }
    const dx = e.ziel.x - e.x, dy = e.ziel.y - e.y, d = Math.hypot(dx, dy);
    if (d < 4) { e.ziel = null; e.warte = 1.5 + Math.random() * 3.5; e.laeuft = false; return; }
    const s = Math.min(d, tempo * dt); const ok = bewege(e, (dx / d) * s, (dy / d) * s, 8); blick(e, dx, dy); e.laeuft = ok;
    if (!ok) { e.ziel = null; e.warte = 0.5 + Math.random(); }
  }
  api.update = (dt, richtung) => {
    zeit += dt;
    if (!welt) return;
    if (niederlageT > 0 && !api.pausiert) { niederlageT -= dt; if (niederlageT <= 0) { niederlageT = 0; wiederbeleben(); } }
    if (!api.pausiert) {
      spieler.schutzT = Math.max(0, spieler.schutzT - dt); spieler.trefferT = Math.max(0, spieler.trefferT - dt);
      if (spieler.kvx || spieler.kvy) { bewege(spieler, spieler.kvx * dt, spieler.kvy * dt, 9); const k = Math.max(0, 1 - dt * 9); spieler.kvx *= k; spieler.kvy *= k; if (Math.hypot(spieler.kvx, spieler.kvy) < 4) spieler.kvx = spieler.kvy = 0; }
      // Erholung: außerhalb des Kampfes alle 4 s ein Herz
      spieler.ruheT += dt; if (spieler.ruheT > 6 && spieler.leben > 0 && spieler.leben < spieler.maxLeben) { spieler.ruheT = 2; api.heile(1); }
      for (const z of zahlen) z.t += dt; for (let i = zahlen.length - 1; i >= 0; i--) if (zahlen[i].t >= zahlen[i].dauer) zahlen.splice(i, 1);
    }
    if (!api.pausiert && niederlageT <= 0) {
      const { x, y } = richtung; const l = Math.hypot(x, y);
      if (spieler.rollT > 0) { spieler.rollT -= dt; bewege(spieler, spieler.rollX * AUSWEICHEN.tempo * T * dt, spieler.rollY * AUSWEICHEN.tempo * T * dt, 9); spieler.laeuft = true; staubT -= dt; if (staubT <= 0) { staubT = 0.05; eff.staub(spieler.x, spieler.y); } }
      else {
      spieler.laeuft = l > 0.05 && spieler.wirkT <= 0.15;
      if (spieler.laeuft) { bewege(spieler, x * TEMPO * dt, y * TEMPO * dt, 9); blick(spieler, x, y); }
      }
    } else spieler.laeuft = false;
    spieler.bildT += dt * (spieler.laeuft ? 1 : 0);
    if (spieler.laeuft) { staubT -= dt; if (staubT <= 0) { staubT = 0.22; eff.staub(spieler.x, spieler.y); } }
    for (const n of ent.pruefe(spieler.x, spieler.y - 2)) {
      log.push({ typ: 'entdeckt:' + n.typ, id: n.id });
      if (n.typ === 'fund') { eff.partikel('stern', n.x, n.y - 6, 9); eff.ring(n.x, n.y + 4, '#fff3a0', 0.7); eff.wort('FUND!', n.x, n.y - 4, '#fff3a0'); }
      else { eff.partikel('stern', spieler.x, spieler.y - 40, 6); checkpoint = { x: n.x, y: n.y, name: n.name }; }
      if (n.typ === 'fund') api.heile(1);
      api.onEntdeckt && api.onEntdeckt(n);
    }
    for (const [k, b] of blasen) { b.t += dt; if (b.t >= b.dauer) blasen.delete(k); }
    wackel = Math.max(0, wackel - dt); if (!wackel) wackelStark = 0;
    { let zx = 0, zy = 0; const g = figurenNpc.filter((f) => gruppe.includes(f.art) && Math.hypot(f.x - spieler.x, f.y - spieler.y) < 10 * T);
      if (g.length) { const mx = g.reduce((a, f) => a + f.x, 0) / g.length, my = g.reduce((a, f) => a + f.y, 0) / g.length; const m = 2.5 * T; zx = Math.max(-m, Math.min(m, (mx - spieler.x) * 0.4)); zy = Math.max(-m, Math.min(m, (my - spieler.y) * 0.4)); }
      const k = Math.min(1, dt * 2.5); kam.x += (zx - kam.x) * k; kam.y += (zy - kam.y) * k; } spieler.wirkT = Math.max(0, spieler.wirkT - dt);
    for (const e of figurenNpc) { npcLaufen(e, dt, NPC_TEMPO); e.bildT += e.laeuft ? dt : 0; }
    if (katze) { npcLaufen(katze, dt, NPC_TEMPO * 1.3); katze.bildT += katze.laeuft ? dt : 0; }
    for (const n of dialogNpc) n.bildT += dt;
    // V8 · Gegner: streifen um ihr Lager, jagen die Spielfigur, holen sichtbar aus (Warnzeichen), treffen erst danach; zu weit weg → zurück.
    if (!api.pausiert) {
      zusatz = api.zusatzZiele ? api.zusatzZiele() : [];
      const fern = 34 * T; for (const m of monster) if (m.boss || m.welle || Math.abs(m.x - spieler.x) < fern && Math.abs(m.y - spieler.y) < fern) gegnerUpdate(m, dt); // V9: weit entfernte Lager ruhen
      geschosseUpdate(dt);
      if (monster.some((m) => m.welle && m.tot)) monster = monster.filter((m) => !(m.welle && m.tot));
    }
    // Rastplatz: in der Nähe eines bekannten Ortes wird er zum Rückkehrpunkt
    if (!api.pausiert && Math.floor(zeit * 2) !== Math.floor((zeit - dt) * 2)) for (const o of welt.orte || []) if (ent.istEntdeckt(o.id) && Math.hypot(o.x - spieler.x, o.y - spieler.y) < o.r * T) { if (!checkpoint || checkpoint.name !== o.name) checkpoint = { x: o.x, y: o.y, name: o.name }; break; }
    // Wasserwelle: Treffer an der Spitze
    for (const e of eff.liste) {
      if (e.typ !== 'wasser' || e.aus) continue;
      for (const ob of welt.obj) if (ob.art === 'feuer' && ob.zustand === 'ganz' && abstandZurStrecke(ob.x, ob.y, e.x0, e.y0, e.x, e.y) < 0.8 * T) wirkeAuf(ob, 'wasser');
      for (const m of monster) if (!m.tot && !e.getroffen.has(m.id) && Math.hypot(m.x - e.x, m.y - e.y) < 1.0 * T) { e.getroffen.add(m.id); treffeMonster(m, 'wasser', e.dx, e.dy, SCHUB.wasser); }
      if (istFest(welt, e.x, e.y + 6)) { const fx = Math.floor(e.x / T), fy = Math.floor((e.y + 6) / T); const feuerHier = welt.obj.some((ob) => ob.art === 'feuer' && Math.floor(ob.x / T) === fx && Math.floor((ob.y - 2) / T) === fy); if (!feuerHier && welt.karte[fy] && welt.karte[fy][fx] !== 2) { e.aus = true; e.dauer = e.t + 0.25; eff.partikel('tropfen', e.x, e.y - 8, 8); } }
    }
    for (const ob of welt.obj) if (ob.zustand === 'brennt') { ob.brennT -= dt; if (Math.random() < 0.4) eff.partikel('funke', ob.x, ob.y - 12, 1); if (ob.brennT <= 0) { ob.zustand = 'weg'; blockSetzen(welt, ob, false); eff.spur('asche', ob.x, ob.y); eff.partikel('rauch', ob.x, ob.y - 10, 5); } }
    eff.update(dt);
    // Nähe zu Gesprächspartnern
    api.naechster = naechster();
  };
  /** V9: nächstes Ziel eines Wildlings – Spielfigur oder (aus der Siedlung) Helfer und Gebäude. */
  function zielFuer(m, sicht) {
    const lebt = spieler.leben > 0 && niederlageT <= 0;
    let best = lebt ? { x: spieler.x, y: spieler.y, spieler: true, r: 0 } : null; let bd = best ? Math.hypot(spieler.x - m.x, spieler.y - m.y) : 1e9;
    for (const z of zusatz) { const d = Math.hypot(z.x - m.x, z.y - m.y) - (z.r || 0); if (d < bd && (d < sicht || m.welle)) { bd = d; best = z; } }
    return best ? { z: best, d: bd } : null;
  }
  function trifftZiel(z, n, m) { if (!z) return; if (z.spieler) spielerTreffer(n, m.x, m.y); else if (z.treffen) z.treffen(n, m.x, m.y); }
  function wurf(m, tx, ty) {
    const a = artVon(m.typ); const dx = tx - m.x, dy = (ty - 22) - (m.y - 18), d = Math.hypot(dx, dy) || 1; const v = 6.5 * T;
    geschosse.push({ x: m.x, y: m.y - 18, vx: (dx / d) * v, vy: (dy / d) * v, t: 0, art: a.wurf || 'stein', schaden: stufeSchaden(gegnerSchaden(m.typ), m.stufe), feind: true, von: m.id });
    log.push({ typ: 'v9:wurf', id: m.id, gegner: m.typ });
  }
  /** V9: Geschoss der Helfer (Bogenschützen, Turm) auf einen Wildling. */
  api.schiesse = (x, y, m, schaden, art = 'pfeil') => { const dx = m.x - x, dy = (m.y - 18) - y, d = Math.hypot(dx, dy) || 1; const v = 9 * T; geschosse.push({ x, y, vx: (dx / d) * v, vy: (dy / d) * v, t: 0, art, schaden, feind: false }); };
  api.schadeGegner = (m, n, quelle = 'helfer') => nimmSchaden(m, n, 'normal', null, '#d8f0ff', quelle);
  Object.defineProperty(api, 'geschosse', { get: () => geschosse });
  function geschosseUpdate(dt) {
    const bl = blocker();
    for (let i = geschosse.length - 1; i >= 0; i--) {
      const g = geschosse[i]; g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; let weg = g.t > 1.8;
      if (!weg && g.feind && istFest(welt, g.x, g.y + 18) && g.t > 0.12) { weg = true; eff.partikel(g.art === 'funke' ? 'funke' : 'stein', g.x, g.y, 4); }
      if (!weg && g.feind) for (const s2 of bl) if (Math.hypot(s2.x - g.x, s2.y - (g.y + 18)) < 18) { weg = true; eff.wort('BLOCK!', g.x, g.y - 10, '#e0b070'); eff.partikel('stein', g.x, g.y, 5); log.push({ typ: 'v9:geblockt' }); break; }
      if (!weg && g.feind) {
        if (Math.hypot(spieler.x - g.x, spieler.y - 24 - g.y) < 17) { weg = true; spielerTreffer(g.schaden, g.x - g.vx * 0.05, g.y + 24 - g.vy * 0.05); }
        else for (const z of zusatz) if (Math.hypot(z.x - g.x, z.y - 20 - g.y) < 16 + (z.r || 0)) { weg = true; z.treffen && z.treffen(g.schaden, g.x, g.y + 20); break; }
      }
      if (!weg && !g.feind) for (const m of monster) if (!m.tot && Math.hypot(m.x - g.x, m.y - 18 - g.y) < 18 * (m.boss ? 2 : 1)) { weg = true; nimmSchaden(m, g.schaden, 'normal', null, '#d8f0ff', 'helfer'); break; }
      if (weg) geschosse.splice(i, 1);
    }
  }
  function gegnerUpdate(m, dt) {
    m.t += dt; m.trefferT = Math.max(0, m.trefferT - dt);
    if (m.tot) { if (m.boss || m.welle) return; m.tot -= dt; if (m.tot <= 0) { m.tot = 0; m.leben = m.maxLeben; m.x = m.heim.x; m.y = m.heim.y; m.zustand = 'streifen'; } return; }
    const a = artVon(m.typ);
    if (m.betaeubtT > 0) { m.betaeubtT -= dt; return; }
    m.langsamT = Math.max(0, m.langsamT - dt); m.wurfT = Math.max(0, m.wurfT - dt);
    const sicht = m.boss ? 8 * T : m.welle ? 9 * T : a.fern ? 6.5 * T : 5 * T, nah = m.boss ? 1.9 * T : 1.15 * T, leine = m.welle ? 1e9 : m.boss ? 12 * T : 9 * T;
    const zz = zielFuer(m, sicht); const z = zz ? zz.z : null; const lebt = !!z; const dS = zz ? zz.d : 1e9;
    const dH = Math.hypot(m.x - m.heim.x, m.y - m.heim.y);
    if (m.boss && m.phase === 1 && m.leben <= m.maxLeben / 2) { m.phase = 2; eff.wort('WUT!', m.x, m.y - 110, '#ff6a5a'); log.push({ typ: 'boss:phase', id: m.id, phase: 2 }); }
    const tempo = a.tempo * T * (m.boss && m.phase === 2 ? 1.35 : 1) * (m.langsamT > 0 ? 0.45 : 1);
    const zu = (tx, ty, v) => { const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy); if (d < 2) return true; const s = Math.min(d, v * dt); if (!bewege(m, (dx / d) * s, (dy / d) * s, m.boss ? 20 : 12, true)) m.ziel = null; return false; };
    const weg = (v) => { if (z) zu(m.x - (z.x - m.x), m.y - (z.y - m.y), v); };
    // Pflegling: heilt alle 3 s Wildlinge in der Nähe
    if (a.heiler) { m.heilT -= dt; if (m.heilT <= 0) { m.heilT = 3; let n = 0; for (const o of monster) if (o !== m && !o.tot && o.leben < o.maxLeben && Math.hypot(o.x - m.x, o.y - m.y) < 3.5 * T) { const v = Math.min(3, o.maxLeben - o.leben); o.leben += v; zahl('+' + v, o.x, o.y - 44, '#7ef08a'); n++; } if (n) { eff.ring(m.x, m.y, '#7fd6b8', 2.4); eff.wort('HEIL!', m.x, m.y - 50, '#7ef08a'); log.push({ typ: 'v9:geheilt', id: m.id, n }); } } }
    switch (m.zustand) {
      case 'jagen':
        if (!lebt || dH > leine || dS > sicht * 1.6) { m.zustand = m.welle ? 'streifen' : 'zurueck'; break; }
        if (a.fern) { // Fernkampf: Abstand halten, zielen (Warnzeichen + Linie), dann werfen
          if (dS < 2.4 * T) weg(tempo * 0.8); else if (dS < 5.5 * T && m.wurfT <= 0) { m.zustand = 'ausholen'; m.zT = m.zT0 = 0.75; m.zx = z.x; m.zy = z.y; } else if (dS >= 5.5 * T) zu(z.x, z.y, tempo);
          break;
        }
        if (a.heiler) { if (dS < 3 * T) weg(tempo); else { const f = monster.find((o) => o !== m && !o.tot && !artVon(o.typ).heiler && Math.hypot(o.x - m.x, o.y - m.y) < 8 * T); if (f && Math.hypot(f.x - m.x, f.y - m.y) > 1.5 * T) zu(f.x, f.y, tempo); } break; }
        if (dS < nah) { m.zustand = 'ausholen'; m.zT = m.zT0 = m.boss ? (m.phase === 2 ? 0.75 : 0.95) : ausholZeit(m.stufe); break; }
        zu(z.x, z.y, tempo); break;
      case 'ausholen':
        m.zT -= dt; if (a.fern && z) { m.zx = z.x; m.zy = z.y; } if (m.zT > 0) break;
        if (a.fern) { wurf(m, m.zx, m.zy); m.wurfT = 2.3; m.zustand = 'erholen'; m.zT = 0.5; break; }
        if (m.boss) { api.ruetteln(9, 0.3); eff.partikel('stein', m.x, m.y - 6, 10); eff.wort('STAMPF!', m.x, m.y - 30, '#ff8a4a'); api.onStampf && api.onStampf(m); }
        if (lebt && dS < (m.boss ? 2.5 * T : 1.6 * T)) trifftZiel(z, stufeSchaden(gegnerSchaden(m.typ), m.stufe), m);
        m.zustand = 'erholen'; m.zT = m.boss ? 1.1 : 0.9; break;
      case 'erholen':
        m.zT -= dt; if (z && dS > 1 && dS < 2 * T && !m.boss) zu(m.x - (z.x - m.x), m.y - (z.y - m.y), tempo * 0.5);
        if (m.zT <= 0) m.zustand = lebt && dS < sicht ? 'jagen' : 'streifen'; break;
      case 'zurueck':
        if (m.leben < m.maxLeben) m.leben = Math.min(m.maxLeben, m.leben + dt * 2);
        if (zu(m.heim.x, m.heim.y, tempo) || dH < T) m.zustand = 'streifen'; break;
      default: // streifen
        if (lebt && dS < sicht && (m.welle || dH < leine * 0.8)) { m.zustand = 'jagen'; break; }
        if (m.welle && api.wellenZiel) { const w = api.wellenZiel; zu(w.x, w.y, tempo); // Welle: zur Siedlung
          // Fortschritt messen: kommt der Wildling 2,5 s lang nicht näher, weicht er seitlich aus bzw. springt übers Hindernis
          const dW = Math.hypot(w.x - m.x, w.y - m.y); if (m.bestW == null || dW < m.bestW - T * 0.5) { m.bestW = dW; m.steckT = 0; } else m.steckT = (m.steckT || 0) + dt;
          if (m.steckT > 1) { const dx = (w.x - m.x) / (dW || 1), dy = (w.y - m.y) / (dW || 1), seite = Math.floor(m.steckT / 1.2) % 2 ? 1 : -1; bewege(m, -dy * seite * tempo * dt, dx * seite * tempo * dt, 12, true); }
          if (m.steckT > 2.5) { for (let k = 1; k <= 5; k++) { const nx = m.x + ((w.x - m.x) / (dW || 1)) * k * T, ny = m.y + ((w.y - m.y) / (dW || 1)) * k * T; if (!istFest(welt, nx, ny)) { m.x = nx; m.y = ny; break; } } m.steckT = 0; m.bestW = null; }
          break; }
        if (m.warte > 0) { m.warte -= dt; break; }
        if (!m.ziel) { const w = Math.random() * 7; m.ziel = { x: m.heim.x + Math.cos(w) * 3 * T, y: m.heim.y + Math.sin(w) * 3 * T }; }
        if (zu(m.ziel.x, m.ziel.y, T)) { m.ziel = null; m.warte = 1 + Math.random() * 2; }
    }
  }
  function naechster() {
    let best = null, bd = 1.8 * T;
    for (const n of dialogNpc) { const d = Math.hypot(n.x - spieler.x, n.y - spieler.y); if (d < bd) { bd = d; best = { typ: 'dialog', ent: n }; } }
    if (best) return best; // Gesprächspartner mit Dialog gehen vor
    for (const f of figurenNpc) { const d = Math.hypot(f.x - spieler.x, f.y - spieler.y) + (f.fuehrer === 'spieler' ? 0.6 * T : 0); if (d < bd) { bd = d; best = { typ: 'figur', ent: f }; } }
    return best;
  }
  api.gespraech = () => {
    const n = api.naechster; if (!n) return null;
    const e = n.ent; blick(e, spieler.x - e.x, spieler.y - e.y); blick(spieler, e.x - spieler.x, e.y - spieler.y);
    if (n.typ === 'dialog') return { baum: e.baum, ent: e };
    if (n.typ === 'figur') return { chat: e.art, ent: e };
    const els = elementeVon(e.art).map((x) => FIG.elemente[x].name).join(', ');
    return { kurz: { name: nameVon(e.art), zeile: [rolleVon(e.art), els].filter(Boolean).join(' · ') }, ent: e };
  };

  // ---------- Zeichnen ----------
  function zeichneEnt(e, art) {
    const B = bild(art); const hinten = e.fy < -0.5 && Math.abs(e.fx) < 0.75; const satz = hinten ? B.hinten : B.vorn;
    const i = e.wirkT > 0 ? satz.length - 1 : e.laeuft ? 1 + (Math.floor(e.bildT * 15) % 8) : 0; const f = satz[i] || satz[0];
    const sx = Math.round((e.x - kx) * skala), sy = Math.round((e.y - ky) * skala);
    ctx.fillStyle = 'rgba(20,30,20,.25)'; ctx.beginPath(); ctx.ellipse(sx, sy, 11 * skala, 4.4 * skala, 0, 0, 7); ctx.fill();
    if (e.fx < -0.05) { ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1); ctx.drawImage(f.c, Math.round(-f.ox), Math.round(sy - f.oy)); ctx.restore(); }
    else ctx.drawImage(f.c, Math.round(sx - f.ox), Math.round(sy - f.oy));
    if (e.wirkT > 0 && e.wirkEl) { // Element-Glanz an den Händen
      const el = FIG.elemente[e.wirkEl]; const hx = sx + (e.fx < -0.05 ? -1 : 1) * 19 * skala, hy = sy - 30 * skala;
      ctx.fillStyle = el.hell; ctx.strokeStyle = INK; ctx.lineWidth = 2 * skala; ctx.beginPath(); ctx.arc(hx, hy, (5 + Math.sin(zeit * 40) * 1.5) * skala, 0, 7); ctx.fill(); ctx.stroke();
    }
  }
  function welt2(c) { c.setTransform(skala, 0, 0, skala, -kx * skala, -ky * skala); }
  api.zeichne = () => {
    const t0 = performance.now();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = welt && welt.id === 'antike' ? '#2286ba' : '#2f86c8'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!welt) return;
    const bw = canvas.width / skala, bh = canvas.height / skala;
    kx = Math.max(0, Math.min(welt.w * T - bw, spieler.x + kam.x - bw / 2)); ky = Math.max(0, Math.min(welt.h * T - bh, spieler.y + kam.y - 20 - bh / 2));
    if (wackel > 0) { kx += (Math.random() - 0.5) * wackelStark; ky += (Math.random() - 0.5) * wackelStark; }
    kx = Math.round(kx * skala) / skala; ky = Math.round(ky * skala) / skala;
    gel.zeichne(ctx, kx, ky, bw, bh);
    welt2(ctx); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Glitzern auf dem Wasser
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6; ctx.beginPath();
    const tx0 = Math.floor(kx / T), ty0 = Math.floor(ky / T), tx1 = Math.ceil((kx + bw) / T), ty1 = Math.ceil((ky + bh) / T);
    for (let ty = Math.max(0, ty0); ty < Math.min(welt.h, ty1); ty++) for (let tx = Math.max(0, tx0); tx < Math.min(welt.w, tx1); tx++) {
      if (welt.karte[ty][tx] !== 2 || (tx * 7 + ty * 3) % 5) continue; const o = Math.sin(zeit * 2 + tx + ty * 0.7) * 5; const x = tx * T + 10 + o, y = ty * T + 16;
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 3, x + 8, y);
    }
    ctx.stroke();
    eff.zeichneBoden(ctx);
    if (api.bodenZusatz) api.bodenZusatz(ctx, kx, ky, bw, bh);
    // y-sortierte Liste
    const rand = 3 * T; const sicht = (x, y) => x > kx - rand && x < kx + bw + rand && y > ky - rand && y < ky + bh + rand * 2;
    const l = [];
    { const cx0 = Math.floor((kx - rand) / RCH) - 1, cx1 = Math.floor((kx + bw + rand) / RCH) + 1, cy0 = Math.floor((ky - rand) / RCH), cy1 = Math.floor((ky + bh + rand * 2) / RCH) + 1;
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const rl = raster.get(cx + ',' + cy); if (rl) for (const ob of rl) if (ob.zustand !== 'weg' && sicht(ob.x, ob.y)) l.push({ y: ob.y, ob }); } } // V9: nur Objekte in sichtbaren Rasterfeldern
    if (api.sortierZusatz) api.sortierZusatz(l, sicht);
    for (const f of welt.funde || []) if (!ent.istGefunden(f.id) && sicht(f.x, f.y)) l.push({ y: f.y - 8, zeichne: (c) => zeichneFund(c, f, zeit) });
    for (const e of figurenNpc) if (sicht(e.x, e.y)) l.push({ y: e.y, ent: e, art: e.art });
    for (const n of dialogNpc) if (sicht(n.x, n.y)) l.push({ y: n.y, ent: n, art: n.art });
    if (katze && sicht(katze.x, katze.y)) l.push({ y: katze.y, ent: katze, art: 'katze' });
    for (const m of monster) if (!m.tot && sicht(m.x, m.y)) l.push({ y: m.y, mon: m });
    l.push({ y: spieler.y, ent: spieler, art: spieler.art });
    for (const s of eff.sortierbar()) l.push(s);
    l.sort((a, b) => a.y - b.y);
    for (const it of l) {
      if (it.zeichne) { it.zeichne(ctx); continue; }
      if (it.ob) {
        const ob = it.ob; const b = obild.bild(ob, welt.id);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (ob.zustand === 'brennt') ctx.globalAlpha = Math.max(0.2, ob.brennT / 0.7);
        ctx.drawImage(b.c, Math.round((ob.x - kx) * skala - b.ox), Math.round((ob.y - ky) * skala - b.oy)); ctx.globalAlpha = 1;
        welt2(ctx);
        if (ob.art === 'muehle') zeichneFluegel(ctx, ob.x, ob.y - 3.1 * T + 18, zeit);
        if (ob.art === 'leuchtturm') { ctx.save(); ctx.globalAlpha = 0.25 + 0.2 * Math.sin(zeit * 3); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(ob.x, ob.y - 148, 26, 0, 7); ctx.fill(); ctx.restore(); }
        if ((ob.art === 'feuer' && ob.zustand === 'ganz') || (ob.art === 'schale' && ob.zustand === 'an') || ob.zustand === 'brennt') { ctx.save(); ctx.translate(ob.x, ob.y - (ob.art === 'schale' ? 16 : 2)); zeichneFlamme(ctx, zeit + ob.x * 0.01, ob.art === 'schale' ? 0.7 : 1); ctx.restore(); }
        continue;
      }
      if (it.mon) { const m = it.mon; ctx.save(); ctx.translate(m.x, m.y);
        if (m.langsamT > 0) { ctx.fillStyle = 'rgba(120,90,50,.5)'; ctx.beginPath(); ctx.ellipse(0, 2, 20, 7, 0, 0, 7); ctx.fill(); }
        if (m.zustand === 'ausholen' && artVon(m.typ).fern && m.zx != null) { ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(230,50,40,.75)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(m.zx - m.x, m.zy - m.y - 22); ctx.stroke(); ctx.restore(); }
        zeichneGegner(ctx, m);
        if (m.stufe > 1 && !m.boss) { ctx.fillStyle = '#fff3a0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; for (let i = 0; i < m.stufe - 1; i++) { ctx.beginPath(); ctx.arc(-12 + i * 8, -54, 3, 0, 7); ctx.fill(); ctx.stroke(); } }
        if (m.betaeubtT > 0) for (let i = 0; i < 3; i++) { const w = zeit * 5 + i * 2.1; ctx.fillStyle = '#ffe14a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(Math.cos(w) * 14, -48 + Math.sin(w) * 4, 3.4, 0, 7); ctx.fill(); ctx.stroke(); }
        ctx.restore(); continue; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const rollt = it.ent === spieler && spieler.rollT > 0;
      if (it.ent === spieler && !rollt && (spieler.schutzT > 0 && Math.floor(zeit * 14) % 2 || niederlageT > 0)) ctx.globalAlpha = niederlageT > 0 ? Math.max(0.15, niederlageT / 1.4) : 0.45;
      if (rollt) { const sx = (spieler.x - kx) * skala, sy = (spieler.y - 22 - ky) * skala; const w = (1 - spieler.rollT / AUSWEICHEN.dauer) * Math.PI * 2 * (spieler.rollX < 0 ? -1 : 1); ctx.save(); ctx.translate(sx, sy); ctx.rotate(w); ctx.scale(0.9, 0.82); ctx.translate(-sx, -sy); }
      zeichneEnt(it.ent, it.art); if (rollt) ctx.restore(); ctx.globalAlpha = 1; welt2(ctx);
    }
    eff.zeichneOben(ctx);
    for (const g of geschosse) zeichneGeschoss(ctx, g, zeit);
    if (api.obenZusatz) api.obenZusatz(ctx);
    for (const z of zahlen) zeichneZahl(ctx, z);
    if (api.zielPunkt && !api.pausiert && niederlageT <= 0) { const zp = api.zielPunkt; zeichneZielpfeil(ctx, spieler.x, spieler.y, zp.x, zp.y, zeit, sicht(zp.x, zp.y)); }
    if (api.zielPunkt2 && !api.pausiert && niederlageT <= 0) { const zp = api.zielPunkt2; zeichneZielpfeil(ctx, spieler.x, spieler.y + 8, zp.x, zp.y, zeit + 1, sicht(zp.x, zp.y), '#7bd2ff'); } // V9: Aufbau-Ziel (blau)
    // Hinweis über dem nächsten Gesprächspartner
    if (api.naechster && !api.pausiert && !api.hinweisAus) { const e = api.naechster.ent; ctx.save(); ctx.translate(e.x, e.y - (e.art === 'wolf' ? 40 : 62) + Math.sin(zeit * 4) * 2); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 0, 12, 9, 0, 0, 7); ctx.moveTo(-3, 8); ctx.lineTo(-6, 14); ctx.lineTo(2, 8.6); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; for (const x of [-5, 0, 5]) { ctx.beginPath(); ctx.arc(x, 0, 1.6, 0, 7); ctx.fill(); } ctx.restore(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const belegt = [];
    for (const [wer, b] of blasen) {
      const e = api.figurEnt(wer); if (!e || !sicht(e.x, e.y)) continue;
      const bx = (e.x - kx) * skala; let by = (e.y - ky - (e.art === 'katze' ? 26 : 64)) * skala;
      const hb = (b.emote ? 46 : 26 + Math.min(4, Math.ceil(b.text.length / 22)) * 16) * Math.max(1, skala * 0.62);
      for (const r of belegt) if (Math.abs(r.x - bx) < 170 * Math.max(1, skala * 0.62) && by > r.y - r.h - 6 && by - hb < r.y) by = r.y - r.h - 6; // Blasen stapeln statt überdecken
      belegt.push({ x: bx, y: by, h: hb }); zeichneBlase(ctx, bx, by, b, skala, dpr);
    }
    const ms = performance.now() - t0; fpsL.push(ms); if (fpsL.length > 120) fpsL.shift();
  };
  api.messung = () => { const s = [...fpsL].sort((a, b) => a - b); return { mittelMs: s.reduce((a, b) => a + b, 0) / (s.length || 1), p95Ms: s[Math.floor(s.length * 0.95)] || 0, bloecke: gel ? gel.anzahl : 0 }; };
  api.setFps = (v) => { fps = v; };
  api.sicht = () => ({ x: kx, y: ky, w: canvas.width / skala, h: canvas.height / skala });
  api.zentrum = () => api.bildschirm(spieler.x, spieler.y - 40);
  api.kopf = (e) => api.bildschirm(e.x, e.y - (e.art === 'wolf' ? 30 : 56));
  return api;
}

// ---------- V7-Ausbau: Funde, Mühlenflügel, Sprechblasen und Emotes (alles im Code gezeichnet) ----------
const pfx = (c, fill, bauen, lw = 2) => { c.beginPath(); bauen(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
export function zeichneFund(c, f, zeit) {
  const hoch = 10 + Math.sin(zeit * 3 + f.x) * 3;
  c.save(); c.translate(f.x, f.y);
  c.fillStyle = 'rgba(20,30,20,.25)'; c.beginPath(); c.ellipse(0, 0, 7, 2.6, 0, 0, 7); c.fill();
  c.translate(0, -hoch);
  c.globalAlpha = 0.5 + 0.3 * Math.sin(zeit * 5 + f.y); c.fillStyle = '#fff8c0'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.globalAlpha = 1;
  switch (f.art) {
    case 'muschel': pfx(c, '#ffc8b0', (k) => { k.moveTo(-7, 3); k.quadraticCurveTo(-8, -7, 0, -7); k.quadraticCurveTo(8, -7, 7, 3); k.closePath(); }); pfx(c, null, (k) => { for (const x of [-3, 0, 3]) { k.moveTo(0, 3); k.lineTo(x * 1.6, -5); } }, 1); break;
    case 'feder': pfx(c, '#f6f6ff', (k) => { k.moveTo(-6, 6); k.quadraticCurveTo(-5, -6, 6, -8); k.quadraticCurveTo(4, 2, -6, 6); k.closePath(); }); pfx(c, null, (k) => { k.moveTo(-7, 7); k.lineTo(4, -5); }, 1.2); break;
    case 'glanzstein': pfx(c, '#9ff0ff', (k) => { k.moveTo(0, -8); k.lineTo(7, -1); k.lineTo(0, 7); k.lineTo(-7, -1); k.closePath(); }); pfx(c, '#ffffff', (k) => { k.moveTo(-2, -4); k.lineTo(1, -4); k.lineTo(-1, -1); k.closePath(); }, 0); break;
    case 'seestern': pfx(c, '#ff8a4a', (k) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 3 : 8; const a = -Math.PI / 2 + (i * Math.PI) / 5; k.lineTo(Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); }); break;
    case 'kleeblatt': for (const a of [0, 2.1, 4.2]) pfx(c, '#5cc04a', (k) => k.arc(Math.cos(a - 1.57) * 4, Math.sin(a - 1.57) * 4, 3.6, 0, 7), 1.4); pfx(c, null, (k) => { k.moveTo(0, 0); k.lineTo(2, 7); }, 1.6); break;
    case 'tonscherbe': pfx(c, '#d0703e', (k) => { k.moveTo(-7, -4); k.lineTo(5, -7); k.lineTo(7, 4); k.lineTo(-4, 6); k.closePath(); }); pfx(c, null, (k) => { k.moveTo(-5, 0); k.lineTo(5, -2); }, 1); break;
    default: pfx(c, '#a0703a', (k) => k.ellipse(0, 0, 5, 7, 0, 0, 7)); pfx(c, null, (k) => { for (const y of [-3, 0, 3]) { k.moveTo(-4, y); k.lineTo(4, y + 1); } }, 1); // Zapfen
  }
  c.restore();
}
function zeichneFluegel(c, x, y, zeit) {
  c.save(); c.translate(x, y); c.rotate(zeit * 1.2);
  for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); pfx(c, '#f6f2ea', (k) => { k.moveTo(3, -3); k.lineTo(44, -6); k.lineTo(44, 7); k.lineTo(3, 3); k.closePath(); }, 2); pfx(c, null, (k) => { for (const s of [16, 28, 40]) { k.moveTo(s, -4.5); k.lineTo(s, 5); } }, 1); }
  pfx(c, '#6a4428', (k) => k.arc(0, 0, 5, 0, 7)); c.restore();
}
const EMO_FARBE = { winken: '#ffe14a', herz: '#ff6a8a', lachen: '#ffe14a', stern: '#ffd25a', frage: '#9fd8ff', staunen: '#ffb03a' };
/** Emote als Zeichnung (auch für die Knöpfe im Chat). Ursprung Mitte, Größe etwa 24. */
export function zeichneEmote(c, id) {
  const f = EMO_FARBE[id] || '#fff';
  switch (id) {
    case 'herz': pfx(c, f, (k) => { k.moveTo(0, 9); k.bezierCurveTo(-14, 0, -9, -12, 0, -5); k.bezierCurveTo(9, -12, 14, 0, 0, 9); k.closePath(); }, 2.2); break;
    case 'lachen': pfx(c, f, (k) => k.arc(0, 0, 10, 0, 7), 2.2); pfx(c, '#fff', (k) => { k.moveTo(-6, 2); k.quadraticCurveTo(0, 10, 6, 2); k.closePath(); }, 1.8); pfx(c, INK, (k) => { k.arc(-4, -3, 1.5, 0, 7); k.moveTo(5.5, -3); k.arc(4, -3, 1.5, 0, 7); }, 0); break;
    case 'stern': pfx(c, f, (k) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.5 : 11; const a = -Math.PI / 2 + (i * Math.PI) / 5; k.lineTo(Math.cos(a) * r, Math.sin(a) * r); } k.closePath(); }, 2.2); break;
    case 'frage': case 'staunen': { c.font = '900 22px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round'; const z = id === 'frage' ? '?' : '!'; c.strokeText(z, 0, 1); c.fillStyle = f; c.fillText(z, 0, 1); break; }
    default: pfx(c, f, (k) => { k.moveTo(-7, 10); k.lineTo(-7, -2); k.lineTo(-9, -8); k.quadraticCurveTo(-8, -11, -5, -8); k.lineTo(-4, -5); k.lineTo(-4, -11); k.quadraticCurveTo(-2, -13, 0, -11); k.lineTo(0, -6); k.lineTo(1, -12); k.quadraticCurveTo(3, -13, 4, -11); k.lineTo(4, -5); k.lineTo(6, -9); k.quadraticCurveTo(9, -9, 8, -5); k.lineTo(6, 4); k.quadraticCurveTo(5, 10, -7, 10); k.closePath(); }, 2); // Winken (Hand)
  }
}
function umbrechen(c, text, breite, max = 4) {
  // lange Wörter zeichenweise teilen, dann nach Breite umbrechen; mehr als max Zeilen → „…“
  const teile = [];
  for (const wort of String(text).split(' ')) { let rest = Array.from(wort); while (rest.length) { let n = rest.length; while (n > 1 && c.measureText(rest.slice(0, n).join('')).width > breite) n--; teile.push(rest.slice(0, n).join('')); rest = rest.slice(n); } }
  const zeilen = []; let z = '';
  for (const x of teile) { const t = z ? z + ' ' + x : x; if (c.measureText(t).width > breite && z) { zeilen.push(z); z = x; } else z = t; }
  if (z) zeilen.push(z);
  if (zeilen.length > max) { const l = zeilen.slice(0, max); l[max - 1] = Array.from(l[max - 1]).slice(0, -1).join('') + '…'; return l; }
  return zeilen;
}
function zeichneBlase(c, sx, sy, b, skala, dpr) {
  const s = Math.max(1, skala * 0.62); const ein = Math.min(1, b.t / 0.12), aus = Math.min(1, (b.dauer - b.t) / 0.25);
  c.save(); c.translate(sx, sy); c.scale(s * (0.7 + 0.3 * ein), s * (0.7 + 0.3 * ein)); c.globalAlpha = aus;
  c.lineJoin = 'round';
  if (b.emote) {
    pfx(c, '#fff', (k) => { k.ellipse(0, -22, 20, 17, 0, 0, 7); }, 2.6); pfx(c, '#fff', (k) => { k.moveTo(-5, -7); k.lineTo(-2, 2); k.lineTo(5, -7); }, 0);
    c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-5, -6.5); c.lineTo(-2, 2); c.lineTo(5, -6.5); c.stroke();
    c.translate(0, -22); c.scale(1 + 0.08 * Math.sin(b.t * 10), 1 + 0.08 * Math.sin(b.t * 10)); zeichneEmote(c, b.emote);
  } else {
    c.font = '700 13px "Philosopher", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const zl = umbrechen(c, b.text, 150); const bw = Math.max(40, Math.max(...zl.map((z) => c.measureText(z).width)) + 20), bh = zl.length * 16 + 12;
    const y0 = -bh - 10;
    pfx(c, '#fff', (k) => { const r = 10, x = -bw / 2, y = y0; k.moveTo(x + r, y); k.arcTo(x + bw, y, x + bw, y + bh, r); k.arcTo(x + bw, y + bh, x, y + bh, r); k.lineTo(6, y + bh); k.lineTo(-2, y + bh + 10); k.lineTo(-4, y + bh); k.arcTo(x, y + bh, x, y, r); k.arcTo(x, y, x + bw, y, r); k.closePath(); }, 2.6);
    c.fillStyle = INK; zl.forEach((z, i) => c.fillText(z, 0, y0 + 14 + i * 16));
  }
  c.restore();
}

// ---------- V9: Geschosse (Steine, Funken der Wildlinge; Pfeile der Helfer) ----------
function zeichneGeschoss(c, g, zeit) {
  c.save(); c.translate(g.x, g.y);
  if (g.art === 'pfeil' || g.art === 'turm') { c.rotate(Math.atan2(g.vy, g.vx)); pfx(c, null, (k) => { k.moveTo(-12, 0); k.lineTo(8, 0); }, 2.4); pfx(c, '#f6f2ea', (k) => { k.moveTo(8, -4); k.lineTo(14, 0); k.lineTo(8, 4); k.closePath(); }, 1.4); pfx(c, '#e8432e', (k) => { k.moveTo(-12, 0); k.lineTo(-16, -4); k.moveTo(-12, 0); k.lineTo(-16, 4); }, 2); }
  else if (g.art === 'funke') { const r = 6 + Math.sin(zeit * 30) * 1.5; pfx(c, '#ffb03a', (k) => k.arc(0, 0, r, 0, 7), 2); pfx(c, '#fff3a0', (k) => k.arc(0, 0, r * 0.45, 0, 7), 0); }
  else { c.rotate(g.t * 12); pfx(c, '#a07a52', (k) => { k.moveTo(-6, -2); k.lineTo(-2, -7); k.lineTo(6, -4); k.lineTo(5, 4); k.lineTo(-4, 6); k.closePath(); }, 2); }
  c.restore();
  c.fillStyle = 'rgba(20,30,20,.22)'; c.beginPath(); c.ellipse(g.x, g.y + 22, 6, 2.4, 0, 0, 7); c.fill();
}
