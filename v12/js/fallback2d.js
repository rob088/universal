// 2D-Ersatz, wenn WebGL fehlt oder abstürzt (oder ?render=2d): Draufsicht auf Heidelberg (Platzhalter-Karte),
// mit dem gewählten Auto fahrbar, plus Übersicht über die 3D-Orte. Ohne three.js.
import { pruefeKarte, auto as autoNach, autoSchritt, kollidiert, SZENEN_NAMEN, PLANETEN } from './logik.js';

export async function starte2D({ stand, ed, kartenPfad, grund, speichern }) {
  const c = document.getElementById('flaeche2d'), g = c.getContext('2d');
  document.getElementById('menue').style.display = 'none'; document.getElementById('qualitaet').style.display = 'none';
  document.getElementById('szenen-titel').textContent = '2D-Ansicht';
  document.getElementById('laden').classList.add('weg');
  document.getElementById('hinweis').textContent = grund + ' · Pfeiltasten/WASD fahren · Leertaste bremsen';
  const p = document.getElementById('panel'); p.hidden = false;
  p.innerHTML = `<h2>2D-Ansicht</h2><p>${grund} Die 3D-Welt braucht WebGL. Hier fährst du in der Draufsicht durch Heidelberg (Platzhalter).</p>
    <p style="color:var(--txt2)">Orte der 3D-Welt: ${Object.values(SZENEN_NAMEN).join(' · ')}<br>Planeten: ${PLANETEN.map((x) => x.name).join(', ')}</p>
    <div class="knoepfe"><button id="p-zu">Schließen</button><a href="./" style="color:var(--gold)">3D erneut versuchen</a></div>`;
  document.getElementById('p-zu').onclick = () => (p.hidden = true);
  let karte;
  try { const r = await fetch(kartenPfad); karte = pruefeKarte(await r.json()).karte; } catch { karte = pruefeKarte({ format: 'universal-karte', version: 1, groesse: [200, 200], strassen: [{ von: [-90, 0], bis: [90, 0] }] }).karte; }
  const wagen = autoNach(stand.auto) || autoNach('kompakt');
  const z = { x: karte.spawn[0], z: karte.spawn[1], winkel: Math.PI / 2, v: 0 };
  const tasten = new Set(); addEventListener('keydown', (e) => tasten.add(e.key.toLowerCase())); addEventListener('keyup', (e) => tasten.delete(e.key.toLowerCase()));
  const kisten = karte.gebaeude.map((b) => ({ x: b.x, z: b.z, b: b.b, t: b.t }));
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  let letzte = performance.now();
  window.UniV12.szeneBereit = '2d';
  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = Math.min(0.05, (jetzt - letzte) / 1000); letzte = jetzt;
    const W = (c.width = innerWidth), H = (c.height = innerHeight), S = 3.2;
    const gas = (tasten.has('w') || tasten.has('arrowup') ? 1 : 0) - (tasten.has('s') || tasten.has('arrowdown') ? 1 : 0);
    const lenken = (tasten.has('a') || tasten.has('arrowleft') ? 1 : 0) - (tasten.has('d') || tasten.has('arrowright') ? 1 : 0);
    const alt = { ...z }; autoSchritt(z, wagen, { gas, lenken, bremse: tasten.has(' ') }, dt, ed.id);
    if (kollidiert(z.x, z.z, 1, kisten)) { z.x = alt.x; z.z = alt.z; z.v *= -0.3; }
    g.fillStyle = '#7a9a5a'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 - z.x * S, H / 2 - z.z * S); g.scale(S, S);
    g.fillStyle = '#c9bfae'; g.fillRect(-karte.groesse[0] / 2, -karte.groesse[1] / 2, karte.groesse[0], karte.groesse[1]);
    g.fillStyle = '#5f9a4a'; for (const r of karte.gruen) g.fillRect(r.x - r.b / 2, r.z - r.t / 2, r.b, r.t);
    g.fillStyle = '#3a78b0'; for (const r of karte.wasser) g.fillRect(r.x - r.b / 2, r.z - r.t / 2, r.b, r.t);
    g.strokeStyle = '#3a3d44'; g.lineCap = 'square'; for (const s of karte.strassen) { g.lineWidth = s.breite; g.beginPath(); g.moveTo(...s.von); g.lineTo(...s.bis); g.stroke(); }
    for (const b of karte.gebaeude) { g.fillStyle = hex(b.farbe || 0xd8b48a); g.fillRect(b.x - b.b / 2, b.z - b.t / 2, b.b, b.t); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(b.x - b.b / 2, b.z + b.t / 2 - 1, b.b, 1); }
    g.font = '4px Philosopher, serif'; g.textAlign = 'center';
    for (const w of karte.wahrzeichen) { g.fillStyle = '#b4553f'; g.fillRect(w.x - 4, w.z - 4, 8, 8); g.fillStyle = '#111'; g.fillText(w.name || w.typ, w.x, w.z - 6); }
    g.save(); g.translate(z.x, z.z); g.rotate(-z.winkel); g.fillStyle = hex(wagen.farbe); g.fillRect(-wagen.breite / 2, -wagen.laenge / 2, wagen.breite, wagen.laenge); g.fillStyle = '#223344'; g.fillRect(-wagen.breite * 0.4, 0, wagen.breite * 0.8, wagen.laenge * 0.25); g.restore();
    g.restore();
    g.fillStyle = 'rgba(8,10,24,.8)'; g.fillRect(10, H - 90, 200, 40); g.fillStyle = '#eef0f4'; g.font = '15px Philosopher, serif'; g.textAlign = 'left';
    g.fillText(`${wagen.name} · ${Math.round(Math.abs(z.v) * 3.6)} km/h`, 20, H - 64);
  }
  requestAnimationFrame(bild);
  speichern();
}
