// V9 · Aufbau-Oberfläche: Rohstoff-Leiste, Aufbau-Ziel (blau), Aktions-Knöpfe (Ausweichen, Sammeln, Siedlung, Befehle),
// Siedlungs-Tafel (Bauplätze, Epochen, Helfer), Befehlsleiste, Wellen-Anzeige, Epochen-Meldung, Schnellreise und V10-Vorschau.
// Verbindet Spielkern (spiel.js), Siedlung (siedlung.js), Zustand (reich.js), Nebel (nebel.js) und Abenteuer (V8).
import css from './stil9.css';
import { T } from '../v7/welt.js';
import { createReich, SCHLUESSEL_V9, AUFBAU } from './reich.js';
import { createNebel } from './nebel.js';
import { createSiedlung } from './siedlung.js';
import { createTeaser } from './teaser.js';
import { GEBAEUDE, EINHEITEN, EPOCHEN, ROHSTOFFE, ROH_NAME, KOMBOS, gebaeudeKosten, kannBezahlen, kostenText, maxGebaeudeStufe, epocheIndex, GEGNER9 } from './regeln9.js';
import { regionAn } from './grosswelt.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const knopf = (cls, html, label) => { const b = h('button', cls, html); b.type = 'button'; if (label) b.setAttribute('aria-label', label); return b; };
const ROH_FARBE = { holz: '#b97c4a', stein: '#a8a8b0', nahrung: '#d8324a', kristall: '#4ab8f0' };
const GEB_FARBE = { haus: '#e8432e', lager: '#c89a5a', werkstatt: '#7a7a84', turm: '#4a5a7a', tempel: '#ffcf3f' };
const NEU_EPOCHE = {
  antike: 'Neu: Werkstatt, Turm, Wächter, Bogenschützen · Gebäude bis Stufe 2',
  mittelalter: 'Neu: Tempel · Gebäude bis Stufe 3 · Helfer stärker',
  moderne: 'Neu: Moderner Look · Helfer noch stärker',
};

