// V4/V5 · Erde-Auftrag mit drei Schritten: (1) einmal beim Händler tauschen, (2) einen Baum fällen bzw. Holz sammeln (holz:gesammelt),
// (3) einen Trainingspfeil schießen (bow oder jagd:treffer, Treffer nicht nötig) -> Wahl A (Erde bleiben: Orden-Marker) oder B (Antike: Weltwandel).
// Zustand liegt im Spielstand der Erde (game.state().m): { trade, hit, holz, choice: null | 'erde' | 'antike' }.
import { MISSION as TX } from './mission-texts.js';
import { ensureMission, missionReady, missionProgress, wireMissionSteps, STEP_QUEST } from './mission-steps.js';

const CSS = `
#v4-choice{position:fixed;inset:0;z-index:47;display:flex;align-items:center;justify-content:center;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at 50% 30%,rgba(30,40,56,.6),rgba(4,6,12,.88));font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eef0f4}
#v4-choice[hidden]{display:none}
#v4-choice .box{width:min(720px,100%);max-height:100%;overflow:auto;padding:26px;border-radius:20px;border:1px solid rgba(201,167,90,.4);background:linear-gradient(180deg,rgba(22,26,36,.9),rgba(10,12,18,.95));box-shadow:0 30px 80px rgba(0,0,0,.6);touch-action:pan-y}
#v4-choice h2{margin:0 0 6px;font-size:26px;font-weight:600;text-align:center}#v4-choice p.lead{margin:0 0 18px;text-align:center;color:#b7bcc8}
#v4-choice .opts{display:grid;grid-template-columns:1fr 1fr;gap:14px}
#v4-choice button{display:flex;flex-direction:column;gap:6px;text-align:left;min-height:120px;padding:16px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:inherit;font:inherit;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
#v4-choice button:hover,#v4-choice button:focus-visible{border-color:#c9a75a;background:rgba(201,167,90,.1);outline:none;transform:translateY(-2px)}
#v4-choice .k{font-size:12px;letter-spacing:.22em;color:#c9a75a}#v4-choice b{font-size:19px}#v4-choice span.t{font-size:14px;color:#c8ccd6;line-height:1.35}
@media (max-width:640px){#v4-choice .opts{grid-template-columns:1fr}#v4-choice button{min-height:96px}#v4-choice h2{font-size:21px}}
.v4-flash{position:fixed;inset:0;z-index:60;pointer-events:none;background:radial-gradient(circle at 50% 45%,#fff6d8,#f1d58a 55%,#c9a75a);opacity:0;transition:opacity .9s ease}
.v4-flash.on{opacity:1}.v4-flash.off{transition-duration:1.6s}
`;

export function createMission(kit, o) {
  const { game, wandel, hut } = o; const st = () => game.state();
  if (!document.getElementById('v4m-css')) { const e = document.createElement('style'); e.id = 'v4m-css'; e.textContent = CSS; document.head.appendChild(e); }
  const el = document.createElement('div'); el.id = 'v4-choice'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'v4-ch-t');
  el.innerHTML = `<div class="box"><h2 id="v4-ch-t">${TX.title}</h2><p class="lead">${TX.lead}</p><div class="opts">`
    + [['erde', TX.erde], ['antike', TX.antike]].map(([id, c]) => { return `<button type="button" data-choice="${id}"><span class="k">${c.key}</span><b>${c.title}</b><span class="t">${c.text}</span></button>`; }).join('') + '</div></div>';
  document.body.appendChild(el);
  let open = false, prevInput = true, timer = 0;
  ensureMission(st().m);
  const bothDone = () => missionReady(ensureMission(st().m));
  function ready() { return !open && !st().m.choice && bothDone() && kit.input.enabled && !(game.shop && game.shop.isOpen) && !(o.busy && o.busy()); }
  function show() { if (open) return; open = true; prevInput = kit.input.enabled; kit.input.enabled = false; kit.controller.stop(); el.hidden = false; setTimeout(() => el.querySelector('button').focus(), 30); kit.events.emit('choiceOpen'); }
  function hide() { open = false; el.hidden = true; kit.input.enabled = true; }
  const STEP_TOAST = { trade: TX.stepTrade, holz: TX.stepHolz, arrow: TX.stepArrow };
  wireMissionSteps(kit, { state: st, save: () => game.give(0, 0), onStep: (step, m) => {
    const p = missionProgress(m);
    kit.toast(missionReady(m) ? TX.done : `${STEP_TOAST[step]} (${p.done}/${p.total})`, 2600);
    kit.events.emit('quest:update', { id: STEP_QUEST[step], status: 'done' });
    if (missionReady(m)) kit.events.emit('quest:update', { id: 'v5_wandel', status: 'aktiv' });
  } });
  function setOrdenMarker() {
    kit.addMarker({ id: 'eric_hut', type: 'auftrag', label: 'Geheimorden (schwarze Hütte)', x: hut.x, z: hut.z }); kit.unlockMarker && kit.unlockMarker('eric_hut'); kit.setWaypoint('eric_hut');
  }
  function choose(c) {
    const m = st().m; if (m.choice) return;
    m.choice = c; game.give(0, 0); hide();
    if (c === 'erde') { setOrdenMarker(); kit.toast(TX.erdeToast, 4200); kit.events.emit('quest:update', { id: 'v4_orden', status: 'aktiv' }); }
    else wandel.apply({ animated: true }).then(() => kit.toast(TX.antikeToast, 4200));
    o.onChoice && o.onChoice(c);
    kit.events.emit('choice', c);
  }
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-choice]'); if (b) choose(b.dataset.choice); });
  addEventListener('keydown', (e) => { if (!open) return; if (e.key === 'a' || e.key === 'A' || e.key === '1') choose('erde'); else if (e.key === 'b' || e.key === 'B' || e.key === '2') choose('antike'); });
  // Wiederaufnahme nach dem Neuladen
  { const m = st().m; if (m.choice === 'erde') setOrdenMarker(); else if (m.choice === 'antike') wandel.apply({ animated: false }); }
  let t = 0, orden = 0;
  kit.onUpdate((dt) => {
    t += dt; if (t > 0.5) { t = 0; if (ready()) { timer += 0.5; if (timer >= 1.5) { timer = 0; show(); } } else timer = 0; }
    orden += dt; if (orden > 1) { orden = 0; const m = st(); if (m.m.choice === 'erde' && !m.visited.orden) { const p = kit.player.position; if (Math.hypot(p.x - hut.x, p.z - hut.z) < 16) { m.visited.orden = true; game.give(0, 0); kit.toast(TX.ordenFound, 3600); kit.events.emit('ordenFound'); } } }
  });
  return { show, hide, choose, get open() { return open; }, el, ready, progress: () => missionProgress(ensureMission(st().m)) };
}
