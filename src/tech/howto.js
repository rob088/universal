// "How to play": kurze englische Spielhilfe, beim ersten Start sichtbar, über den "?"-Knopf neben der Karte wieder aufrufbar.
const KEY = 'universal-howto-seen';
const CSS = `.ug-how{position:fixed;inset:0;z-index:52;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 40px) 14px calc(env(safe-area-inset-bottom,0px) + 14px);background:rgba(4,6,12,.72);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f1ede2}
.ug-how[hidden]{display:none}
.ug-how .card{width:min(440px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:16px 18px 14px;border-radius:14px;border:1px solid rgba(216,184,106,.5);background:linear-gradient(160deg,rgba(34,30,22,.97),rgba(14,15,20,.97));box-shadow:0 12px 40px rgba(0,0,0,.6)}
.ug-how h2{margin:0 0 8px;font:700 13px/1 system-ui;letter-spacing:.3em;text-transform:uppercase;color:#d8b86a}
.ug-how ul{margin:0 0 12px;padding:0;list-style:none;font-size:14px;line-height:1.45}
.ug-how li{padding:4px 0 4px 0;border-bottom:1px solid rgba(255,255,255,.07)}.ug-how li b{color:#f3d98b}
.ug-how .ctl{font-size:13px;color:#cfc8b8;margin-bottom:12px}
.ug-how button{width:100%;height:44px;border-radius:10px;border:0;font:700 14px system-ui;letter-spacing:.06em;color:#1a1408;background:linear-gradient(90deg,#c9a24e,#f3d98b,#c9a24e);cursor:pointer}`;
export function createHowTo(kit, o = {}) {
  if (!document.getElementById('ug-how-css')) { const st = document.createElement('style'); st.id = 'ug-how-css'; st.textContent = CSS; document.head.appendChild(st); }
  const touch = matchMedia('(pointer: coarse)').matches || kit.controlMode !== undefined && document.querySelector('.uvt-touch');
  const el = document.createElement('div'); el.className = 'ug-how'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'How to play');
  // o.items: eigene Zeilen je Welt (z. B. Antike), sonst die Zeilen der Erde
  const items = o.items || [
    '<b>Gather:</b> chop trees for wood.',
    '<b>Hunt:</b> select the bow, then tap an animal.',
    '<b>Trade:</b> visit the trader to sell pelts and feathers and buy gear.',
    '<b>Spaceship:</b> 3 pelts, 1 trade and 5 wood unlock it. Board it at the landing pad and fly freely over the Earth.',
    '<b>Antike:</b> in the ship, choose “Nach Antike fliegen” to travel to the ancient world. Land with E.',
    '<b>Statues of the gods:</b> stand around the world — walk up and press E to meet them.'];
  el.innerHTML = `<div class="card"><h2>How to play</h2><ul>
    ${items.map((t) => `<li>${t}</li>`).join('\n    ')}</ul>
    <div class="ctl">${touch ? (o.items ? '<b>Controls:</b> tap to walk, hold to keep walking, two fingers turn the camera.' : '<b>Controls:</b> tap to walk, hold to keep walking, two fingers turn the camera. In the ship: joystick to fly, Up/Down buttons, Land.') : (o.items ? '<b>Controls:</b> WASD move, Shift run, E interact, M map, F bow, click to walk.' : '<b>Controls:</b> WASD move, Shift run, E interact, M map, F bow, click to walk. In the ship: WASD fly, mouse look (look up = climb), Space up, C down, E land, N Nach Antike.')}</div>
    <button type="button" class="ok">Got it</button></div>`;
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
