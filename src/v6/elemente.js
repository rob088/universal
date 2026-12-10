// V6 · Vier-Elemente-System im Hauptprozess: nimmt alle Eingaben (Q-Rad + 1–4, G wirken, H Erdwand, V alle Elemente), zeigt Wirkung und Anzeige.
// Regeln und Physik rechnen die Worker (src/workers, Nachrichten nach src/net/protokoll.js). Daten: src/v6/figuren.json.
// Ereignisse (kit.events): sendet 'element:gebaendigt' { figur, element, faehigkeit } und 'element:gewaehlt' { figur, element }.
import * as THREE from 'three';
import { FIGUREN, ELEMENTE, standVon } from './element-regeln.js';

const CSS = `
.v6el{position:fixed;left:calc(env(safe-area-inset-left,0px) + 12px);bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:18;font-family:system-ui,-apple-system,sans-serif;color:#f3efe4;
 background:rgba(12,14,20,.55);border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:6px 10px;font-size:13px;min-width:150px;pointer-events:none}
.v6el[hidden]{display:none}.v6el b{font-weight:700}.v6el .bar{height:5px;border-radius:3px;background:rgba(255,255,255,.15);margin-top:4px;overflow:hidden}.v6el .bar i{display:block;height:100%;background:linear-gradient(90deg,#c0392b,#f1c40f,#27ae60,#8e44ad)}
.v6el .alles{color:#ffe28a}
.v6rad{position:fixed;inset:0;z-index:47;display:flex;align-items:center;justify-content:center;pointer-events:none}
.v6rad[hidden]{display:none}.v6rad .ring{position:relative;width:240px;height:240px;border-radius:50%;background:rgba(10,12,18,.55);border:1px solid rgba(255,255,255,.2);pointer-events:auto}
.v6rad button{position:absolute;width:92px;height:56px;margin:-28px 0 0 -46px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(20,24,34,.85);color:#f3efe4;font:inherit;font-size:14px;cursor:pointer}
.v6rad button[disabled]{opacity:.35;cursor:default}.v6rad button.on{border-color:var(--c);box-shadow:0 0 0 2px var(--c) inset}
.v6rad button small{display:block;font-size:11px;opacity:.7}
.uvt-acts .v6-btn{min-width:44px;height:44px;border-radius:20px;padding:0 12px;font-size:12px}
@media (max-height:500px){.uvt-acts{flex-wrap:wrap-reverse;align-content:flex-start;max-height:calc(100vh - var(--sab,0px) - var(--sat,0px) - 140px)}.uvt-toast{max-width:34vw}}
`;
const POS = [[50, 16], [84, 50], [50, 84], [16, 50]]; // oben, rechts, unten, links (Prozent)