export function createStrategie({ root, hud, spiel, ein, speicher, melde, ab8, wechsel, test = false, lite = false, startBox = null }) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const reich = createReich(speicher); const nebel = createNebel(speicher, SCHLUESSEL_V9.nebel);
  const ton = ab8.ton;
  const siedlung = createSiedlung({ spiel, reich, nebel, ton, melde });
  let logIdx = 0, zielT = 0, hudT = 0, offen = null, befehlsModus = false, zielWahl = null, pausiertVonUns = false;
  spiel.zusatzZiele = () => siedlung.ziele();
  spiel.sortierZusatz = (l, sicht) => siedlung.sortier(l, sicht);
  spiel.bodenZusatz = (c, kx, ky, bw, bh) => siedlung.boden(c, kx, ky, bw, bh);

  // ---------- HUD ----------
  const res = h('div', 'v9-res'); res.innerHTML = ROHSTOFFE.map((r) => `<span class="v9-roh" data-r="${r}" title="${ROH_NAME[r]}"><i style="--f:${ROH_FARBE[r]}"></i><b>0</b><small>${ROH_NAME[r]}</small></span>`).join('') + '<span class="v9-epoche-chip"></span>';
  hud.appendChild(res);
  const ziel = knopf('v9-ziel', '<b>⚒</b><span><span class="v9-ziel-text"></span><small></small></span>', 'Siedlung öffnen'); ziel.hidden = true; hud.appendChild(ziel);
  const aktionen = h('div', 'v9-aktionen'); hud.appendChild(aktionen);
  const kRolle = knopf('v9-akt v9-rolle', '<span>Ausweichen</span><i class="v9-ring"></i>', 'Ausweichen (Leertaste)');
  const kSammeln = knopf('v9-akt v9-sammeln', '<span>Sammeln</span>', 'Sammeln (F)');
  const kSiedlung = knopf('v9-akt v9-siedlung', '<span>Siedlung</span>', 'Siedlung öffnen (B)');
  const kBefehle = knopf('v9-akt v9-befehle-k', '<span>Befehle</span>', 'Helfer-Befehle (C)');
  aktionen.append(kRolle, kSammeln, kSiedlung, kBefehle);
  const welleEl = h('div', 'v9-welle'); welleEl.hidden = true; hud.appendChild(welleEl);
  const befehle = h('div', 'v9-befehle'); befehle.hidden = true; hud.appendChild(befehle);
  befehle.innerHTML = `<div class="v9-wahl">${[['alle', 'Alle'], ['sammler', 'Sammler'], ['waechter', 'Wächter'], ['schuetze', 'Schützen']].map(([id, n]) => `<button type="button" data-w="${id}">${n} <b>0</b></button>`).join('')}</div>
    <div class="v9-cmd">${[['folgen', 'Folgen'], ['sammeln', 'Sammeln'], ['verteidigen', 'Verteidigen'], ['hierher', 'Hierher']].map(([id, n]) => `<button type="button" data-b="${id}">${n}</button>`).join('')}</div><div class="v9-hinweis" hidden>Tippe auf das Ziel</div>`;
  const banner = h('div', 'v9-banner', '<h2 class="v7-held"></h2><p></p>'); banner.hidden = true; root.appendChild(banner);
  const tafel = h('div', 'v8-tafel v9-tafel'); tafel.hidden = true; root.appendChild(tafel);
  const teaser = createTeaser(root, { lite, test, onZu: () => { if (pausiertVonUns) { pausiertVonUns = false; if (!offen) { spiel.pausiert = false; ein.an = true; } } } });

  function pause(an) { spiel.pausiert = an; if (an) { ein.loslassen(); ein.an = false; } else ein.an = true; }
  function zeigeRes() {
    const r = reich.res; for (const k of ROHSTOFFE) { const e = res.querySelector(`[data-r="${k}"] b`); if (e.textContent !== String(r[k])) e.textContent = r[k]; }
    res.querySelector('.v9-epoche-chip').textContent = `Epoche: ${reich.epocheName}`;
  }
  function zeigeZiel() {
    const sch = reich.schritt(); const a = reich.aufbau; let t = '', u = '';
    if (sch) { t = sch.anzahl > 1 ? `${sch.text} (${Math.min(a.zaehler, sch.anzahl)}/${sch.anzahl})` : sch.text; u = `${AUFBAU.titel} · ${a.schritt + 1}/${AUFBAU.schritte.length}`; }
    else if (a.fertig) { t = 'Siedlung aufgebaut! Weiter bis zur Moderne'; u = AUFBAU.titel; }
    ziel.hidden = !t; ziel.querySelector('.v9-ziel-text').textContent = t; ziel.querySelector('small').textContent = u;
  }
  function zeigeBefehle() {
    for (const b of befehle.querySelectorAll('[data-w]')) { b.querySelector('b').textContent = siedlung.anzahl(b.dataset.w); b.classList.toggle('an', siedlung.auswahl === b.dataset.w); }
  }
  // ---------- Aufbau-Kette und EP ----------
  const sivaSagt = (t) => ab8.sivaSagt(t);
  function aufbau(ev) {
    const r = reich.verarbeite(ev); if (!r.fortschritt) return r;
    if (r.schrittFertig) { ton.spiele('auftrag'); melde(`Geschafft: ${r.schrittFertig.text}`); spiel.log.push({ typ: 'v9:schritt', id: r.schrittFertig.id }); ab8.epDazu(15); }
    if (r.neuerSchritt) { setTimeout(() => sivaSagt(r.neuerSchritt.siva), 900); siedlung.aktualisieren(); const n = reich.pruefeErfuellt(); if (n && n.fortschritt) aufbauErgebnis(n); }
    if (r.ketteFertig) { spiel.log.push({ typ: 'v9:aufbau:fertig' }); ab8.epDazu(50); zeigeBanner('Siedlung aufgebaut!', 'Weiter bis zur Moderne – und halte die Wellen auf'); }
    zeigeZiel(); return r;
  }
  function aufbauErgebnis(r) { if (r.schrittFertig) { melde(`Geschafft: ${r.schrittFertig.text}`); spiel.log.push({ typ: 'v9:schritt', id: r.schrittFertig.id }); ab8.epDazu(15); } if (r.neuerSchritt) setTimeout(() => sivaSagt(r.neuerSchritt.siva), 900); zeigeZiel(); }
  function zeigeBanner(titel, text, farbe) {
    banner.querySelector('h2').textContent = titel; banner.querySelector('p').textContent = text; banner.style.setProperty('--f', farbe || '#ffe14a'); banner.hidden = false;
    banner.classList.remove('an'); void banner.offsetWidth; banner.classList.add('an'); clearTimeout(banner._t); banner._t = setTimeout(() => { banner.hidden = true; }, 3200);
  }
  let ersteKombo = true;
  function verarbeiteLog() {
    const log = spiel.log;
    while (logIdx < log.length) {
      const e = log[logIdx++]; const t = e.typ;
      if (t === 'v9:gesammelt') aufbau({ typ: 'sammeln', res: e.res, n: e.n });
      else if (t === 'v9:region') { aufbau({ typ: 'erkunden', region: e.region }); ab8.epDazu(5); }
      else if (t === 'v9:begleitet') { aufbau({ typ: 'begleiten' }); ab8.epDazu(30); }
      else if (t === 'v9:welle:gehalten') { aufbau({ typ: 'verteidigen' }); ab8.epDazu(40); }
      else if (t === 'v9:kombo') { ton.spiele('kombo'); ab8.epDazu(3); if (ersteKombo) { ersteKombo = false; melde(`Kombo: ${KOMBOS[e.kombo].name}! Zwei Elemente kurz nacheinander`); } }
      else if (t === 'v9:ausweichen') ton.spiele('rolle');
      else if (t === 'monster:besiegt' && e.boss) teaserEinmal();
      else if (t === 'v9:reisestein') ton.spiele('fund');
    }
  }
  // ---------- Aktionen ----------
  function sammeln() { const r = siedlung.sammeln(); if (!r) { if (!spiel.pausiert) kSammeln.classList.add('nein'), setTimeout(() => kSammeln.classList.remove('nein'), 300); } return r; }
  function ausweichen() { return spiel.ausweichen(ein.richtung()); }
  kRolle.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ausweichen(); });
  kSammeln.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sammeln(); });
  kSiedlung.addEventListener('click', (e) => { e.stopPropagation(); siedlungAuf(); });
  kBefehle.addEventListener('click', (e) => { e.stopPropagation(); befehlsModusAn(!befehlsModus); });
  for (const b of [kRolle, kSammeln, kSiedlung, kBefehle, ziel]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
  ziel.addEventListener('click', (e) => { e.stopPropagation(); siedlungAuf(); });
  befehle.addEventListener('pointerdown', (e) => e.stopPropagation());
  function befehlsModusAn(an) { befehlsModus = an; befehle.hidden = !an; kBefehle.classList.toggle('an', an); zielWahl = null; befehle.querySelector('.v9-hinweis').hidden = true; if (an) { if (!siedlung.anzahl('alle')) melde('Noch keine Helfer. Hol Sammler in der Siedlung (B).'); siedlung.waehle(siedlung.auswahl); zeigeBefehle(); } else for (const x of siedlung.helfer) x.gewaehlt = false; }
  befehle.addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]'); const b = e.target.closest('[data-b]'); e.stopPropagation();
    if (w) { siedlung.waehle(w.dataset.w); zeigeBefehle(); }
    if (b) { if (b.dataset.b === 'hierher') { zielWahl = 'hierher'; befehle.querySelector('.v9-hinweis').hidden = false; } else { const n = siedlung.befehl(b.dataset.b); melde(n ? `${n} Helfer: ${b.textContent}` : 'Keine Helfer ausgewählt'); } }
  });
  // Ziel antippen (Hierher): erster Tipp auf die Spielfläche
  root.addEventListener('pointerdown', (e) => {
    if (!zielWahl || hud.hidden || spiel.pausiert) return; if (e.target.closest && e.target.closest('button, .v9-befehle, .v8-tafel')) return;
    e.stopPropagation(); e.preventDefault(); const p = spiel.ausBild(e.clientX, e.clientY); const n = siedlung.befehl('hierher', p); zielWahl = null; befehle.querySelector('.v9-hinweis').hidden = true;
    spiel.eff.ring(p.x, p.y, '#ffe14a', 1.4); melde(n ? `${n} Helfer ${n === 1 ? 'läuft' : 'laufen'} zum Ziel` : 'Keine Helfer ausgewählt');
  }, true);
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (hud.hidden || teaser.offen) return;
    if (offen) { if (e.code === 'Escape' || e.code === 'KeyB') { e.preventDefault(); tafelZu(); } return; }
    if (spiel.pausiert || !ein.an) return;
    if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) { e.preventDefault(); ausweichen(); }
    if (e.code === 'KeyF' && !e.repeat) sammeln();
    if (e.code === 'KeyB' && !e.repeat) siedlungAuf();
    if (e.code === 'KeyC' && !e.repeat) befehlsModusAn(!befehlsModus);
  });
  // ---------- Siedlungs-Tafel ----------
  let gewaehlterPlatz = null;
  function tafelAuf(html) { offen = 'Siedlung'; tafel.innerHTML = `<div class="v8-kasten v9-kasten" role="dialog" aria-label="Siedlung">${html}</div>`; tafel.hidden = false; pause(true); tafel.querySelector('.v8-x').addEventListener('click', (e) => { e.stopPropagation(); tafelZu(); }); }
  function tafelZu() { if (tafel.hidden) return; tafel.hidden = true; offen = null; siedlung.markierePlatz = null; if (!teaser.offen) pause(false); }
  tafel.addEventListener('click', (e) => { if (e.target === tafel) tafelZu(); });
  tafel.addEventListener('pointerdown', (e) => e.stopPropagation());
  const grundText = { rohstoffe: 'Nicht genug Rohstoffe', epoche: 'Erst in einer späteren Epoche', belegt: 'Platz belegt', max: 'Höchste Stufe', gesperrt: 'Noch gesperrt', platz: 'Kein Platz mehr – baue oder verbessere ein Haus', gebaeude: 'Es fehlen Gebäude' };
  function siedlungAuf(platz = gewaehlterPlatz) {
    if (!spiel.welt) return; gewaehlterPlatz = platz; const r = reich.res; const bauten = reich.bauten; const ne = reich.naechsteEpoche();
    let html = `<h2 class="v7-held">Siedlung</h2><button type="button" class="v7-knopf v8-x" aria-label="Schließen">✕</button>`;
    html += `<div class="v9-tres">${ROHSTOFFE.map((k) => `<span><i style="--f:${ROH_FARBE[k]}"></i>${ROH_NAME[k]} <b>${r[k]}</b></span>`).join('')}</div>`;
    html += `<h3>Epoche: ${reich.epocheName}</h3>`;
    if (ne) { const fehlt = reich.epocheFehlt(); html += `<p class="v9-klein">Nächste: <b>${ne.name}</b> · braucht ${ne.braucht.map((t) => GEBAEUDE[t].name).join(', ') || '–'} · kostet ${kostenText(ne.kosten)}</p>
      <div class="v8-reihe"><button type="button" class="v7-knopf v7-los" data-a="epoche" ${fehlt.length ? 'disabled' : ''}>Aufsteigen: ${ne.name}</button>${fehlt.length ? `<span class="v9-fehlt">Fehlt: ${fehlt.join(', ')}</span>` : ''}</div>`; }
    else html += '<p class="v9-klein">Alle Epochen erreicht!</p>';
    // Bauplätze als Raster (Herz in der Mitte)
    html += '<h3>Bauplätze</h3><div class="v9-plaetze">';
    const P = spiel.welt.bauplaetze; const reihe = (i) => Math.floor(i / 4), spalte = (i) => i % 4;
    P.forEach((p, i) => { const b = bauten[p.id]; const gr = reihe(i) + (reihe(i) >= 2 ? 2 : 1), gc = spalte(i) + (spalte(i) >= 2 ? 2 : 1);
      html += `<button type="button" class="v9-platz ${b ? 'voll' : ''} ${platz === p.id ? 'an' : ''}" data-p="${p.id}" style="grid-row:${gr};grid-column:${gc};--f:${b ? GEB_FARBE[b.typ] : '#fff'}">${b ? `${GEBAEUDE[b.typ].name}<small>Stufe ${b.stufe}${b.leben < b.max ? ' · beschädigt' : ''}</small>` : '<small>frei</small>'}</button>`; });
    html += '<div class="v9-herz" style="grid-row:3;grid-column:3">Herz</div></div>';
    if (platz) {
      const b = bauten[platz];
      if (!b) { html += '<h3>Bauen</h3><div class="v9-liste">'; for (const [typ, g] of Object.entries(GEBAEUDE)) { const k = gebaeudeKosten(typ, 1); const ok = reich.verfuegbar(typ) && kannBezahlen(r, k);
          html += `<div class="v9-zeile"><b>${g.name}</b><small>${g.text}</small><span>${reich.verfuegbar(typ) ? kostenText(k) : `ab ${EPOCHEN[epocheIndex(g.ab)].name}`}</span><button type="button" class="v7-knopf" data-bau="${typ}" ${ok ? '' : 'disabled'}>Bauen</button></div>`; } html += '</div>'; }
      else { const g = GEBAEUDE[b.typ]; const k = b.stufe < 3 ? gebaeudeKosten(b.typ, b.stufe + 1) : null; const maxE = maxGebaeudeStufe(reich.epoche); const rk = reich.reparierKosten(platz);
        html += `<h3>${g.name} · Stufe ${b.stufe}</h3><p class="v9-klein">${g.text} · Zustand ${b.leben}/${b.max}</p><div class="v8-reihe">`;
        html += k ? `<button type="button" class="v7-knopf" data-a="ausbau" ${b.stufe < maxE && kannBezahlen(r, k) ? '' : 'disabled'}>Ausbauen (${kostenText(k)})${b.stufe >= maxE ? ' · nächste Epoche' : ''}</button>` : '<span class="v9-fehlt">Höchste Stufe</span>';
        if (rk) html += `<button type="button" class="v7-knopf" data-a="reparieren" ${kannBezahlen(r, rk) ? '' : 'disabled'}>Reparieren (${kostenText(rk)})</button>`; html += '</div>'; }
    } else html += '<p class="v9-klein">Tippe auf einen Bauplatz.</p>';
    // Helfer
    html += `<h3>Helfer ${reich.einheiten.length}/${reich.platz()}</h3><div class="v9-liste">`;
    for (const [typ, u] of Object.entries(EINHEITEN)) { const frei = reich.einheitVerfuegbar(typ); const ok = frei && kannBezahlen(r, u.kosten) && reich.einheiten.length < reich.platz(); const n = reich.einheiten.filter((e) => e.typ === typ).length;
      html += `<div class="v9-zeile"><b>${u.name} (${n})</b><small>${u.text}</small><span>${frei ? kostenText(u.kosten) : `braucht ${EPOCHEN[epocheIndex(u.ab)].name}${u.braucht ? ' + ' + GEBAEUDE[u.braucht].name : ''}`}</span><button type="button" class="v7-knopf" data-rek="${typ}" ${ok ? '' : 'disabled'}>Holen</button></div>`; }
    html += '</div>';
    html += `<p class="v9-klein">Wellen gehalten: ${reich.welle.gehalten} · Die Siedlung liegt im Siedlungsland östlich vom Dorf (in beiden Welten dieselbe).</p>`;
    html += '<div class="v8-reihe"><button type="button" class="v7-knopf v9-vorschau-k" data-a="vorschau">V10 Vorschau</button></div>';
    tafelAuf(html); siedlung.markierePlatz = platz;
    const k = tafel.querySelector('.v9-kasten');
    k.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => siedlungAuf(b.dataset.p)));
    k.querySelectorAll('[data-bau]').forEach((b) => b.addEventListener('click', () => bauen(platz, b.dataset.bau)));
    k.querySelectorAll('[data-rek]').forEach((b) => b.addEventListener('click', () => rekrutieren(b.dataset.rek)));
    const a = (n, f) => { const b = k.querySelector(`[data-a="${n}"]`); if (b) b.addEventListener('click', f); };
    a('epoche', () => aufsteigen()); a('ausbau', () => ausbauen(platz)); a('reparieren', () => { const r2 = reich.repariere(platz); if (r2.ok) { ton.spiele('bauen'); spiel.log.push({ typ: 'v9:repariert', platz }); } siedlungAuf(platz); }); a('vorschau', () => vorschau());
  }
  function bauen(platz, typ) {
    const r = reich.baue(platz, typ); if (!r.ok) { melde(grundText[r.grund] || 'Geht nicht'); return r; }
    siedlung.aktualisieren(); ton.spiele('bauen'); const p = spiel.welt.bauplaetze.find((x) => x.id === platz); spiel.eff.partikel('stein', (p.tx + 1.5) * T, (p.ty + 2.5) * T, 12); spiel.eff.wort('BAU!', (p.tx + 1.5) * T, (p.ty + 1) * T, '#ffe14a');
    spiel.log.push({ typ: 'v9:gebaut', platz, gebaeude: typ }); ab8.epDazu(10); aufbau({ typ: 'bauen', gebaeude: typ }); zeigeRes(); if (offen) siedlungAuf(platz); return r;
  }
  function ausbauen(platz) { const r = reich.ausbauen(platz); if (!r.ok) { melde(grundText[r.grund] || 'Geht nicht'); return r; } ton.spiele('bauen'); spiel.log.push({ typ: 'v9:ausgebaut', platz, stufe: r.stufe }); ab8.epDazu(8); zeigeRes(); if (offen) siedlungAuf(platz); return r; }
  function rekrutieren(typ) {
    const r = reich.rekrutiere(typ); if (!r.ok) { melde(grundText[r.grund] || 'Geht nicht'); return r; }
    siedlung.aktualisieren(); ton.spiele('rekrut'); melde(`${EINHEITEN[typ].name} ist da!`); spiel.log.push({ typ: 'v9:rekrutiert', einheit: typ }); aufbau({ typ: 'rekrutieren', einheit: typ }); zeigeRes(); zeigeBefehle(); if (offen) siedlungAuf(gewaehlterPlatz); return r;
  }
  function aufsteigen() {
    const r = reich.aufsteigen(); if (!r.ok) { melde(grundText[r.grund] || 'Geht nicht'); return r; }
    if (offen) tafelZu(); ton.spiele('epoche'); const e = r.epoche; spiel.log.push({ typ: 'v9:epoche', epoche: e.id });
    zeigeBanner(`Neue Epoche: ${e.name}!`, NEU_EPOCHE[e.id] || '', '#7bd2ff'); root.classList.remove('v9-blitz'); void root.offsetWidth; root.classList.add('v9-blitz');
    const hz = spiel.welt.herz; spiel.eff.partikel('stern', hz.x, hz.y - 60, 24); spiel.eff.ring(hz.x, hz.y, '#7bd2ff', 4); spiel.ruetteln(6, 0.3);
    siedlung.aktualisieren(); ab8.epDazu(60); aufbau({ typ: 'epoche', epoche: e.id }); zeigeRes(); setTimeout(() => teaserEinmal(), 3400); return r;
  }
  // ---------- V10-Vorschau ----------
  const gesehen = () => { try { return !!(speicher && speicher.getItem(SCHLUESSEL_V9.teaser)); } catch (_) { return false; } };
  function vorschau() { if (offen) tafelZu(); if (!hud.hidden && !spiel.pausiert) { pausiertVonUns = true; pause(true); } try { speicher && speicher.setItem(SCHLUESSEL_V9.teaser, '1'); } catch (_) { /* */ } spiel.log.push({ typ: 'v9:vorschau' }); teaser.auf(); }
  function teaserEinmal() { if (gesehen() || teaser.offen) return false; vorschau(); return true; }
  if (startBox) { const b = knopf('v7-knopf v9-vorschau-k v9-start-vorschau', 'V10 Vorschau', 'Vorschau auf Universal V10 ansehen'); b.addEventListener('click', (e) => { e.stopPropagation(); teaser.auf(); }); startBox.appendChild(b); }
  // ---------- Karte: Siedlung, Reisesteine, Regionen, Nebel; Schnellreise ----------
  function kartenOpts(voll) {
    return {
      nebel: { ch: nebel.ch, offen: (cx, cy) => nebel.offen(cx, cy) },
      extra: (c, P, s) => { const w = spiel.welt; const b = reich.bauten; for (const p of w.bauplaetze) { const x = b[p.id]; if (!x) continue; const [px, py] = P({ x: p.tx * T, y: p.ty * T }); c.fillStyle = GEB_FARBE[x.typ]; c.fillRect(px, py, Math.max(2, p.w * s), Math.max(2, p.h * s)); } },
      extraOben: (c, P, s) => { const w = spiel.welt; const d = Math.min(2, devicePixelRatio || 1);
        for (const st of w.reisesteine) { const [x, y] = P(st); const cx = Math.floor(st.x / T / nebel.ch), cy = Math.floor(st.y / T / nebel.ch); if (!nebel.offen(cx, cy) && !reich.reisesteinAktiv(st.id)) continue; const r = (voll ? 7 : 3.5) * d; c.fillStyle = reich.reisesteinAktiv(st.id) ? '#4ab8f0' : '#b8b8c4'; c.strokeStyle = '#1b1410'; c.lineWidth = 1.6 * d; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.7, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.7, y); c.closePath(); c.fill(); c.stroke(); }
        { const [x, y] = P(w.herz); const r = (voll ? 7 : 3.5) * d; c.fillStyle = '#ffcf3f'; c.strokeStyle = '#1b1410'; c.lineWidth = 1.6 * d; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); }
        for (const m of spiel.monster) if (m.welle && !m.tot) { const [x, y] = P(m); c.fillStyle = '#e8432e'; c.beginPath(); c.arc(x, y, (voll ? 4 : 2.2) * d, 0, 7); c.fill(); }
        if (siedlung.haendler && !siedlung.haendler.angekommen) { const [x, y] = P(siedlung.haendler); c.fillStyle = '#a05ad0'; c.strokeStyle = '#1b1410'; c.beginPath(); c.arc(x, y, (voll ? 5 : 2.6) * d, 0, 7); c.fill(); c.stroke(); }
        if (voll) { c.font = `700 ${Math.round(15 * d)}px "Philosopher", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const r of w.regionen) { const bek = reich.regionBekannt(r.id) || r.id === 'heimat'; const [x, y] = P({ x: ((r.x0 + r.x1) / 2) * T, y: (r.y0 + 6) * T }); c.lineWidth = 4 * d; c.strokeStyle = '#1b1410'; c.fillStyle = bek ? '#fff8e8' : '#c8c0d8'; const t = bek ? `${r.name} · Gefahr ${'●'.repeat(r.stufe)}` : '???'; c.strokeText(t, x, y); c.fillText(t, x, y); } }
      },
    };
  }
  function karteReise(gross, schliessen) {
    let box = gross.querySelector('.v9-reise'); if (!box) { box = h('div', 'v9-reise'); gross.querySelector('.v7-karte-rahmen').appendChild(box); }
    const w = spiel.welt; box.innerHTML = '<b>Schnellreise:</b>';
    for (const st of w.reisesteine) { const an = reich.reisesteinAktiv(st.id); const b = knopf('v7-knopf', st.name, `Schnellreise nach ${st.name}`); b.disabled = !an; b.dataset.reise = st.id; if (!an) b.title = 'Erst den Reisestein dort berühren';
      b.addEventListener('click', (e) => { e.stopPropagation(); schnellreise(st.id, schliessen); }); box.appendChild(b); }
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  function schnellreise(id, schliessen) {
    const st = spiel.welt.reisesteine.find((x) => x.id === id); if (!st || !reich.reisesteinAktiv(id)) return false;
    schliessen && schliessen(); wechsel.classList.add('zu');
    setTimeout(() => { spiel.springeZu(st.x, st.y + 1.6 * T, st.name); nebel.aufdecken(spiel.spieler.x, spiel.spieler.y, 12); wechsel.classList.remove('zu'); melde(`Schnellreise: ${st.name}`); }, 380);
    spiel.log.push({ typ: 'v9:schnellreise', id }); return true;
  }
  // ---------- Schleife ----------
  function tick(dt) {
    siedlung.update(dt); verarbeiteLog();
    zielT -= dt; if (zielT <= 0) { zielT = 0.25; spiel.zielPunkt2 = siedlung.zielPunkt(); }
    hudT -= dt; if (hudT <= 0) { hudT = 0.15; zeigeRes(); zeigeZiel(); if (befehlsModus) zeigeBefehle();
      const q = siedlung.quelleBei(spiel.spieler.x, spiel.spieler.y - 4); kSammeln.classList.toggle('bereit', !!q); kSammeln.querySelector('span').textContent = q ? `Sammeln: ${ROH_NAME[({ baum: 'holz', eiche: 'holz', olive: 'holz', zypresse: 'holz', steinhaufen: 'stein', beerenbusch: 'nahrung', kristall: 'kristall' })[q.art]]}` : 'Sammeln';
      const w = siedlung.welle; if (w.aktiv) { welleEl.hidden = false; welleEl.textContent = `Welle ${reich.welle.nr + 1}: noch ${w.rest} Wildlinge`; welleEl.classList.add('aktiv'); }
      else if (w.warnung) { welleEl.hidden = false; welleEl.classList.remove('aktiv'); welleEl.textContent = `Wildlinge kommen in ${Math.max(0, Math.ceil(w.t))} s – zur Siedlung!`; } else welleEl.hidden = true; }
    kRolle.querySelector('.v9-ring').style.setProperty('--a', spiel.ausweichAnteil().toFixed(3));
  }
  function betreten() {
    logIdx = spiel.log.length; siedlung.betreten(spiel.welt); const r = reich.pruefeErfuellt(); if (r && r.fortschritt) aufbauErgebnis(r);
    zeigeRes(); zeigeZiel(); befehlsModusAn(false);
    const sch = reich.schritt(); if (sch && reich.aufbau.schritt === 0 && reich.aufbau.zaehler === 0) setTimeout(() => { if (!offen) sivaSagt(sch.siva); }, 7000);
  }
  const api = { reich, nebel, siedlung, teaser, tick, betreten, kartenOpts, karteReise, schnellreise, get offen() { return offen; }, siedlungAuf, tafelZu, bauen, ausbauen, rekrutieren, aufsteigen, vorschau, sammeln, ausweichen, befehlsModusAn };
  if (test) window.__v9 = { ...api,
    zustand: () => ({ res: reich.res, epoche: reich.epoche, bauten: reich.bauten, einheiten: reich.einheiten, platz: reich.platz(), aufbau: reich.aufbau, schritt: reich.schritt() && reich.schritt().id,
      helfer: siedlung.helfer.map((x) => ({ id: x.id, typ: x.typ, x: x.x / T, y: x.y / T, befehl: x.befehl, ruht: x.ruht, last: x.last, lastN: x.lastN })), welle: siedlung.welle, wellenNr: reich.welle,
      haendler: siedlung.haendler && { x: siedlung.haendler.x / T, y: siedlung.haendler.y / T, folgt: siedlung.haendler.folgt, angekommen: !!siedlung.haendler.angekommen },
      region: spiel.welt ? (regionAn(spiel.welt, Math.floor(spiel.spieler.x / T), Math.floor(spiel.spieler.y / T)) || {}).id : null, nebelAnteil: nebel.anteil(), offen, befehlsModus,
      teaser: { offen: teaser.offen, karte: teaser.karteSichtbar, text: teaser.text, zeit: teaser.zeit }, rolle: spiel.spieler.rollT > 0, geschosse: spiel.geschosse.length }),
    gib: (k) => { reich.gibAlle(k); zeigeRes(); }, setzeSchritt: (i) => { const s = reich.setzeSchritt(i); siedlung.aktualisieren(); zeigeZiel(); return s && s.id; }, setzeEpoche: (e) => { reich.setzeEpoche(e); siedlung.aktualisieren(); zeigeRes(); },
    zuruecksetzen: () => { reich.zuruecksetzen(); nebel.zuruecksetzen(); nebel.setzeWelt(spiel.welt); siedlung.betreten(spiel.welt); zeigeRes(); zeigeZiel(); try { speicher.removeItem(SCHLUESSEL_V9.teaser); } catch (_) { /* */ } },
    haendlerZu: (x, y) => { const hd = siedlung.haendler; if (hd) { hd.x = x * T; hd.y = y * T; } return !!hd; },
    welleJetzt: () => siedlung.welleJetzt(), welleBeenden: () => siedlung.welleBeenden(), nebelAllesAuf: () => nebel.allesAuf(), teaserSpringe: (z) => teaser.springe(z), teaserZu: () => teaser.zu(), GEGNER9 };
  return api;
}
