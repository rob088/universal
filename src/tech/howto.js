// Spielhilfe „So wird gespielt“ (nur Deutsch, Iteration 1): beim ersten Start sichtbar, über den „?“-Knopf neben der Karte wieder aufrufbar.
// Texte je Welt stehen unten als Daten (HOWTO_ERDE, HOWTO_ANTIKE, HOWTO_TEXTE). Aufruf: createHowTo(kit, { world: 'antike' | 'erde' }).
// o.items (eigene Zeilen) wird weiter angenommen; ohne o.items wählt die Hilfe die deutschen Zeilen der Welt.
const KEY = 'universal-howto-seen';
const CSS = `.ug-how{position:fixed;inset:0;z-index:52;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 40px) 14px calc(env(safe-area-inset-bottom,0px) + 14px);background:rgba(4,6,12,.72);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f1ede2}
.ug-how[hidden]{display:none}
.ug-how .card{width:min(440px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:16px 18px 14px;border-radius:14px;border:1px solid rgba(216,184,106,.5);background:linear-gradient(160deg,rgba(34,30,22,.97),rgba(14,15,20,.97));box-shadow:0 12px 40px rgba(0,0,0,.6)}
.ug-how h2{margin:0 0 8px;font:700 13px/1 system-ui;letter-spacing:.3em;text-transform:uppercase;color:#d8b86a}
.ug-how ul{margin:0 0 12px;padding:0;list-style:none;font-size:14px;line-height:1.45}
.ug-how li{padding:4px 0 4px 0;border-bottom:1px solid rgba(255,255,255,.07)}.ug-how li b{color:#f3d98b}
.ug-how .ctl{font-size:13px;color:#cfc8b8;margin-bottom:12px}
.ug-how .ctl p{margin:0 0 6px}.ug-how .ctl b{color:#f3d98b}.ug-how .ctl.desk p.touch{opacity:.7;font-size:12px}
.ug-how button{width:100%;height:44px;border-radius:10px;border:0;font:700 14px system-ui;letter-spacing:.06em;color:#1a1408;background:linear-gradient(90deg,#c9a24e,#f3d98b,#c9a24e);cursor:pointer}`;
export const HOWTO_ERDE = [
  '<b>Start:</b> Du hast 300 Gold und 500 Holz. Erste Aufgabe: einmal beim Händler tauschen und ein Tier mit dem Bogen treffen.',
  '<b>Waffen:</b> 1 Axt, 2 Schwert (nach dem Tausch), 3 Bogen. Beim Bogen Maustaste halten, zielen, loslassen; am Handy den Knopf „Zielen“ halten.',
  '<b>Handeln:</b> Beim Händler tauschst du Holz oder Gold gegen Pfeile, einen besseren Bogen und ein Schwert.',
  '<b>Wahl:</b> Danach entscheidest du: auf der Erde bleiben (der Geheimorden im Nordwesten wird markiert) oder die Welt in die Antike wandeln.',
  '<b>Götterstatuen:</b> Sie stehen überall in der Welt. Geh hin und drück E, um ihnen zu begegnen.'];
export const HOWTO_ANTIKE = [
  '<b>Antike:</b> eine Stadt am Meer mit Forum, Tempeln und Säulen.',
  '<b>Sammeln:</b> Pflücke Oliven im Olivenhain und brich Marmor im Marmorbruch.',
  '<b>Handeln:</b> Verkaufe Oliven und Marmor am Marktstand auf dem Forum.',
  '<b>Schreine:</b> Im Rundtempel warten zwei Schreine. Geh hin und drück E.'];
export const HOWTO_TEXTE = {
  titel: 'So wird gespielt',
  knopf: 'Verstanden',
  maus: '<b>Maus und Tastatur:</b> WASD laufen, Umschalt rennen, E benutzen, M Karte, 1 2 3 Waffen, Klick = hinlaufen.',
  mausSchiff: '<b>Im Raumschiff:</b> WASD fliegen, Maus umsehen (nach oben sehen = steigen), Leertaste hoch, C runter, E landen, N Nach Antike.',
  touch: '<b>Touch:</b> Tippen = hinlaufen, halten = weiterlaufen, zwei Finger drehen die Kamera.',
  touchSchiff: '<b>Touch im Raumschiff:</b> Joystick zum Fliegen, Knöpfe Hoch und Runter, Landen.',
};
export function createHowTo(kit, o = {}) {
  if (!document.getElementById('ug-how-css')) { const st = document.createElement('style'); st.id = 'ug-how-css'; st.textContent = CSS; document.head.appendChild(st); }
  const touch = matchMedia('(pointer: coarse)').matches || kit.controlMode !== undefined && document.querySelector('.uvt-touch');
  const world = o.world || (document.body && document.body.dataset.welt) || 'erde';
  const antike = world === 'antike';
  const T = HOWTO_TEXTE;
  const el = document.createElement('div'); el.className = 'ug-how'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', T.titel);
  // o.items: eigene Zeilen (Altaufruf), sonst die deutschen Zeilen der Welt
  const items = o.items || (antike ? HOWTO_ANTIKE : HOWTO_ERDE);
  // Desktop zuerst: Maus/Tastatur-Zeile immer oben, Touch-Zeile darunter (auf Touch-Geräten hervorgehoben)
  const lines = [T.maus, T.touch];
  el.innerHTML = `<div class="card"><h2>${T.titel}</h2><ul>
    ${items.map((t) => `<li>${t}</li>`).join('\n    ')}</ul>
    <div class="ctl${touch ? '' : ' desk'}">${lines.map((l, i) => `<p class="${i ? 'touch' : 'maus'}">${l}</p>`).join('')}</div>
    <button type="button" class="ok">${T.knopf}</button></div>`;
  document.body.appendChild(el);
  const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (_) { return false; } };
  const open = () => { el.hidden = false; kit.input.enabled = false; kit.controller.stop(); document.body.classList.add('ug-how-open'); };
  const close = () => { el.hidden = true; kit.input.enabled = true; document.body.classList.remove('ug-how-open'); try { localStorage.setItem(KEY, '1'); } catch (_) { /* privat */ } };
  el.querySelector('.ok').addEventListener('click', close);
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  addEventListener('keydown', (e) => { if (!el.hidden && (e.key === 'Escape' || e.key === 'Enter')) close(); });
  document.querySelector('.uvt-help').addEventListener('click', open);
  return { open, close, seen, el, get isOpen() { return !el.hidden; } };
}
