// V7 · Spielkern: Welt, Figuren, Monster, Elemente, Kamera und Zeichnen (Canvas2D, Draufsicht im Comic-Stil).
import { baueWelt, T, istFest, blockSetzen } from './welt.js';
import { createGelaende, createObjektBilder, zeichneFlamme } from './kulisse.js';
import { bilderFuer, zeichneMonster, INK } from './zeichnen.js';
import { createEffekte, LAUT } from './effekte.js';
import { FIG, elementeVon, pruefeWirken, createAbklingen, trifft, schaden, wirkung, REICHWEITE, SCHUB, imKegel, abstandZurStrecke, nameVon, rolleVon, paarVon } from './regeln.js';

const TEMPO = 4.4 * T, NPC_TEMPO = 2 * T;
const ZIELE = { erde: ['fels'], wasser: ['feuer'], feuer: ['dornen', 'schale'], luft: ['laub'] };

export function createSpiel(canvas, o = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const eff = createEffekte();
  const obild = createObjektBilder();
  let welt = null, gel = null, figur = null;
  const ab = createAbklingen();
  const spieler = { id: 'spieler', art: 'doris', x: 0, y: 0, fx: 0, fy: 1, laeuft: false, bildT: 0, wirkT: 0, wirkEl: null };
  let figurenNpc = [], dialogNpc = [], monster = [], katze = null;
  let zeit = 0, breite = 0, hoehe = 0, dpr = 1, zoom = 1, skala = 1, kx = 0, ky = 0;
  const sprites = new Map(); let spriteSkala = 0;
  const log = []; const fpsL = []; let fps = 0;
  const api = { log, get fps() { return fps; }, get welt() { return welt; }, get figur() { return figur; }, spieler, eff, ab,
    get monster() { return monster; }, get figurenNpc() { return figurenNpc; }, get dialogNpc() { return dialogNpc; }, get zeit() { return zeit; },
    pausiert: false, onWirken: null, onAbgelehnt: null, onNaehe: null };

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
    monster = welt.monsterOrte.map((m, i) => ({ id: 'monster:' + id + ':' + i, x: m.x, y: m.y, heim: { ...m }, leben: FIG.monster.leben, tot: 0, trefferT: 0, t: i * 1.3, ziel: null, warte: 0, vx: 0, vy: 0 }));
    setzeFiguren(ort);
  };
  function setzeFiguren(ort) {
    const alle = ['doris', 'robinhood', 'simon', 'christine', 'magiceric', 'maya', 'siva'].filter((a) => a !== figur);
    const partner = paarVon(figur);
    figurenNpc = alle.map((a) => {
      let fuehrer = null;
      if (a === 'siva' || a === partner) fuehrer = 'spieler';
      else if (a === 'christine' && figur !== 'magiceric') fuehrer = 'magiceric';
      const nah = fuehrer === 'spieler';
      const p = nah ? { x: spieler.x + (a === 'siva' ? -1.2 : 1.2) * T, y: spieler.y + 0.8 * T } : welt.figurOrte[a];
      return figurEnt(a, p, { fuehrer });
    });
    const maya = figur === 'maya' ? spieler : figurenNpc.find((f) => f.art === 'maya');
    katze = maya ? figurEnt('katze', { x: maya.x + 0.9 * T, y: maya.y + 0.4 * T }, { fuehrer: maya === spieler ? 'spieler' : 'maya', abstand: 0.9 }) : null;
  }
  api.setzeFigur = (id) => { figur = id; spieler.art = id; if (welt) setzeFiguren('start'); };

  // ---------- Größe ----------
  api.groesse = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1); breite = canvas.clientWidth; hoehe = canvas.clientHeight;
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
    m.leben -= schaden(element, FIG.figuren[figur].stufe); m.trefferT = 0.18;
    const st = schub * T, n = 8; for (let i = 0; i < n; i++) bewege(m, (nx * st) / n, (ny * st) / n, 12, false);
    if (m.leben <= 0) { m.tot = FIG.monster.wiederSekunden; eff.partikel('rauch', m.x, m.y - 10, 8); eff.wort(LAUT.puff, m.x, m.y, '#e8d0ff'); log.push({ typ: 'monster:besiegt', id: m.id }); }
  }
  function wirkeAuf(ob, element) {
    const w = wirkung(element, ob.art); if (!w) return false;
    if (ob.art === 'feuer' && ob.zustand === 'aus') return false;
    if (ob.art === 'schale' && ob.zustand === 'an') return false;
    log.push({ typ: 'welt:' + w, id: ob.id, art: ob.art, element });
    if (w === 'zerbrochen') { ob.zustand = 'weg'; blockSetzen(welt, ob, false); eff.partikel('stein', ob.x, ob.y - 10, 10); eff.wort(LAUT.fels, ob.x, ob.y); eff.spur('geroell', ob.x, ob.y); }
    if (w === 'geloescht') { ob.zustand = 'aus'; eff.partikel('rauch', ob.x, ob.y - 12, 7); eff.wort(LAUT.feuerAus, ob.x, ob.y, '#bfe8ff'); eff.spur('nass', ob.x, ob.y); }
    if (w === 'verbrannt') { ob.zustand = 'brennt'; ob.brennT = 0.7; eff.wort(LAUT.dornen, ob.x, ob.y, '#ffb04a'); }
    if (w === 'entzuendet') { ob.zustand = 'an'; eff.partikel('funke', ob.x, ob.y - 18, 6); eff.wort(LAUT.schale, ob.x, ob.y - 10, '#ffd25a'); }
    if (w === 'verweht') { ob.zustand = 'weg'; eff.partikel('blatt', ob.x, ob.y - 4, 14, spieler.fx * 0.6, spieler.fy * 0.6); eff.wort(LAUT.laub, ob.x, ob.y, '#ffd08a'); }
    return true;
  }
  api.wirke = (element) => {
    if (!welt || api.pausiert) return { ok: false, grund: 'pause' };
    const r = pruefeWirken(figur, element, ab, zeit);
    if (!r.ok) { api.onAbgelehnt && api.onAbgelehnt(element, r.grund); return r; }
    ab.starten(element, zeit);
    const ziel = zielSuche(element);
    if (ziel) blick(spieler, ziel.x - spieler.x, ziel.y - spieler.y);
    const nx = spieler.fx, ny = spieler.fy; spieler.wirkT = 0.32; spieler.wirkEl = element;
    const fa = FIG.elemente[element].faehigkeit;
    if (element === 'erde') {
      const nahZiel = ziel && Math.hypot(ziel.x - spieler.x, ziel.y - spieler.y) < 2.6 * T;
      const wx = nahZiel ? ziel.x : spieler.x + nx * 1.5 * T, wy = nahZiel ? ziel.y + 2 : spieler.y + ny * 1.5 * T;
      eff.wand(wx, wy, nx, ny); eff.wort(LAUT.erde, wx, wy, FIG.elemente.erde.hell); eff.partikel('stein', wx, wy - 6, 6);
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
      if (d > halt) { const s = Math.min(d - halt, tempo * (d > 3 * T ? 1.25 : 1) * dt); const dx = ((f.x - e.x) / d) * s, dy = ((f.y - e.y) / d) * s; e.laeuft = bewege(e, dx, dy, 8) ; blick(e, dx, dy); if (!e.laeuft) { e.x += dx; e.y += dy; e.laeuft = true; } }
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
    if (!api.pausiert) {
      const { x, y } = richtung; const l = Math.hypot(x, y);
      spieler.laeuft = l > 0.05 && spieler.wirkT <= 0.15;
      if (spieler.laeuft) { bewege(spieler, x * TEMPO * dt, y * TEMPO * dt, 9); blick(spieler, x, y); }
    } else spieler.laeuft = false;
    spieler.bildT += dt * (spieler.laeuft ? 1 : 0); spieler.wirkT = Math.max(0, spieler.wirkT - dt);
    for (const e of figurenNpc) { npcLaufen(e, dt, NPC_TEMPO); e.bildT += e.laeuft ? dt : 0; }
    if (katze) { npcLaufen(katze, dt, NPC_TEMPO * 1.3); katze.bildT += katze.laeuft ? dt : 0; }
    for (const n of dialogNpc) n.bildT += dt;
    // Monster: wandern um ihr Zuhause, nähern sich neugierig, kein Schaden an Figuren
    for (const m of monster) {
      m.t += dt; m.trefferT = Math.max(0, m.trefferT - dt);
      if (m.tot) { m.tot -= dt; if (m.tot <= 0) { m.tot = 0; m.leben = FIG.monster.leben; m.x = m.heim.x; m.y = m.heim.y; } continue; }
      const dS = Math.hypot(spieler.x - m.x, spieler.y - m.y);
      if (dS < 5 * T && dS > 1.4 * T && Math.hypot(m.x - m.heim.x, m.y - m.heim.y) < 7 * T) { const s = 1.4 * T * dt; bewege(m, ((spieler.x - m.x) / dS) * s, ((spieler.y - m.y) / dS) * s, 12, true); }
      else { if (m.warte > 0) m.warte -= dt; else { if (!m.ziel) { const a = Math.random() * 7; m.ziel = { x: m.heim.x + Math.cos(a) * 3 * T, y: m.heim.y + Math.sin(a) * 3 * T }; } const dx = m.ziel.x - m.x, dy = m.ziel.y - m.y, d = Math.hypot(dx, dy); if (d < 6) { m.ziel = null; m.warte = 1 + Math.random() * 2; } else if (!bewege(m, (dx / d) * T * dt, (dy / d) * T * dt, 12, true)) m.ziel = null; } }
    }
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
    if (e.art === 'magiceric') return { baum: 'eric-huette', ent: e };
    const els = elementeVon(e.art).map((x) => FIG.elemente[x].name).join(', ');
    return { kurz: { name: nameVon(e.art), zeile: [rolleVon(e.art), els].filter(Boolean).join(' · ') }, ent: e };
  };

  // ---------- Zeichnen ----------
  function zeichneEnt(e, art) {
    const B = bild(art); const hinten = e.fy < -0.5 && Math.abs(e.fx) < 0.75; const satz = hinten ? B.hinten : B.vorn;
    const i = e.wirkT > 0 ? 5 : e.laeuft ? 1 + (Math.floor(e.bildT * 8) % 4) : 0; const f = satz[i] || satz[0];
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
    kx = Math.max(0, Math.min(welt.w * T - bw, spieler.x - bw / 2)); ky = Math.max(0, Math.min(welt.h * T - bh, spieler.y - 20 - bh / 2));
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
    // y-sortierte Liste
    const rand = 3 * T; const sicht = (x, y) => x > kx - rand && x < kx + bw + rand && y > ky - rand && y < ky + bh + rand * 2;
    const l = [];
    for (const ob of welt.obj) if (ob.zustand !== 'weg' && sicht(ob.x, ob.y)) l.push({ y: ob.y, ob });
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
        if ((ob.art === 'feuer' && ob.zustand === 'ganz') || (ob.art === 'schale' && ob.zustand === 'an') || ob.zustand === 'brennt') { ctx.save(); ctx.translate(ob.x, ob.y - (ob.art === 'schale' ? 16 : 2)); zeichneFlamme(ctx, zeit + ob.x * 0.01, ob.art === 'schale' ? 0.7 : 1); ctx.restore(); }
        continue;
      }
      if (it.mon) { const m = it.mon; ctx.save(); ctx.translate(m.x, m.y); ctx.fillStyle = 'rgba(20,20,30,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 5, 0, 0, 7); ctx.fill(); zeichneMonster(ctx, m.t, m.trefferT); ctx.restore(); continue; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); zeichneEnt(it.ent, it.art); welt2(ctx);
    }
    eff.zeichneOben(ctx);
    // Hinweis über dem nächsten Gesprächspartner
    if (api.naechster && !api.pausiert) { const e = api.naechster.ent; ctx.save(); ctx.translate(e.x, e.y - (e.art === 'wolf' ? 40 : 62) + Math.sin(zeit * 4) * 2); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 0, 12, 9, 0, 0, 7); ctx.moveTo(-3, 8); ctx.lineTo(-6, 14); ctx.lineTo(2, 8.6); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; for (const x of [-5, 0, 5]) { ctx.beginPath(); ctx.arc(x, 0, 1.6, 0, 7); ctx.fill(); } ctx.restore(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const ms = performance.now() - t0; fpsL.push(ms); if (fpsL.length > 120) fpsL.shift();
  };
  api.messung = () => { const s = [...fpsL].sort((a, b) => a - b); return { mittelMs: s.reduce((a, b) => a + b, 0) / (s.length || 1), p95Ms: s[Math.floor(s.length * 0.95)] || 0, bloecke: gel ? gel.anzahl : 0 }; };
  api.setFps = (v) => { fps = v; };
  api.zentrum = () => api.bildschirm(spieler.x, spieler.y - 40);
  api.kopf = (e) => api.bildschirm(e.x, e.y - (e.art === 'wolf' ? 30 : 56));
  return api;
}
