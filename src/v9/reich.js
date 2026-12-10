// V9 · Siedlung als reiner Zustand (kein DOM): Rohstoffe, Bauplätze mit Gebäuden, Epoche, Helfer, Wellen-Zähler und die
// Aufbau-Auftragskette. Ein gemeinsamer Stand für beide Welten. Speicher wird hereingereicht (localStorage oder Test-Speicher).
import { ROHSTOFFE, GEBAEUDE, GEBAEUDE_LEBEN, EPOCHEN, EINHEITEN, epocheIndex, gebaeudeKosten, kannBezahlen, maxGebaeudeStufe, einheitenPlatz } from './regeln9.js';
import { BAUPLAETZE } from './grosswelt.js';

export const SCHLUESSEL_V9 = { stand: 'universal-v9-spielstand', entdeckt: 'universal-v9-entdeckt', ton: 'universal-v9-ton', tutorial: 'universal-v9-tutorial',
  reich: 'universal-v9-reich', nebel: 'universal-v9-nebel', teaser: 'universal-v9-teaser' };
const ALT_V8 = { stand: 'universal-v8-spielstand', entdeckt: 'universal-v8-entdeckt', ton: 'universal-v8-ton', tutorial: 'universal-v8-tutorial' };

/**
 * V8-Fortschritt übernehmen (einmalig): EP, Auftragsketten, Statistik, Entdecktes, Ton und Einführung.
 * Die V8-Schlüssel bleiben unverändert stehen. Rückgabe: Liste der übernommenen Schlüssel.
 */
export function migriereV8(speicher) {
  const l = []; if (!speicher) return l;
  for (const k of Object.keys(ALT_V8)) {
    try { const neu = speicher.getItem(SCHLUESSEL_V9[k]); const alt = speicher.getItem(ALT_V8[k]); if (neu == null && alt != null) { speicher.setItem(SCHLUESSEL_V9[k], alt); l.push(k); } } catch (_) { /* gesperrt */ }
  }
  return l;
}

/** Aufbau-Kette (Siva erklärt). Schritt-Typen: erkunden (Region), sammeln (Rohstoff, Menge), bauen, rekrutieren, begleiten, epoche, verteidigen. */
export const AUFBAU = {
  titel: 'Eine Siedlung für alle',
  schritte: [
    { id: 'b-erkunden', typ: 'erkunden', region: 'siedlung', text: 'Erkunde das Siedlungsland im Osten', siva: 'Östlich vom Dorf liegt freies Land. Dort bauen wir eine Siedlung! Folg dem Weg nach Osten.' },
    { id: 'b-holz', typ: 'sammeln', res: 'holz', anzahl: 15, text: 'Sammle Holz', siva: 'Wir brauchen Holz. Stell dich an einen Baum und drück Sammeln (F).' },
    { id: 'b-haus', typ: 'bauen', gebaeude: 'haus', text: 'Baue ein Haus', siva: 'Öffne die Siedlung (B) und bau ein Haus auf einem freien Bauplatz.' },
    { id: 'b-sammler', typ: 'rekrutieren', einheit: 'sammler', anzahl: 2, text: 'Hol zwei Sammler', siva: 'Sammler helfen beim Sammeln. Sie kosten etwas Nahrung – Beerenbüsche liefern sie.' },
    { id: 'b-lager', typ: 'bauen', gebaeude: 'lager', text: 'Baue ein Lager', siva: 'Ein Lager bringt mehr Ertrag. Die Sammler liefern dort ab.' },
    { id: 'b-haendler', typ: 'begleiten', text: 'Begleite den Händler zur Siedlung', siva: 'Ein Händler will zu uns, traut sich aber nicht allein. Hol ihn am Reisestein im Dorf ab und bring ihn sicher her!' },
    { id: 'b-antike', typ: 'epoche', epoche: 'antike', text: 'Steig in die Antike auf', siva: 'Mit Haus und Lager können wir eine neue Epoche beginnen: die Antike!' },
    { id: 'b-turm', typ: 'bauen', gebaeude: 'turm', text: 'Baue einen Turm', siva: 'Wildlinge haben uns entdeckt. Ein Turm schützt die Siedlung.' },
    { id: 'b-welle', typ: 'verteidigen', text: 'Halte eine Wildling-Welle auf', siva: 'Sie kommen! Halte die Siedlung, bis die Welle vorbei ist.' },
    { id: 'b-berge', typ: 'erkunden', region: 'berge', text: 'Erkunde das Gebirge', siva: 'Im Gebirge hinter dem Fluss gibt es Kristalle. Sei vorsichtig, dort sind die Wildlinge stärker.' },
    { id: 'b-kristall', typ: 'sammeln', res: 'kristall', anzahl: 5, text: 'Sammle Kristalle', siva: 'Kristalle glitzern blau. Fünf Stück brauchen wir für das Mittelalter.' },
    { id: 'b-mittelalter', typ: 'epoche', epoche: 'mittelalter', text: 'Steig ins Mittelalter auf', siva: 'Werkstatt und Turm stehen – jetzt das Mittelalter!' },
  ],
};