export function createElemente(kit, o) {
  const { kanal, chakras, figur } = o; // figur(): kanonische Figur-ID
  // Kein PvP: Ziele sind nur Monster (o.monster.liste()); Verbündete (o.verbuendete()) gehen als 'verbuendet' mit und werden nie getroffen
  const monsterListe = () => (o.monster ? o.monster.liste() : []).filter((m) => m.leben > 0 && m.weg <= 0);
  const verbuendete = () => (o.verbuendete ? o.verbuendete() : []);
  const K = FIGUREN.konfig;
  if (!document.getElementById('v6el-css')) { const st = document.createElement('style'); st.id = 'v6el-css'; st.textContent = CSS; document.head.appendChild(st); }
  const hud = document.createElement('div'); hud.className = 'v6el'; hud.hidden = true; hud.setAttribute('role', 'status'); document.body.appendChild(hud);
  const rad = document.createElement('div'); rad.className = 'v6rad'; rad.hidden = true;
  rad.innerHTML = `<div class="ring" role="group" aria-label="Elementrad">${ELEMENTE.map((e, i) => `<button type="button" data-el="${e}" style="left:${POS[i][0]}%;top:${POS[i][1]}%;--c:${FIGUREN.elemente[e].farbe}">${FIGUREN.elemente[e].name}<small>${i + 1}</small></button>`).join('')}</div>`;
  document.body.appendChild(rad);
  const api = { treffer: [], aktiv: null, stand: null, alles: 0, abkling: 0, kampf: 0, gehoben: null, waende: [], koerper: new Map(), gebaendigt: [], abgelehnt: [] };

  // ---------- Stand ----------
  const offen = (f) => { try { return chakras.getChakraState(f).chakras.filter((c) => c.unlocked).map((c) => c.id); } catch (_) { return []; } };
  const erlaubt = (f) => { try { return chakras.allowedChakras(f); } catch (_) { return []; } };
  const standDaten = (f) => ({ offen: offen(f), erlaubt: erlaubt(f), allesAktiv: api.alles > 0 });
  function aktualisieren() {
    const f = figur(); const s = standVon(f, offen(f), erlaubt(f)); api.stand = s;
    if (!s.elemente.includes(api.aktiv)) api.aktiv = s.elemente[0] || null;
    kanal.send('baendigen:zustand_anfrage', { figur: f, stand: standDaten(f) });
    zeichnen();
  }
  function zeichnen() {
    const s = api.stand; const hat = s && s.elemente.length;
    hud.hidden = !hat; btnRow.hidden = !hat;
    if (!hat) return;
    const E = FIGUREN.elemente[api.aktiv] || { name: '–' };
    hud.innerHTML = `<b>${E.name}</b> · Stufe ${s.stufen[api.aktiv] || 1}${api.alles > 0 ? ' · <span class="alles">Alle Elemente</span>' : ''}<div>Energie ${s.energie} %</div><div class="bar"><i style="width:${s.energie}%"></i></div>`;
    for (const b of rad.querySelectorAll('[data-el]')) { b.disabled = !s.elemente.includes(b.dataset.el); b.classList.toggle('on', b.dataset.el === api.aktiv); }
  }
  function waehle(e) {
    if (!api.stand || !api.stand.elemente.includes(e) || e === api.aktiv) return false;
    api.aktiv = e; if (api.gehoben && e !== 'erde') steinWeg(); zeichnen(); kit.events.emit('element:gewaehlt', { figur: figur(), element: e }); return true;
  }

  // ---------- Wirkung (Meshes teilen Geometrie und Material) ----------
  const geoStein = new THREE.DodecahedronGeometry(0.32, 0), matStein = new THREE.MeshLambertMaterial({ color: '#8a7a64' });
  const geoKugel = new THREE.IcosahedronGeometry(0.3, 1);
  const matEl = Object.fromEntries(ELEMENTE.map((e) => [e, new THREE.MeshBasicMaterial({ color: FIGUREN.elemente[e].farbe, transparent: true, opacity: 0.8, depthWrite: false })]));
  const geoWand = new THREE.BoxGeometry(2.6, 1.8, 0.45), matWand = new THREE.MeshLambertMaterial({ color: '#7d6a4e' });
  const vor = () => { const h = kit.player.rotation.y; return [Math.sin(h), 0, Math.cos(h)]; };
  const hand = () => { const p = kit.player.position, [dx, , dz] = vor(); return [p.x + dx * 0.9, p.y + 1.5, p.z + dz * 0.9]; };
  function steinWeg() { if (api.gehoben) { api.gehoben.parent && api.gehoben.parent.remove(api.gehoben); api.gehoben = null; } }
  function wand() {
    const p = kit.player.position, [dx, , dz] = vor(), x = p.x + dx * 2.6, z = p.z + dz * 2.6, y = kit.terrain.getHeightAt(x, z);
    const m = new THREE.Mesh(geoWand, matWand); m.position.set(x, y - 1.8, z); m.rotation.y = kit.player.rotation.y; m.castShadow = !kit.Q.lite; m.name = 'v6-erdwand';
    kit.scene.add(m);
    const col = { x, z, r: 1.3 }; kit.controller.colliders.push(col);
    if (api.waende.length >= 2) wandWeg(api.waende[0]);
    api.waende.push({ m, col, y, t: 0 });
  }
  function wandWeg(w) { w.m.parent && w.m.parent.remove(w.m); const c = kit.controller.colliders; const i = c.indexOf(w.col); if (i >= 0) c.splice(i, 1); api.waende.splice(api.waende.indexOf(w), 1); }

  // ---------- Eingaben (nur Hauptprozess) ----------
  function wirken(faehigkeit) {
    const f = figur(), s = api.stand; if (!s || !s.elemente.length || !kit.input.enabled) return false;
    let el = api.aktiv;
    if (!faehigkeit) faehigkeit = el === 'erde' ? (api.gehoben ? 'stein_werfen' : 'stein_heben') : (FIGUREN.faehigkeiten[el][0] || {}).id;
    if (faehigkeit === 'erdwand') el = 'erde';
    const r = vor(), pos = faehigkeit === 'stein_werfen' && api.gehoben ? api.gehoben.position.toArray() : hand();
    const liste = api.alles > 0 && faehigkeit !== 'erdwand' && faehigkeit !== 'stein_heben' ? ELEMENTE.filter((e) => e !== 'erde').map((e) => [e, FIGUREN.faehigkeiten[e][0].id]) : [[el, faehigkeit]];
    liste.forEach(([e, fa], i) => {
      const a = (i - (liste.length - 1) / 2) * 0.18, c = Math.cos(a), sn = Math.sin(a), rr = [r[0] * c + r[2] * sn, 0.05, -r[0] * sn + r[2] * c];
      kanal.send('baendigen:eingabe', { figur: f, element: e, faehigkeit: fa, richtung: rr, position: pos, stand: standDaten(f) });
    });
    api.kampf = K.kampfLodSekunden; kit.v6kampf = globalThis.__v6kampf = true;
    return true;
  }
  function alleElemente() {
    if (!api.stand || !api.stand.alles || api.alles > 0 || api.abkling > 0) return false;
    api.alles = K.allesZustandSekunden; api.abkling = K.allesZustandAbklingSekunden + K.allesZustandSekunden;
    kit.toast && kit.toast('Alle vier Elemente sind wach.', 2400); zeichnen(); kit.events.emit('element:alle', { figur: figur(), sekunden: K.allesZustandSekunden }); return true;
  }
  let qHalten = false;
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !api.stand || !api.stand.elemente.length) return;
    if (e.code === 'KeyQ' && kit.input.enabled) { if (!qHalten) { qHalten = true; rad.hidden = false; zeichnen(); } e.preventDefault(); return; }
    if (qHalten && /^Digit[1-4]$/.test(e.code)) { waehle(ELEMENTE[+e.code[5] - 1]); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.repeat || !kit.input.enabled) return;
    if (e.code === 'KeyG') wirken();
    else if (e.code === 'KeyH' && api.stand.elemente.includes('erde')) wirken('erdwand');
    else if (e.code === 'KeyV') alleElemente();
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'KeyQ') { qHalten = false; rad.hidden = true; } });
  addEventListener('blur', () => { qHalten = false; rad.hidden = true; });
  rad.addEventListener('click', (e) => { const b = e.target.closest('[data-el]'); if (b && !b.disabled) { waehle(b.dataset.el); rad.hidden = true; } });
  // Touch/Maus: Knöpfe „Element“ (Rad) und „Wirken“
  const btnRow = document.createElement('div'); btnRow.className = 'v6-acts'; btnRow.hidden = true; btnRow.style.display = 'contents';
  btnRow.innerHTML = '<button type="button" class="uvt-glass v6-btn" data-v6="rad" aria-label="Elementrad">Element</button><button type="button" class="uvt-glass v6-btn" data-v6="wirken" aria-label="Element wirken">Wirken</button>';
  const acts = document.querySelector('.uvt-acts'); if (acts) acts.appendChild(btnRow);
  btnRow.addEventListener('click', (e) => { const b = e.target.closest('[data-v6]'); if (!b) return; if (b.dataset.v6 === 'rad') { rad.hidden = !rad.hidden; zeichnen(); } else wirken(); });

  // ---------- Antworten der Worker ----------
  kanal.on('baendigen:zustand', (d) => { if (d.figur !== figur()) return; api.stand = { ...api.stand, ...d }; zeichnen(); });
  kanal.on('baendigen:abgelehnt', (d) => { api.abgelehnt.push(d); if (api.abgelehnt.length > 20) api.abgelehnt.shift(); });
  kanal.on('element:gebaendigt', (d) => {
    api.gebaendigt.push(d); if (api.gebaendigt.length > 50) api.gebaendigt.shift();
    kit.events.emit('element:gebaendigt', { figur: d.figur, element: d.element, faehigkeit: d.faehigkeit });
    if (d.faehigkeit === 'stein_heben') { steinWeg(); const m = new THREE.Mesh(geoStein, matStein); m.name = 'v6-stein'; m.position.fromArray(hand()); kit.scene.add(m); api.gehoben = m; }
    if (d.faehigkeit === 'stein_werfen') steinWeg();
    if (d.faehigkeit === 'erdwand') wand();
  });
  kanal.on('physik:koerper', (d) => {
    for (const [id, x, y, z, e, art] of d.liste) {
      let m = api.koerper.get(id);
      if (!m) { m = new THREE.Mesh(art === 1 ? geoStein : geoKugel, art === 1 ? matStein : matEl[ELEMENTE[e]]); m.name = 'v6-koerper'; kit.scene.add(m); api.koerper.set(id, m); }
      m.position.set(x, y, z); if (art === 1) m.rotation.x += 0.2;
    }
  });
  kanal.on('physik:entfernt', (d) => { const m = api.koerper.get(d.id); if (m) { m.parent && m.parent.remove(m); api.koerper.delete(d.id); } });
  // Treffer nur an Monstern (Bändigen-Worker prüft; Elemente ergänzen sich, keine Kombo-Werte)
  kanal.on('baendigen:treffer', (d) => {
    api.treffer.push(d); if (api.treffer.length > 50) api.treffer.shift();
    if (o.monster) o.monster.treffer(d.objekt, d.schaden);
  });

  // ---------- Bild-Takt: Physik-Schritt, Welt-LOD, Zeiten ----------
  let weltT = 0;
  kit.onUpdate((dt) => {
    if (api.gehoben) { api.gehoben.position.fromArray(hand()); api.gehoben.rotation.y += dt; }
    for (const w of api.waende.slice()) { w.t += dt; w.m.position.y = w.y - 1.8 + Math.min(1, w.t / 0.4) * 1.7; if (w.t > 8) wandWeg(w); }
    if (api.alles > 0) { api.alles -= dt; if (api.alles <= 0) { api.alles = 0; zeichnen(); } }
    if (api.abkling > 0) api.abkling -= dt;
    if (api.kampf > 0) { api.kampf -= dt; if (api.kampf <= 0) { api.kampf = 0; kit.v6kampf = globalThis.__v6kampf = false; } }
    if (api.koerper.size || api.kampf > 0) { // nach dem Wirken immer schrittweise rechnen (neue Körper)
      const boden = [...api.koerper].map(([id, m]) => [id, kit.terrain.getHeightAt(m.position.x, m.position.z)]);
      const ziele = [...monsterListe().map((m) => [m.x, m.y, m.z, 0.9, m.id, 'monster']), ...verbuendete().map((v) => [v.x, v.y, v.z, v.r || 0.8, v.id, 'verbuendet'])];
      kanal.send('physik:schritt', { dt, boden, ziele });
    }
    weltT -= dt; if (weltT <= 0) {
      weltT = 0.25; const A = kit.animals; const pp = kit.player.position;
      const objekte = A && A.list ? A.list.map((a, i) => [i, a.g.position.x, a.g.position.z]) : [];
      kanal.send('welt:schritt', { spieler: [pp.x, pp.y, pp.z], objekte, kampf: !!kit.v6kampf });
    }
    kanal.tick();
  }, 'alle');
  // Welt-LOD: Tiere außerhalb des Kreises werden nicht animiert (im Angriff enger)
  kanal.on('welt:lod', (d) => { const A = kit.animals; if (A) A.lodSet = new Set(d.nah); });

  // ---------- Kurze Anleitung (feste Zeilen, je Sitzung einmal je Figur) ----------
  const gezeigt = new Set();
  function anleitung() {
    const f = figur(), s = api.stand; if (!s || gezeigt.has(f)) return; gezeigt.add(f);
    const T = FIGUREN.tutorial, F = FIGUREN.figuren[f] || {};
    const zeilen = [];
    if (s.elemente.length > 1 || F.ueberChakren) zeilen.push(T[0]);
    if (s.elemente.length) zeilen.push(s.elemente.includes('erde') ? T[1] : 'G: Element wirken.');
    if (s.elemente.includes('erde')) zeilen.push(T[2]);
    zeilen.push(T[3]);
    if (F.ueberChakren) zeilen.push(T[4]);
    zeilen.forEach((z, i) => setTimeout(() => kit.toast && kit.toast(z, 3200), 600 + i * 3400));
    api.anleitung = zeilen;
  }
  kit.events.on('chakra:unlock', aktualisieren);
  api.aktualisieren = () => { aktualisieren(); anleitung(); };
  api.waehle = waehle; api.wirken = wirken; api.alleElemente = alleElemente; api.hud = hud; api.rad = rad;
  return api;
}
