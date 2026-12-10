// V9 · Siedlung im Spiel (Laufzeit): Sammeln, Rohstoff-Quellen mit Nachwachsen, Gebäude auf Bauplätzen (blockieren Kacheln),
// Turm schießt, Tempel heilt, Helfer mit einfachen Befehlen (folgen, sammeln, verteidigen, hierher), Verteidigungswellen,
// Händler begleiten, Reisesteine, Regionen und Nebel. Zustand (Rohstoffe, Bauten, Epoche) liegt in reich.js.
import { T, KACHEL } from '../v7/welt.js';
import { regionAn } from './grosswelt.js';
import { QUELLEN, NACHWACHSEN, sammelMenge, EINHEITEN, GEBAEUDE_LEBEN, WELLE, wellenGroesse, wellenStufe, wellenLohn, wellenTypen, epochenFaktor, ROH_NAME } from './regeln9.js';
import { gebaeudeBild, zeichneHelfer, zeichneBauplatz } from './zeichnen9.js';

const TEMPO = 4.4 * T;

export function createSiedlung({ spiel, reich, nebel, ton, melde }) {
  let welt = null; const vorrat = new Map(); // Objekt-ID → { rest, max, t }
  let helfer = []; let auswahl = 'alle'; let haendler = null; let herzLeben = GEBAEUDE_LEBEN.herz;
  let sammelAb = 0, regionT = 0, nebelT = 0, turmT = {}, tempelT = 0, kristallT = 0, regrowT = 0;
  const welle = { t: WELLE.abstand * 0.5, warnung: false, aktiv: false, dauer: 0, gesamt: 0 };
  const log = spiel.log; const ev = (e) => { log.push(e); return e; };
  let markierePlatz = null; // Bauplatz, der hervorgehoben wird (Panel offen)

  const platzMitte = (p) => ({ x: (p.tx + p.w / 2) * T, y: (p.ty + p.h) * T - 6 });
  const bauten = () => { const b = reich.bauten; return welt ? welt.bauplaetze.filter((p) => b[p.id]).map((p) => ({ p, b: b[p.id], ...platzMitte(p) })) : []; };
  const depots = () => { const l = bauten().filter((x) => x.b.typ === 'lager').map((x) => ({ x: x.x, y: x.y + 10 })); l.push({ x: welt.herz.x, y: welt.herz.y + 1.6 * T }); return l; };
  const naechstes = (liste, x, y) => { let b = null, bd = 1e12; for (const p of liste) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } } return b; };

  function blockBauten() { // Gebäude blockieren ihre Bauplatz-Kacheln (Rand bleibt begehbar)
    if (!welt) return; const b = reich.bauten;
    for (const p of welt.bauplaetze) { const belegt = !!b[p.id]; for (let y = p.ty; y < p.ty + p.h; y++) for (let x = p.tx; x < p.tx + p.w; x++) if (welt.fest[y]) welt.fest[y][x] = belegt ? 2 : 0; }
    // Herz (Mitte, 2×2)
    for (let y = Math.floor(welt.herz.y / T) - 1; y <= Math.floor(welt.herz.y / T); y++) for (let x = Math.floor(welt.herz.x / T) - 1; x <= Math.floor(welt.herz.x / T); x++) welt.fest[y][x] = 2;
  }
  function neueHelfer() {
    const alt = new Map(helfer.map((h) => [h.id, h]));
    helfer = reich.einheiten.map((e, i) => { const a = alt.get(e.id); if (a) return a; const u = EINHEITEN[e.typ]; const max = Math.round(u.leben * epochenFaktor(reich.epoche));
      const w = (i / 12) * Math.PI * 2; const p = spiel.freierPlatz(welt.herz.x + Math.cos(w) * 2.4 * T, welt.herz.y + 1.5 * T + Math.sin(w) * 1.2 * T);
      return { id: e.id, typ: e.typ, x: p.x, y: p.y, fx: 0, fy: 1, t: Math.random() * 5, laeuft: false, befehl: e.typ === 'sammler' ? 'sammeln' : 'verteidigen', punkt: null, ziel: null, last: null, lastN: 0, arbeitT: 0, cd: 0, schlagT: 0, leben: max, max, ruht: 0, steckT: 0, gewaehlt: false };
    });
  }
  function haendlerPruefen() {
    const sch = reich.schritt();
    if (sch && sch.typ === 'begleiten') { if (!haendler) { const s = welt.haendler.start; haendler = { typ: 'haendler', x: s.x, y: s.y, fx: 0, fy: 1, t: 0, laeuft: false, folgt: false, leben: 10, max: 10, ruht: 0 }; } }
    else if (haendler && !haendler.angekommen) haendler = null;
  }
  const api = {
    get helfer() { return helfer; }, get haendler() { return haendler; }, get welle() { return { ...welle }; }, get auswahl() { return auswahl; }, get herzLeben() { return herzLeben; },
    set markierePlatz(p) { markierePlatz = p; },
    betreten(w) {
      welt = w; vorrat.clear(); helfer = []; haendler = null; herzLeben = GEBAEUDE_LEBEN.herz; welle.aktiv = false; welle.warnung = false; welle.t = Math.max(welle.t, 60);
      for (const o of welt.obj) { if (o.art === 'reisestein') o.aktiv = reich.reisesteinAktiv(o.reise); }
      blockBauten(); neueHelfer(); haendlerPruefen(); nebel.setzeWelt(w); nebel.aufdecken(spiel.spieler.x, spiel.spieler.y, 12);
      spiel.wellenZiel = { x: welt.herz.x, y: welt.herz.y + T };
    },
    /** Nach Bauen/Rekrutieren: Laufzeit an den Zustand anpassen. */
    aktualisieren() { if (!welt) return; blockBauten(); neueHelfer(); haendlerPruefen(); },
    // ---------- Sammeln ----------
    quelleBei(x, y, r = 1.8 * T) {
      if (!welt) return null; let best = null, bd = r;
      for (const o of welt.obj) { const q = QUELLEN[o.art]; if (!q || o.zustand === 'weg' || o.zustand === 'leer' || o.zustand === 'brennt') continue; const dx = Math.abs(o.x - x), dy = Math.abs(o.y - y); if (dx > r || dy > r) continue; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = o; } }
      return best;
    },
    nehmen(o, menge) {
      const q = QUELLEN[o.art]; let v = vorrat.get(o.id); if (!v) { v = { rest: q.vorrat, max: q.vorrat, t: 0, o }; vorrat.set(o.id, v); }
      const n = Math.min(menge, v.rest); v.rest -= n; if (v.rest <= 0) o.zustand = 'leer'; return n;
    },
    rest(o) { const v = vorrat.get(o.id); return v ? v.rest : (QUELLEN[o.art] || {}).vorrat || 0; },
    /** Spielfigur sammelt an der nächsten Quelle (Taste F / Knopf). */
    sammeln() {
      if (!welt || spiel.pausiert || spiel.zeit < sammelAb) return null; const s = spiel.spieler; const o = api.quelleBei(s.x, s.y - 4); if (!o) return null;
      sammelAb = spiel.zeit + 0.35; const q = QUELLEN[o.art]; const n = api.nehmen(o, sammelMenge(q.res, reich.lagerStufe())); if (!n) return null;
      reich.gib(q.res, n); spiel.zahl(`+${n} ${ROH_NAME[q.res]}`, o.x, o.y - 50, q.res === 'kristall' ? '#9ae4ff' : '#fff3a0'); spiel.eff.partikel(q.res === 'holz' ? 'blatt' : q.res === 'stein' ? 'stein' : 'stern', o.x, o.y - 20, 4);
      spiel.ruetteln(1.5, 0.06); ton && ton.spiele('sammeln'); return ev({ typ: 'v9:gesammelt', res: q.res, n, id: o.id });
    },
    // ---------- Befehle ----------
    waehle(typ) { auswahl = typ; for (const h of helfer) h.gewaehlt = typ === 'alle' || h.typ === typ; return helfer.filter((h) => h.gewaehlt).length; },
    befehl(art, punkt) {
      const l = helfer.filter((h) => auswahl === 'alle' || h.typ === auswahl); let i = 0;
      for (const h of l) { h.befehl = art; h.ziel = null; h.punkt = punkt ? { x: punkt.x + ((i % 4) - 1.5) * 0.9 * T, y: punkt.y + (Math.floor(i / 4) - 0.5) * 0.9 * T } : null; i++; }
      ev({ typ: 'v9:befehl', befehl: art, auswahl, anzahl: l.length }); return l.length;
    },
    anzahl(typ) { return helfer.filter((h) => typ === 'alle' || h.typ === typ).length; },
    // ---------- Ziele für Wildlinge (Helfer, Gebäude, Händler) ----------
    ziele() {
      if (!welt) return []; const l = [];
      for (const h of helfer) if (!h.ruht) l.push({ x: h.x, y: h.y, r: 4, treffen: (n) => helferTreffer(h, n) });
      if (haendler && haendler.folgt && !haendler.ruht && !haendler.angekommen) l.push({ x: haendler.x, y: haendler.y, r: 4, treffen: (n) => haendlerTreffer(n) });
      if (welle.aktiv || welle.warnung) { for (const b of bauten()) l.push({ x: b.x, y: b.y, r: 1.3 * T, treffen: (n) => gebaeudeTreffer(b.p.id, n) }); l.push({ x: welt.herz.x, y: welt.herz.y + 6, r: 1.1 * T, treffen: (n) => { herzLeben = Math.max(1, herzLeben - n); spiel.zahl('-' + n, welt.herz.x, welt.herz.y - 120, '#ff6a5a'); } }); }
      return l;
    },
    update(dt) {
      if (!welt || spiel.pausiert) return; const s = spiel.spieler;
      // Regionen, Reisesteine, Nebel
      regionT -= dt; if (regionT <= 0) { regionT = 0.4;
        const r = regionAn(welt, Math.floor(s.x / T), Math.floor(s.y / T)); if (r && reich.regionEntdeckt(r.id) && r.id !== 'heimat') { melde(`Neue Region: ${r.name}`); ev({ typ: 'v9:region', region: r.id, name: r.name }); } // Heimat: still bekannt, keine EP
        for (const o of welt.obj) if (o.art === 'reisestein' && !o.aktiv && Math.abs(o.x - s.x) < 2.4 * T && Math.abs(o.y - s.y) < 2.4 * T) { o.aktiv = true; reich.reisesteinAn(o.reise); const st = welt.reisesteine.find((x) => x.id === o.reise); melde(`Reisestein aktiviert: ${st ? st.name : ''}`); spiel.eff.ring(o.x, o.y, '#4ab8f0', 2); ev({ typ: 'v9:reisestein', id: o.reise }); }
      }
      nebelT -= dt; if (nebelT <= 0) { nebelT = 0.25; nebel.aufdecken(s.x, s.y, 11); } nebel.tick(dt);
      // Nachwachsen
      regrowT += dt; if (regrowT >= 1) { regrowT = 0; for (const [id, v] of vorrat) { if (v.rest >= v.max) continue; v.t += 1; if (v.t >= NACHWACHSEN) { v.t = 0; v.rest++; if (v.o.zustand === 'leer') v.o.zustand = 'ganz'; if (v.rest >= v.max) vorrat.delete(id); } } }
      // Gebäude: Turm schießt, Tempel heilt und bringt Kristall
      const fb = epochenFaktor(reich.epoche);
      for (const b of bauten()) {
        if (b.b.typ === 'turm') { turmT[b.p.id] = (turmT[b.p.id] || 0) - dt; if (turmT[b.p.id] <= 0) { const rw = (8 + 2 * b.b.stufe) * T; const m = naechstes(spiel.monster.filter((m) => !m.tot && Math.hypot(m.x - b.x, m.y - b.y) < rw), b.x, b.y); if (m) { turmT[b.p.id] = 1.5 - 0.25 * b.b.stufe; spiel.schiesse(b.x, b.y - (120 + b.b.stufe * 14), m, Math.round((1 + b.b.stufe) * fb), 'turm'); ton && ton.spiele('wurf'); } else turmT[b.p.id] = 0.3; } }
      }
      const tempel = bauten().filter((b) => b.b.typ === 'tempel'); if (tempel.length) { tempelT += dt; kristallT += dt;
        if (tempelT > 5) { tempelT = 0; if (Math.hypot(s.x - welt.herz.x, s.y - welt.herz.y) < 9 * T) spiel.heile(1); for (const h of helfer) if (!h.ruht && h.leben < h.max) h.leben = Math.min(h.max, h.leben + 2); }
        const st = tempel.reduce((a, b) => a + b.b.stufe, 0); if (kristallT > 30 / st) { kristallT = 0; reich.gib('kristall', 1); ev({ typ: 'v9:gesammelt', res: 'kristall', n: 1, tempel: true }); } }
      // Helfer
      for (const h of helfer) helferUpdate(h, dt);
      // Händler
      haendlerPruefen(); // Aufbau-Schritt kann sich jederzeit ändern (z. B. nach dem Lager)
      if (haendler) haendlerUpdate(dt);
      // Wellen
      welleUpdate(dt);
    },
    // ---------- Zeichnen (Haken im Spielkern) ----------
    boden(c, kx, ky, bw, bh) {
      if (!welt) return; const b = reich.bauten; const nah = Math.abs(spiel.spieler.x - welt.herz.x) < 30 * T && Math.abs(spiel.spieler.y - welt.herz.y) < 24 * T; if (!nah) return;
      for (const p of welt.bauplaetze) if (!b[p.id]) zeichneBauplatz(c, p, T, markierePlatz === p.id);
    },
    sortier(l, sicht) {
      if (!welt) return; const sk = spiel.skala; const ep = reich.epoche;
      for (const b of bauten()) if (sicht(b.x, b.y - 2 * T)) l.push({ y: b.y, zeichne: (c) => { const bi = gebaeudeBild(b.b.typ, ep, b.b.stufe, sk); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const [sx, sy] = spiel.aufBild(b.x, b.y); c.drawImage(bi.c, Math.round(sx - bi.ox), Math.round(sy - bi.oy)); c.restore(); if (b.b.leben < b.b.max) balken(c, b.x, b.y - 150, b.b.leben / b.b.max); } });
      if (sicht(welt.herz.x, welt.herz.y)) l.push({ y: welt.herz.y + 6, zeichne: (c) => { const bi = gebaeudeBild('herz', ep, 1, sk); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const [sx, sy] = spiel.aufBild(welt.herz.x, welt.herz.y + 6); c.drawImage(bi.c, Math.round(sx - bi.ox), Math.round(sy - bi.oy)); c.restore(); if (herzLeben < GEBAEUDE_LEBEN.herz) balken(c, welt.herz.x, welt.herz.y - 140, herzLeben / GEBAEUDE_LEBEN.herz); } });
      for (const h of helfer) if (sicht(h.x, h.y)) l.push({ y: h.y, zeichne: (c) => { c.save(); c.translate(h.x, h.y); zeichneHelfer(c, h, ep, spiel.zeit); c.restore(); } });
      if (haendler && sicht(haendler.x, haendler.y)) l.push({ y: haendler.y, zeichne: (c) => { c.save(); c.translate(haendler.x, haendler.y); zeichneHelfer(c, haendler, ep, spiel.zeit); c.restore();
        if (!haendler.folgt && !haendler.angekommen) { c.save(); c.translate(haendler.x, haendler.y - 72 + Math.sin(spiel.zeit * 4) * 3); c.fillStyle = '#ffe14a'; c.strokeStyle = '#1b1410'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1b1410'; c.font = '900 13px Philosopher, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 0, 1); c.restore(); } } });
    },
    zielPunkt() {
      const sch = reich.schritt(); if (!sch || !welt) return null; const s = spiel.spieler;
      if (sch.typ === 'erkunden') { const r = welt.regionen.find((x) => x.id === sch.region); const st = welt.reisesteine.find((x) => x.region === sch.region); if (r && st) return { x: st.x, y: st.y }; }
      if (sch.typ === 'sammeln') { let best = null, bd = 1e12; const res = sch.res; for (const o of welt.obj) { const q = QUELLEN[o.art]; if (!q || q.res !== res || o.zustand === 'leer' || o.zustand === 'weg') continue; const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < bd) { bd = d; best = o; } } return best ? { x: best.x, y: best.y } : null; }
      if (sch.typ === 'begleiten' && haendler) return haendler.folgt ? { x: welt.herz.x, y: welt.herz.y + T } : { x: haendler.x, y: haendler.y };
      if (['bauen', 'rekrutieren', 'epoche', 'verteidigen'].includes(sch.typ)) return Math.hypot(s.x - welt.herz.x, s.y - welt.herz.y) > 10 * T ? { x: welt.herz.x, y: welt.herz.y + T } : null;
      return null;
    },
    /** Nur für Tests. */
    welleJetzt(warnSek = 0.3) { welle.aktiv = false; welle.warnung = false; welle.t = warnSek; }, // Test: Warnung sofort, Start nach warnSek
    welleBeenden() { for (const m of spiel.monster) if (m.welle && !m.tot) spiel.schadeGegner(m, 999, 'test'); },
  };
  function balken(c, x, y, a) { c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#1b1410'; c.lineWidth = 2; c.fillRect(x - 30, y, 60, 7); c.strokeRect(x - 30, y, 60, 7); c.fillStyle = a > 0.5 ? '#4ad07a' : '#ffb03a'; c.fillRect(x - 30, y, 60 * Math.max(0, a), 7); c.restore(); }
  function helferTreffer(h, n) { h.leben -= n; spiel.zahl('-' + n, h.x, h.y - 50, '#ff6a5a'); if (h.leben <= 0) { h.leben = 0; h.ruht = 12; h.last = null; h.lastN = 0; spiel.eff.partikel('stern', h.x, h.y - 30, 4); ev({ typ: 'v9:helfer:ruht', id: h.id, einheit: h.typ }); } }
  function haendlerTreffer(n) { haendler.leben -= n; spiel.zahl('-' + n, haendler.x, haendler.y - 50, '#ff6a5a'); if (haendler.leben <= 0) { const s = welt.haendler.start; melde('Der Händler braucht eine Pause und geht zurück. Hol ihn nochmal ab!'); haendler.x = s.x; haendler.y = s.y; haendler.leben = haendler.max; haendler.folgt = false; ev({ typ: 'v9:begleiten:pause' }); } }
  function gebaeudeTreffer(id, n) { const b = reich.bauten[id]; if (!b) return; reich.setzeLeben(id, b.leben - n); const p = welt.bauplaetze.find((x) => x.id === id); const m = platzMitte(p); spiel.zahl('-' + n, m.x, m.y - 100, '#ff6a5a'); ev({ typ: 'v9:gebaeude:getroffen', id, schaden: n }); }
  function laufe(h, tx, ty, tempo, dt, halt = 6) {
    const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy); if (d < halt) { h.laeuft = false; return true; }
    const st = Math.min(d, tempo * dt); const ok = spiel.bewege(h, (dx / d) * st, (dy / d) * st, 7); h.laeuft = true; if (Math.abs(dx) > 1) h.fx = dx > 0 ? 1 : -1;
    if (!ok) { h.steckT += dt; if (h.steckT > 0.6) { spiel.bewege(h, (dy / d) * st * 2, (-dx / d) * st * 2, 7); } if (h.steckT > 2.5) { h.x += (dx / d) * T; h.y += (dy / d) * T; h.steckT = 0; } } else h.steckT = 0;
    return false;
  }
  function helferUpdate(h, dt) {
    h.t += dt; h.cd = Math.max(0, h.cd - dt); h.schlagT = Math.max(0, h.schlagT - dt);
    if (h.ruht) { h.ruht = Math.max(0, h.ruht - dt); h.laeuft = false; if (!h.ruht) { h.leben = h.max; const p = spiel.freierPlatz(welt.herz.x + T, welt.herz.y + 1.5 * T); h.x = p.x; h.y = p.y; } return; }
    const u = EINHEITEN[h.typ]; const tempo = u.tempo * T; const s = spiel.spieler; const fb = epochenFaktor(reich.epoche);
    const anker = h.befehl === 'folgen' ? { x: s.x - s.fx * 1.4 * T + ((h.t * 7) % 3 - 1) * 0.3 * T, y: s.y - s.fy * 1.4 * T } : h.befehl === 'hierher' && h.punkt ? h.punkt : { x: welt.herz.x + (parseInt(h.id.slice(1), 10) % 5 - 2) * 1.1 * T, y: welt.herz.y + 2.2 * T + (parseInt(h.id.slice(1), 10) % 3) * 0.6 * T };
    // Kampf (Wächter, Bogenschützen; Sammler fliehen nur). „Verteidigen“ deckt den ganzen Siedlungsplatz ab (15 Kacheln ums Herz).
    if (u.schaden) {
      const ar = h.befehl === 'folgen' ? 5 * T : h.befehl === 'verteidigen' ? 15 * T : 7 * T; const bezug = h.befehl === 'folgen' ? h : anker;
      const m = naechstes(spiel.monster.filter((m) => !m.tot && Math.abs(m.x - bezug.x) < ar && Math.abs(m.y - bezug.y) < ar && Math.hypot(m.x - bezug.x, m.y - bezug.y) < ar), h.x, h.y);
      if (m) { const d = Math.hypot(m.x - h.x, m.y - h.y); const rw = u.reichweite * T;
        if (d > rw) laufe(h, m.x, m.y, tempo * 1.1, dt, rw * 0.8); else { h.laeuft = false; h.fx = m.x > h.x ? 1 : -1;
          if (h.cd <= 0) { const sch = Math.max(1, Math.round(u.schaden * fb)); if (h.typ === 'schuetze') { spiel.schiesse(h.x, h.y - 26, m, sch, 'pfeil'); h.cd = 1.3; } else { spiel.schadeGegner(m, sch, 'helfer'); h.schlagT = 0.2; h.cd = 0.9; spiel.eff.ring(m.x, m.y, '#cfe8ff', 0.6); } } }
        return; }
    }
    if (h.typ === 'sammler' && h.befehl === 'sammeln') {
      if (h.lastN > 0) { const dp = naechstes(depots(), h.x, h.y); if (laufe(h, dp.x, dp.y, tempo, dt, 0.9 * T)) { reich.gib(h.last, h.lastN); spiel.zahl(`+${h.lastN} ${ROH_NAME[h.last]}`, h.x, h.y - 50, '#c8ffb0'); ev({ typ: 'v9:gesammelt', res: h.last, n: h.lastN, helfer: true }); h.last = null; h.lastN = 0; h.ziel = null; } return; }
      if (!h.ziel || h.ziel.zustand === 'leer' || h.ziel.zustand === 'weg') { h.ziel = quelleFuerHelfer(h); h.arbeitT = 0; if (!h.ziel) { laufe(h, anker.x, anker.y, tempo, dt); return; } }
      if (laufe(h, h.ziel.x, h.ziel.y + 8, tempo, dt, 1.1 * T)) { h.arbeitT += dt; h.fx = h.ziel.x > h.x ? 1 : -1; if (h.arbeitT > 1.5) { const q = QUELLEN[h.ziel.art]; const n = api.nehmen(h.ziel, sammelMenge(q.res, reich.lagerStufe()) + 1); h.arbeitT = 0; if (n) { h.last = q.res; h.lastN = n; } else h.ziel = null; } }
      return;
    }
    laufe(h, anker.x, anker.y, tempo * (h.befehl === 'folgen' ? 1.4 : 1), dt, h.befehl === 'folgen' ? 1.2 * T : 8);
    if (h.befehl === 'folgen' && Math.hypot(s.x - h.x, s.y - h.y) > 16 * T) { h.x = s.x - T; h.y = s.y + T; }
  }
  function quelleFuerHelfer(h) {
    const r = reich.res; const arten = ['holz', 'stein', 'nahrung'].sort((a, b) => r[a] - r[b]); const dp = naechstes(depots(), h.x, h.y); const R = 22 * T;
    for (const res of arten) { let best = null, bd = R; for (const o of welt.obj) { const q = QUELLEN[o.art]; if (!q || q.res !== res || o.zustand === 'leer' || o.zustand === 'weg' || o.zustand === 'brennt') continue; const dx = Math.abs(o.x - dp.x), dy = Math.abs(o.y - dp.y); if (dx > R || dy > R) continue; const d = Math.hypot(dx, dy) + (helfer.some((x) => x !== h && x.ziel === o) ? 3 * T : 0); if (d < bd) { bd = d; best = o; } } if (best) return best; }
    return null;
  }
  function haendlerUpdate(dt) {
    const h = haendler; h.t += dt; const s = spiel.spieler;
    if (h.angekommen) { h.laeuft = false; return; }
    if (!h.folgt) { h.laeuft = false; if (Math.hypot(s.x - h.x, s.y - h.y) < 2.6 * T) { h.folgt = true; melde('Der Händler folgt dir. Bring ihn sicher zur Siedlung!'); ev({ typ: 'v9:begleiten:start' }); } return; }
    const d = Math.hypot(s.x - h.x, s.y - h.y);
    if (d > 18 * T) { h.laeuft = false; return; } // wartet, wenn man zu weit wegläuft (z. B. Schnellreise)
    laufe(h, s.x - s.fx * 1.6 * T, s.y - s.fy * 1.6 * T, TEMPO * 0.92, dt, 1.4 * T);
    if (Math.hypot(h.x - welt.herz.x, h.y - welt.herz.y) < 4 * T) {
      h.angekommen = true; h.folgt = false; reich.gibAlle({ nahrung: 20, kristall: 2 }); melde('Der Händler ist angekommen! +20 Nahrung, +2 Kristall'); ton && ton.spiele('auftrag'); ev({ typ: 'v9:begleitet' });
    }
  }
  function welleUpdate(dt) {
    const s = spiel.spieler; const reg = regionAn(welt, Math.floor(s.x / T), Math.floor(s.y / T)); const da = reg && reg.id === 'siedlung';
    const anzahlBauten = Object.keys(reich.bauten).length;
    if (welle.aktiv) {
      welle.dauer += dt; const rest = spiel.monster.filter((m) => m.welle && !m.tot).length; welle.rest = rest;
      if (rest === 0) { welle.aktiv = false; const nr = reich.welleGehalten(); const lohn = wellenLohn(nr); reich.gibAlle(lohn); welle.t = WELLE.abstand; herzLeben = GEBAEUDE_LEBEN.herz;
        melde(`Welle gehalten! Belohnung: ${Object.entries(lohn).map(([r, v]) => `${v} ${ROH_NAME[r]}`).join(', ')}`); ton && ton.spiele('sieg'); ev({ typ: 'v9:welle:gehalten', nr }); }
      else if (welle.dauer > 150) { welle.aktiv = false; for (const m of spiel.monster) if (m.welle && !m.tot) { m.tot = 1; spiel.eff.partikel('rauch', m.x, m.y - 10, 6); } reich.welleVorbei(); welle.t = WELLE.abstand; melde('Die Wildlinge ziehen sich zurück.'); ev({ typ: 'v9:welle:abgezogen' }); }
      return;
    }
    if (anzahlBauten < WELLE.minGebaeude && !welle.warnung) return;
    if (!da && !welle.warnung) return; // Wellen nur, wenn man in der Siedlung ist (kein Frust in der Ferne)
    welle.t -= dt;
    if (!welle.warnung && welle.t <= WELLE.warnung) { welle.warnung = true; welle.t = Math.min(welle.t, WELLE.warnung); melde('Achtung: Wildlinge sind auf dem Weg zur Siedlung!'); ton && ton.spiele('welle'); ev({ typ: 'v9:welle:warnung', nr: reich.welle.nr + 1 }); }
    if (welle.warnung && welle.t <= 0) {
      welle.warnung = false; welle.aktiv = true; welle.dauer = 0; const nr = reich.welle.nr + 1; const g = wellenGroesse(nr, reich.epoche); const st = wellenStufe(reich.epoche); const typen = wellenTypen(nr, g);
      typen.forEach((typ, i) => { const p = welt.wellenStart[i % welt.wellenStart.length]; spiel.gegnerSetzen(typ, p.x + ((i % 3) - 1) * T, p.y + (Math.floor(i / 3) % 3 - 1) * T, { stufe: st, welle: true }); });
      welle.gesamt = g; welle.rest = g; ton && ton.spiele('boss'); ev({ typ: 'v9:welle:start', nr, anzahl: g });
    }
  }
  return api;
}