const neuerStand = () => ({ v: 1, res: { holz: 0, stein: 0, nahrung: 0, kristall: 0 }, epoche: 'urzeit', bauten: {}, einheiten: [], nr: 0,
  welle: { nr: 0, gehalten: 0 }, aufbau: { schritt: 0, zaehler: 0, fertig: false }, regionen: {}, reisesteine: { 'rs-heimat': true }, stat: { gesammelt: 0, gebaut: 0, wellen: 0 } });

export function createReich(speicher, uhr = () => Date.now()) {
  const lies = () => { try { const d = JSON.parse((speicher && speicher.getItem(SCHLUESSEL_V9.reich)) || 'null'); if (d && d.v === 1) { const n = neuerStand(); return { ...n, ...d, res: { ...n.res, ...d.res }, welle: { ...n.welle, ...d.welle }, aufbau: { ...n.aufbau, ...d.aufbau }, stat: { ...n.stat, ...d.stat } }; } } catch (_) { /* */ } return neuerStand(); };
  let s = lies();
  const schreib = () => { try { speicher && speicher.setItem(SCHLUESSEL_V9.reich, JSON.stringify(s)); } catch (_) { /* gesperrt */ } };
  const zahle = (k) => { for (const [r, v] of Object.entries(k)) s.res[r] -= v; };
  const stufenVon = (typ) => Object.values(s.bauten).filter((b) => b.typ === typ).reduce((a, b) => a + b.stufe, 0);
  const hat = (typ) => Object.values(s.bauten).some((b) => b.typ === typ);
  const ep = () => epocheIndex(s.epoche);
  const api = {
    get res() { return { ...s.res }; }, get epoche() { return s.epoche; }, get epocheName() { return EPOCHEN[ep()].name; },
    get bauten() { return JSON.parse(JSON.stringify(s.bauten)); }, get einheiten() { return s.einheiten.map((e) => ({ ...e })); },
    get welle() { return { ...s.welle }; }, get stat() { return { ...s.stat }; },
    hat, stufenVon,
    platz: () => einheitenPlatz(stufenVon('haus')),
    lagerStufe: () => Math.max(0, ...Object.values(s.bauten).filter((b) => b.typ === 'lager').map((b) => b.stufe), 0),
    /** Rohstoff dazu (n kann negativ sein, nie unter 0). */
    gib(res, n) { if (!ROHSTOFFE.includes(res)) return 0; const v = s.res[res]; s.res[res] = Math.max(0, v + Math.round(n)); if (n > 0) s.stat.gesammelt += n; schreib(); return s.res[res] - v; },
    gibAlle(k) { for (const [r, v] of Object.entries(k)) api.gib(r, v); },
    verfuegbar(typ) { const g = GEBAEUDE[typ]; return !!g && ep() >= epocheIndex(g.ab); },
    /** Bauen auf einem freien Platz. Rückgabe { ok, grund? } */
    baue(platz, typ) {
      const p = BAUPLAETZE.find((x) => x.id === platz); if (!p) return { ok: false, grund: 'platz' };
      if (s.bauten[platz]) return { ok: false, grund: 'belegt' };
      if (!api.verfuegbar(typ)) return { ok: false, grund: 'epoche' };
      const k = gebaeudeKosten(typ, 1); if (!kannBezahlen(s.res, k)) return { ok: false, grund: 'rohstoffe', kosten: k };
      zahle(k); s.bauten[platz] = { typ, stufe: 1, leben: GEBAEUDE_LEBEN[typ], max: GEBAEUDE_LEBEN[typ] }; s.stat.gebaut++; schreib(); return { ok: true, kosten: k };
    },
    ausbauen(platz) {
      const b = s.bauten[platz]; if (!b) return { ok: false, grund: 'leer' };
      if (b.stufe >= maxGebaeudeStufe(s.epoche)) return { ok: false, grund: b.stufe >= 3 ? 'max' : 'epoche' };
      const k = gebaeudeKosten(b.typ, b.stufe + 1); if (!kannBezahlen(s.res, k)) return { ok: false, grund: 'rohstoffe', kosten: k };
      zahle(k); b.stufe++; b.max = Math.round(GEBAEUDE_LEBEN[b.typ] * (1 + 0.5 * (b.stufe - 1))); b.leben = b.max; schreib(); return { ok: true, kosten: k, stufe: b.stufe };
    },
    /** Reparieren kostet etwas Holz/Stein je fehlende 10 Punkte. */
    reparierKosten(platz) { const b = s.bauten[platz]; if (!b || b.leben >= b.max) return null; const n = Math.ceil((b.max - b.leben) / 10); return { holz: 3 * n, stein: 2 * n }; },
    repariere(platz) { const k = api.reparierKosten(platz); if (!k) return { ok: false, grund: 'heil' }; if (!kannBezahlen(s.res, k)) return { ok: false, grund: 'rohstoffe', kosten: k }; zahle(k); s.bauten[platz].leben = s.bauten[platz].max; schreib(); return { ok: true }; },
    setzeLeben(platz, n) { const b = s.bauten[platz]; if (b) { b.leben = Math.max(1, Math.min(b.max, Math.round(n))); } },
    speichern: schreib,
    /** Nächste Epoche: Voraussetzungen und Kosten. */
    naechsteEpoche() { const i = ep(); return EPOCHEN[i + 1] || null; },
    epocheFehlt() { const e = api.naechsteEpoche(); if (!e) return ['letzte Epoche erreicht']; const f = e.braucht.filter((t) => !hat(t)).map((t) => GEBAEUDE[t].name); if (!kannBezahlen(s.res, e.kosten)) f.push('Rohstoffe'); return f; },
    aufsteigen() {
      const e = api.naechsteEpoche(); if (!e) return { ok: false, grund: 'max' };
      if (e.braucht.some((t) => !hat(t))) return { ok: false, grund: 'gebaeude' };
      if (!kannBezahlen(s.res, e.kosten)) return { ok: false, grund: 'rohstoffe' };
      zahle(e.kosten); s.epoche = e.id; schreib(); return { ok: true, epoche: e };
    },
    einheitVerfuegbar(typ) { const u = EINHEITEN[typ]; if (!u) return false; return ep() >= epocheIndex(u.ab) && (!u.braucht || hat(u.braucht)); },
    rekrutiere(typ) {
      const u = EINHEITEN[typ]; if (!u) return { ok: false, grund: 'typ' };
      if (!api.einheitVerfuegbar(typ)) return { ok: false, grund: 'gesperrt' };
      if (s.einheiten.length >= api.platz()) return { ok: false, grund: 'platz' };
      if (!kannBezahlen(s.res, u.kosten)) return { ok: false, grund: 'rohstoffe', kosten: u.kosten };
      zahle(u.kosten); const e = { id: 'h' + s.nr++, typ }; s.einheiten.push(e); schreib(); return { ok: true, einheit: { ...e } };
    },
    welleGehalten() { s.welle.nr++; s.welle.gehalten++; s.stat.wellen++; schreib(); return s.welle.nr; },
    welleVorbei() { s.welle.nr++; schreib(); return s.welle.nr; },
    // ---------- Entdeckte Regionen und Reisesteine ----------
    regionBekannt: (id) => !!s.regionen[id],
    regionEntdeckt(id) { if (s.regionen[id]) return false; s.regionen[id] = true; schreib(); return true; },
    reisesteinAktiv: (id) => !!s.reisesteine[id],
    reisesteinAn(id) { if (s.reisesteine[id]) return false; s.reisesteine[id] = true; schreib(); return true; },
    // ---------- Aufbau-Kette ----------
    schritt() { const a = s.aufbau; if (a.fertig) return null; return AUFBAU.schritte[a.schritt] || null; },
    get aufbau() { return { ...s.aufbau }; },
    /**
     * Ereignis für die Aufbau-Kette. ev: { typ, region?, res?, n?, gebaeude?, einheit?, epoche? }
     * Rückgabe { fortschritt, schrittFertig, neuerSchritt, ketteFertig }
     */
    verarbeite(ev) {
      const r = { fortschritt: false, schrittFertig: null, neuerSchritt: null, ketteFertig: false };
      const sch = api.schritt(); if (!sch || sch.typ !== ev.typ) return r;
      for (const f of ['region', 'res', 'gebaeude', 'einheit', 'epoche']) if (sch[f] && sch[f] !== ev[f]) return r;
      const a = s.aufbau; r.fortschritt = true; a.zaehler += Math.max(1, ev.n || 1);
      if (a.zaehler >= (sch.anzahl || 1)) {
        r.schrittFertig = sch; a.schritt++; a.zaehler = 0;
        if (a.schritt >= AUFBAU.schritte.length) { a.fertig = true; r.ketteFertig = true; } else r.neuerSchritt = AUFBAU.schritte[a.schritt];
      }
      schreib(); return r;
    },
    /** Bereits erfüllte Schritte gleich abhaken (z. B. Region schon bekannt, Gebäude schon da). */
    pruefeErfuellt() {
      const sch = api.schritt(); if (!sch) return null;
      if (sch.typ === 'erkunden' && s.regionen[sch.region]) return api.verarbeite({ typ: 'erkunden', region: sch.region });
      if (sch.typ === 'bauen' && hat(sch.gebaeude)) return api.verarbeite({ typ: 'bauen', gebaeude: sch.gebaeude });
      if (sch.typ === 'epoche' && ep() >= epocheIndex(sch.epoche)) return api.verarbeite({ typ: 'epoche', epoche: sch.epoche });
      if (sch.typ === 'rekrutieren' && s.einheiten.filter((e) => e.typ === sch.einheit).length >= (sch.anzahl || 1) && s.aufbau.zaehler === 0) return api.verarbeite({ typ: 'rekrutieren', einheit: sch.einheit, n: sch.anzahl || 1 });
      return null;
    },
    setzeSchritt(i) { s.aufbau = { schritt: Math.max(0, Math.min(AUFBAU.schritte.length - 1, i)), zaehler: 0, fertig: false }; schreib(); return api.schritt(); },
    /** Nur für Tests: alles zurücksetzen. */
    zuruecksetzen() { s = neuerStand(); schreib(); },
    /** Nur für Tests: Epoche setzen. */
    setzeEpoche(id) { if (epocheIndex(id) >= 0) { s.epoche = id; schreib(); } },
  };
  return api;
}
