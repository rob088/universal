// V8 · Abenteuer-Leitung: verbindet Spielkern, Aufträge, EP/Stufen, Herzen und Oberfläche.
// Liest die Spiel-Ereignisse aus spiel.log (Ereignisnamen aus V7 bleiben unverändert) und reagiert darauf.
import css from './stil8.css';
import { AUFTRAEGE, SCHLUESSEL_V8, createFortschritt, zielText } from './fortschritt.js';
import { GEGNER, BOSSE, artVon, maxHerzen, stufenAnteil, neuAufStufe, schwaecheGegen } from './regeln8.js';
import { createTon } from './ton.js';
import { FIG, elementeVon, wirkung } from '../v7/regeln.js';
import { T } from '../v7/welt.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const HERZ = '<svg class="v8-herz" viewBox="0 0 16 15"><path d="M8 14 C1 9 0 6 0 4 A4 4 0 0 1 8 2.5 A4 4 0 0 1 16 4 C16 6 15 9 8 14 Z" fill="#ff5a6a" stroke="#1b1410" stroke-width="1.6"/></svg>';
const WELT_NAME = { moderne: 'Moderne', antike: 'Antike' };
const zeitText = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`;

export function createAbenteuer({ root, hud, wer, acts, spiel, ein, speicher, melde, reise, test = false, schluessel = SCHLUESSEL_V8 }) {
  const K = schluessel; // V9: Schlüssel-Namensraum universal-v9-*
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const fort = createFortschritt(speicher, undefined, K.stand);
  const ton = createTon(speicher, K.ton);
  let logIdx = 0, welt = null, zielT = 0, zuletzt = '', offen = null;

  // ---------- Oberfläche ----------
  const status = h('div', 'v8-status', '<span class="v8-herzen"></span><span class="v8-stufe-chip"></span>');
  const ep = h('div', 'v8-ep', '<i></i>');
  wer.querySelector('div').append(status, ep);
  const kAuf = h('button', '', 'Aufträge'); kAuf.type = 'button'; kAuf.setAttribute('aria-label', 'Auftragsbuch öffnen (Q)'); acts.prepend(kAuf);
  const ziel = h('button', 'v8-ziel', '<b>!</b><span><span class="v8-ziel-text"></span><small></small></span>'); ziel.type = 'button'; ziel.hidden = true; hud.appendChild(ziel);
  const boss = h('div', 'v8-boss', '<span></span><div><i></i></div>'); boss.hidden = true; hud.appendChild(boss);
  const aua = h('div', 'v8-aua'); hud.appendChild(aua);
  const meldung = h('div', 'v8-meldung', '<h2 class="v7-held"></h2><p></p>'); meldung.hidden = true; root.appendChild(meldung);
  const erschoepft = h('div', 'v8-erschoepft', '<div><h2 class="v7-held">Puh, erschöpft!</h2><p></p></div>'); erschoepft.hidden = true; root.appendChild(erschoepft);
  const tafel = h('div', 'v8-tafel'); tafel.hidden = true; root.appendChild(tafel);

  function pause(an) { spiel.pausiert = an; if (an) { ein.loslassen(); ein.an = false; } else ein.an = true; }
  function tafelAuf(art, html) {
    offen = art; tafel.innerHTML = `<div class="v8-kasten" role="dialog" aria-label="${art}">${html}</div>`; tafel.hidden = false; pause(true);
    const x = tafel.querySelector('.v8-x'); if (x) x.addEventListener('click', (e) => { e.stopPropagation(); tafelZu(); });
  }
  function tafelZu() { if (tafel.hidden) return; tafel.hidden = true; const war = offen; offen = null; pause(false); if (war === 'Einführung') { try { speicher && speicher.setItem(K.tutorial, '1'); } catch (_) { /* */ } } }
  tafel.addEventListener('click', (e) => { if (e.target === tafel && offen !== 'Einführung') tafelZu(); });
  tafel.addEventListener('pointerdown', (e) => e.stopPropagation());

  function zeigeStatus() {
    const s = spiel.spieler; const herzen = status.querySelector('.v8-herzen');
    if (herzen.children.length !== s.maxLeben) herzen.innerHTML = HERZ.repeat(s.maxLeben);
    [...herzen.children].forEach((e, i) => { const leer = i >= s.leben; if (leer && !e.classList.contains('leer')) { e.classList.add('leer', 'weg'); setTimeout(() => e.classList.remove('weg'), 400); } else if (!leer) e.classList.remove('leer'); });
    const a = stufenAnteil(fort.ep); status.querySelector('.v8-stufe-chip').textContent = `Stufe ${a.stufe}`;
    ep.querySelector('i').style.setProperty('--a', (a.anteil * 100).toFixed(1) + '%'); ep.title = a.noetig ? `${a.hier}/${a.noetig} EP` : 'höchste Stufe';
    root.classList.toggle('v8-knapp', s.leben > 0 && s.leben <= 1 && s.maxLeben > 2);
  }
  function zeigeZiel(neu = false) {
    const sch = welt && fort.schritt(welt);
    const k = welt && fort.kette(welt);
    let text = '', unter = '';
    if (sch) { text = zielText(sch, fort.zaehler(welt)); unter = `${AUFTRAEGE[welt].titel} · Schritt ${k.schritt + 1}/${AUFTRAEGE[welt].schritte.length}`; }
    else if (k && k.fertig) { text = 'Welt gerettet! Erkunde weiter'; unter = 'Andere Welt: Kapitän am Hafen'; }
    ziel.hidden = !text; ziel.querySelector('.v8-ziel-text').textContent = text; ziel.querySelector('small').textContent = unter;
    if (neu || text !== zuletzt) { ziel.classList.remove('neu'); void ziel.offsetWidth; ziel.classList.add('neu'); }
    zuletzt = text;
  }
  function stufenMeldung(n, von = n - 1) {
    meldung.querySelector('h2').textContent = `Stufe ${n}!`; const neu = []; for (let i = von + 1; i <= n; i++) for (const x of neuAufStufe(i)) if (!neu.includes(x)) neu.push(x);
    meldung.querySelector('p').textContent = neu.length ? 'Neu: ' + neu.join(', ') : 'Du wirst stärker!'; meldung.hidden = false;
    meldung.classList.remove('an'); void meldung.offsetWidth; meldung.classList.add('an'); clearTimeout(meldung._t); meldung._t = setTimeout(() => { meldung.hidden = true; }, 2600);
  }
  const sivaSagt = (text) => { if (spiel.figurEnt('siva')) spiel.sage('siva', { text }, 5.5); else melde(text); };

  // ---------- Ereignisse ----------
  function stufeAnwenden(r) {
    if (r && r.stufe && r.stufe.nachher > r.stufe.vorher) { spiel.setzeStufe(r.stufe.nachher, maxHerzen(r.stufe.nachher)); spiel.vollHeilen(); stufenMeldung(r.stufe.nachher, r.stufe.vorher); ton.spiele('stufe'); spiel.log.push({ typ: 'v8:stufe', stufe: r.stufe.nachher }); }
  }
  function verarbeite(ev) {
    if (!welt) return; const r = fort.verarbeite(welt, ev);
    if (r.schrittFertig) { ton.spiele('auftrag'); melde(`Geschafft: ${r.schrittFertig.text}`); spiel.log.push({ typ: 'v8:schritt', welt, id: r.schrittFertig.id }); }
    if (r.neuerSchritt) schrittBeginnt(r.neuerSchritt);
    if (r.ketteFertig) { spiel.log.push({ typ: 'v8:kette', welt }); ton.spiele('sieg'); const w = welt; setTimeout(() => { meldung.hidden = true; bilanz(w); }, r.stufe && r.stufe.nachher > r.stufe.vorher ? 2900 : 1400); }
    stufeAnwenden(r); zeigeStatus(); if (r.fortschritt) zeigeZiel(); zielT = 0;
  }
  function schrittBeginnt(sch) {
    setTimeout(() => sivaSagt(sch.siva), 700); zeigeZiel(true);
    if (sch.typ === 'boss') { spiel.bossSetzen(sch.boss); setTimeout(() => ton.spiele('boss'), 600); }
    if (sch.typ === 'ort' && spiel.ent.istEntdeckt(sch.ort)) setTimeout(() => verarbeite({ typ: 'ort', id: sch.ort }), 900);
  }
  spiel.onGegnerTreffer = (m, sd) => ton.spiele(sd.art === 'stark' ? 'stark' : sd.art === 'zaeh' ? 'zaeh' : 'treffer');
  spiel.onBesiegt = () => ton.spiele('puff');
  spiel.onStampf = () => ton.spiele('stampf');
  spiel.onSpielerTreffer = () => { ton.spiele('aua'); aua.classList.remove('an'); void aua.offsetWidth; aua.classList.add('an'); zeigeStatus(); };
  spiel.onNiederlage = (cp) => { erschoepft.querySelector('p').textContent = `Zurück zum Rastplatz: ${(cp && cp.name) || 'Start'}`; erschoepft.hidden = false; setTimeout(() => { erschoepft.hidden = true; zeigeStatus(); }, 1500); };

  function tick(dt) {
    const log = spiel.log;
    while (logIdx < log.length) {
      const e = log[logIdx++]; const t = e.typ;
      if (t === 'element:gebaendigt') verarbeite({ typ: 'wirken' });
      else if (t.startsWith('welt:')) verarbeite({ typ: 'raetsel' });
      else if (t === 'monster:besiegt') verarbeite(e.boss ? { typ: 'boss', boss: e.gegner } : { typ: 'besiegen', staerke: e.staerke });
      else if (t === 'entdeckt:fund') { ton.spiele('fund'); verarbeite({ typ: 'fund', id: e.id }); }
      else if (t === 'entdeckt:ort') verarbeite({ typ: 'ort', id: e.id });
      else if (t === 'spieler:erschoepft') verarbeite({ typ: 'niederlage' });
    }
    zielT -= dt; if (zielT <= 0) { zielT = 0.25; spiel.zielPunkt = zielPunkt(); }
    const b = spiel.monster.find((m) => m.boss && !m.tot);
    boss.hidden = !b || Math.hypot(b.x - spiel.spieler.x, b.y - spiel.spieler.y) > 14 * T;
    if (b) { boss.querySelector('span').textContent = `${artVon(b.typ).name} · schwach gegen ${FIG.elemente[schwaecheGegen(b.element)].name}`; boss.querySelector('i').style.setProperty('--a', Math.max(0, (b.leben / b.maxLeben) * 100).toFixed(1) + '%'); }
    if ((tick.n = (tick.n || 0) + 1) % 10 === 0) zeigeStatus();
  }
  function zielPunkt() {
    const sch = welt && fort.schritt(welt); if (!sch || !spiel.welt) return null;
    const s = spiel.spieler; let best = null, bd = 1e12; const nimm = (x, y) => { const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = { x, y }; } };
    if (sch.typ === 'raetsel') { const els = elementeVon(spiel.figur); for (const o of spiel.welt.obj) if (o.zustand !== 'weg' && o.zustand !== 'brennt' && !(o.art === 'feuer' && o.zustand === 'aus') && !(o.art === 'schale' && o.zustand === 'an') && els.some((e) => wirkung(e, o.art))) nimm(o.x, o.y); }
    if (sch.typ === 'besiegen') for (const m of spiel.monster) if (!m.tot && !m.boss) nimm(m.x, m.y);
    if (sch.typ === 'fund') for (const f of spiel.welt.funde || []) if (!spiel.ent.istGefunden(f.id)) nimm(f.x, f.y);
    if (sch.typ === 'ort') { const o = (spiel.welt.orte || []).find((x) => x.id === sch.ort); if (o) nimm(o.x, o.y); }
    if (sch.typ === 'boss') { const m = spiel.monster.find((x) => x.typ === sch.boss && !x.tot); if (m) nimm(m.x, m.y); }
    return best;
  }

  // ---------- Tafeln: Auftragsbuch, Einführung, Bilanz ----------
  function auftragsbuch() {
    const st8 = fort.statistik;
    let html = '<h2 class="v7-held">Aufträge</h2><button type="button" class="v7-knopf v8-x" aria-label="Schließen">✕</button>';
    for (const w of ['moderne', 'antike']) {
      const k = fort.kette(w); const a = AUFTRAEGE[w];
      html += `<h3>${WELT_NAME[w]}: ${a.titel}${k && k.fertig ? ' ✓' : ''}</h3><ul>`;
      a.schritte.forEach((sch, i) => { const zust = !k ? 'offen' : k.fertig || i < k.schritt ? 'fertig' : i === k.schritt ? 'jetzt' : 'offen';
        const z = zust === 'jetzt' && sch.anzahl > 1 ? ` (${k.zaehler}/${sch.anzahl})` : ''; html += `<li class="${zust}"><i>${zust === 'fertig' ? '✓' : zust === 'jetzt' ? '▶' : '·'}</i>${sch.text}${z}</li>`; });
      if (!k) html += `<li class="offen"><i>·</i>Beginnt, sobald du die ${WELT_NAME[w]} betrittst</li>`;
      html += '</ul>';
    }
    html += '<h3>Schwächen der Gegner</h3><div class="v8-schwaechen">' + Object.values(GEGNER).map((g) => `<span>${g.name} (${FIG.elemente[g.element].name}): schwach gegen <b>${FIG.elemente[schwaecheGegen(g.element)].name}</b></span>`).join('') + '</div>';
    html += `<h3>Bisher</h3><div class="v8-werte"><div><b>${fort.stufe}</b><small>Stufe (${fort.ep} EP)</small></div><div><b>${st8.besiegt}</b><small>Gegner vertrieben</small></div><div><b>${st8.funde}</b><small>Funde</small></div><div><b>${st8.bosse}</b><small>Kolosse besiegt</small></div></div>`;
    html += `<div class="v8-reihe"><button type="button" class="v7-knopf" data-a="ton">Ton: ${ton.an ? 'an' : 'aus'}</button><button type="button" class="v7-knopf" data-a="hilfe">So spielst du</button></div>`;
    tafelAuf('Aufträge', html);
    tafel.querySelector('[data-a="ton"]').addEventListener('click', (e) => { e.currentTarget.textContent = `Ton: ${ton.umschalten() ? 'an' : 'aus'}`; });
    tafel.querySelector('[data-a="hilfe"]').addEventListener('click', () => einfuehrung());
  }
  function einfuehrung() {
    const touch = document.body.classList.contains('v7-touch');
    tafelAuf('Einführung', `<h2 class="v7-held">So spielst du</h2><ul>
      <li><i>1</i>${touch ? 'Links auf den Bildschirm drücken und ziehen: laufen.' : 'WASD oder Pfeiltasten: laufen.'}</li>
      <li><i>2</i>${touch ? 'Element-Knöpfe rechts: Elemente wirken.' : 'Tasten 1 bis 4: Elemente wirken (Erde, Wasser, Feuer, Luft).'}</li>
      <li><i>3</i>Siva gibt dir Aufträge. Der gelbe Pfeil zeigt dir den Weg.</li>
      <li><i>4</i>Wildlinge holen aus, bevor sie treffen (rotes !). Weich aus oder unterbrich sie mit einem Treffer.</li>
      <li><i>5</i>Jeder Wildling trägt sein Element als Zeichen. Wasser schlägt Feuer, Feuer schlägt Luft, Luft schlägt Erde, Erde schlägt Wasser.</li>
      <li><i>6</i>Funde und Erholung heilen Herzen. Erfahrung bringt Stufen und stärkere Elemente.</li>
      <li><i>7</i>${touch ? 'Knopf „Ausweichen“' : 'Leertaste'}: kurz wegrollen, dabei trifft dich nichts. Zwei verschiedene Elemente kurz nacheinander auf einen Wildling ergeben eine Kombo.</li>
      <li><i>8</i>Siedlung: Sammle Holz, Stein, Nahrung und Kristall, baue Gebäude, hol Helfer und steig in neue Epochen auf. Das blaue Ziel zeigt den Aufbau.</li>
      ${touch ? '' : '<li><i>9</i>Q: Aufträge · M: Karte · E: reden · F: sammeln · B: Siedlung · C: Helfer-Befehle</li>'}</ul>
      <div class="v8-reihe"><button type="button" class="v7-knopf v7-los" data-a="v8-los">Los geht's!</button></div>`);
    tafel.querySelector('[data-a="v8-los"]').addEventListener('click', () => tafelZu());
  }
  function bilanz(w) {
    const z = fort.zusammenfassung(w); if (!z) return;
    const andere = w === 'moderne' ? 'antike' : 'moderne';
    tafelAuf('Bilanz', `<h2 class="v7-held">Welt gerettet!</h2><p>${WELT_NAME[w]}: ${z.titel}</p>
      <div class="v8-werte"><div><b>${zeitText(z.dauerSek)}</b><small>Spielzeit</small></div><div><b>${z.besiegt}</b><small>Gegner vertrieben</small></div><div><b>${z.funde}</b><small>Funde</small></div>
      <div><b>${z.niederlagen}</b><small>mal erschöpft</small></div><div><b>+${z.epGewonnen}</b><small>EP gesammelt</small></div><div><b>${z.stufe}</b><small>Stufe</small></div></div>
      <div class="v8-reihe"><button type="button" class="v7-knopf v7-los" data-a="weiter">Weiter erkunden</button><button type="button" class="v7-knopf" data-a="reise">Zur ${WELT_NAME[andere]}</button><button type="button" class="v7-knopf" data-a="neu">Nochmal spielen</button></div>`);
    tafel.querySelector('[data-a="weiter"]').addEventListener('click', () => tafelZu());
    tafel.querySelector('[data-a="reise"]').addEventListener('click', () => { tafelZu(); reise(andere); });
    tafel.querySelector('[data-a="neu"]').addEventListener('click', () => { tafelZu(); fort.ketteNeu(w); betreten(w, true); });
    spiel.log.push({ typ: 'v8:bilanz', welt: w });
  }
  kAuf.addEventListener('click', (e) => { e.stopPropagation(); auftragsbuch(); });
  ziel.addEventListener('click', (e) => { e.stopPropagation(); auftragsbuch(); });
  ziel.addEventListener('pointerdown', (e) => e.stopPropagation());
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.code === 'KeyQ' && !e.repeat && !hud.hidden) { if (offen === 'Aufträge') tafelZu(); else if (!offen && !spiel.pausiert) auftragsbuch(); }
    if (e.code === 'Escape' && offen && offen !== 'Einführung') tafelZu();
  });

  /** Welt betreten (Start, Reise oder Figurwechsel). */
  function betreten(w, neu = false) {
    welt = w; logIdx = spiel.log.length; tafel.hidden = true; offen = null;
    const n = fort.stufe; spiel.setzeStufe(n, maxHerzen(n)); spiel.vollHeilen();
    const k0 = fort.kette(w); const sch = fort.starte(w);
    if (sch) { if (!k0 || neu) setTimeout(() => sivaSagt(sch.siva), 900); if (sch.typ === 'boss') spiel.bossSetzen(sch.boss); if (sch.typ === 'ort' && spiel.ent.istEntdeckt(sch.ort)) setTimeout(() => verarbeite({ typ: 'ort', id: sch.ort }), 900); }
    zeigeStatus(); zeigeZiel(true); zielT = 0;
    let gesehen = false; try { gesehen = !!(speicher && speicher.getItem(K.tutorial)); } catch (_) { /* */ }
    if (!gesehen && !test) setTimeout(() => { if (!offen) einfuehrung(); }, 400);
  }

  /** V9: EP von außen (Siedlung, Wellen, Kombos) gutschreiben, mit Stufen-Meldung. */
  function epDazu(n) { const r = fort.gibEp(n); stufeAnwenden({ stufe: r }); zeigeStatus(); return r; }
  const api = { betreten, tick, fort, ton, get offen() { return offen; }, tafelZu, auftragsbuch, einfuehrung, bilanz, epDazu, sivaSagt };
  if (test) window.__v8 = { ...api,
    zustand: () => ({ welt, leben: spiel.spieler.leben, maxLeben: spiel.spieler.maxLeben, stufe: fort.stufe, ep: fort.ep, schritt: welt && fort.schritt(welt) ? fort.schritt(welt).id : null, zaehler: welt ? fort.zaehler(welt) : 0,
      kette: welt ? fort.kette(welt) : null, ziel: spiel.zielPunkt ? { x: spiel.zielPunkt.x / T, y: spiel.zielPunkt.y / T } : null, offen, checkpoint: spiel.checkpoint && spiel.checkpoint.name,
      gegner: spiel.monster.map((m) => ({ id: m.id, typ: m.typ, element: m.element, boss: m.boss, leben: m.leben, max: m.maxLeben, tot: !!m.tot, zustand: m.zustand, x: m.x / T, y: m.y / T })), statistik: fort.statistik, zahlen: spiel.zahlen.length }),
    setzeSchritt: (i) => { const s = fort.setzeSchritt(welt, i); schrittBeginnt(s); return s.id; },
    ep: (n) => { const r = fort.gibEp(n); stufeAnwenden({ stufe: r }); zeigeStatus(); return fort.stufe; },
    zuruecksetzen: () => { fort.zuruecksetzen(); try { speicher.removeItem(K.entdeckt); } catch (_) { /* */ } spiel.ent.zuruecksetzen(); betreten(welt); },
    schaden: (n) => spiel.schadeSpieler(n),
  };
  return api;
}
