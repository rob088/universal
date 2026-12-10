// HUD-Bausteine (DOM + CSS) des Technik-Moduls. Alle Klassen mit Präfix uvt-, damit nichts mit der Seite kollidiert.
import { svg } from './icons.js';

const CSS = `
.uvt-root{position:fixed;inset:0;pointer-events:none;z-index:20;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eef0f4;
 --sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px);--sar:env(safe-area-inset-right,0px)}
.uvt-root *{box-sizing:border-box}
.uvt-root button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;pointer-events:auto}
.uvt-root svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.uvt-glass{background:rgba(14,16,22,.72);border:1px solid rgba(255,255,255,.16);border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.35);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.uvt-mini{position:absolute;top:calc(var(--sat) + 34px);right:calc(var(--sar) + 12px);width:132px;height:132px;border-radius:50%;pointer-events:auto;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.45)}
.uvt-wp{position:absolute;top:calc(var(--sat) + 172px);right:calc(var(--sar) + 12px);max-width:150px;padding:5px 9px;font-size:12px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.uvt-prompt{position:absolute;left:50%;bottom:calc(var(--sab) + 70px);transform:translateX(-50%);padding:8px 14px;font-size:15px;max-width:min(60vw,320px);text-align:center}
.uvt-kbd{display:inline-block;min-width:22px;padding:1px 6px;margin-right:8px;border:1px solid #fff;border-radius:5px;font-size:12px;font-weight:700}
.uvt-toast{position:absolute;left:50%;top:calc(var(--sat) + 36px);transform:translate(-50%,-14px);padding:9px 16px;font-size:14px;opacity:0;transition:opacity .25s,transform .25s;max-width:min(80vw,420px);text-align:center}
.uvt-toast.on{opacity:1;transform:translate(-50%,0)}
.uvt-keys{position:absolute;left:calc(var(--sal) + 12px);bottom:calc(var(--sab) + 12px);padding:6px 10px;font-size:12px;color:#cfd3da}
.uvt-joy{position:absolute;left:calc(var(--sal) + 16px);bottom:calc(var(--sab) + 18px);width:120px;height:120px;border-radius:50%;pointer-events:auto;touch-action:none;
 border:2px solid rgba(255,255,255,.3);background:radial-gradient(circle,rgba(255,255,255,.12),rgba(255,255,255,.03))}
.uvt-knob{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c9a75a);pointer-events:none}
.uvt-acts{position:absolute;right:calc(var(--sar) + 12px);bottom:calc(var(--sab) + 18px);display:flex;flex-direction:column;align-items:flex-end;gap:10px}
.uvt-acts button{min-width:54px;height:54px;border-radius:27px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 14px;font-size:13px;font-weight:600}
.uvt-acts button span{max-width:110px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.uvt-row{display:flex;align-items:center;gap:8px}.uvt-acts .uvt-help{min-width:40px;width:40px;height:40px;border-radius:20px;padding:0;font-size:18px;font-weight:700}
.uvt-acts .uvt-int span{display:none}.uvt-acts .uvt-int.ready{border-color:#e8c25a;background:rgba(80,62,20,.85)}.uvt-acts .uvt-int.ready span{display:inline}
.uvt-acts .uvt-bow.active{color:#ffe08a;border-color:#ffd24a;background:rgba(90,66,10,.88);animation:uvtGlow 1.4s ease-in-out infinite}
@keyframes uvtGlow{0%,100%{box-shadow:0 0 6px 2px rgba(255,210,74,.55),0 0 0 0 rgba(255,210,74,.5)}50%{box-shadow:0 0 18px 6px rgba(255,210,74,.85),0 0 0 6px rgba(255,210,74,0)}}
.uvt-desk .uvt-acts{display:flex!important}.uvt-desk .uvt-acts .uvt-int,.uvt-desk .uvt-acts .uvt-mapbtn{display:none}.uvt-desk .uvt-acts .uvt-row{display:flex}
.uvt-touch .uvt-keys,.uvt-touch .uvt-prompt{display:none!important}
.uvt-desk .uvt-joy{display:none!important}
.uvt-map{position:absolute;inset:0;pointer-events:auto;background:rgba(6,8,14,.9);display:flex;flex-direction:column;padding:calc(var(--sat) + 28px) calc(var(--sar) + 8px) calc(var(--sab) + 8px) calc(var(--sal) + 8px);z-index:30;touch-action:none}
.uvt-map[hidden]{display:none}
.uvt-maphead{display:flex;align-items:center;gap:8px;padding:4px 4px 8px}.uvt-maphead h2{flex:1;margin:0;font-size:18px;letter-spacing:.04em}
.uvt-maphead button{height:40px;padding:0 14px;border-radius:10px}
.uvt-layer{position:relative;flex:1;min-height:0}
.uvt-layer canvas{position:absolute;border-radius:10px;box-shadow:0 0 0 1px rgba(255,255,255,.2)}
.uvt-mk{position:absolute;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;border:2px solid var(--c);background:rgba(10,12,20,.8);display:flex;align-items:center;justify-content:center;padding:0;color:var(--c)}
.uvt-mk span{position:absolute;top:44px;left:50%;transform:translateX(-50%);font-size:11px;white-space:nowrap;background:rgba(10,12,20,.75);padding:1px 5px;border-radius:5px;color:#fff;pointer-events:none}
.uvt-mk.sel{box-shadow:0 0 0 4px rgba(255,210,74,.55)}.uvt-mk.locked{filter:saturate(.4)}
.uvt-mk .lk{position:absolute;right:-6px;top:-6px;width:18px;height:18px;padding:2px;border-radius:50%;background:#3a1e1e;color:#ff9a9a;stroke:#ff9a9a}
.uvt-me,.uvt-wpdot{position:absolute;pointer-events:none}.uvt-me svg{fill:#fff;stroke:#111;stroke-width:1}.uvt-wpdot{transform:translate(-50%,-100%);color:#ffd24a}
.uvt-info{padding:8px 6px 2px;font-size:14px;min-height:38px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.uvt-info button{height:36px;padding:0 12px;border-radius:9px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2)}
.uvt-lock{color:#ffb0b0;display:inline-flex;gap:4px;align-items:center}.uvt-lock svg{width:16px;height:16px}
.uvt-opts{display:flex;gap:8px;flex-wrap:wrap;padding:6px 4px 0;font-size:13px;align-items:center}
.uvt-opts button{height:36px;padding:0 12px;border-radius:9px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2)}.uvt-opts button[aria-pressed=true]{background:#e8c25a;color:#141414}
@media (max-width:600px){.uvt-toast{top:calc(var(--sat) + 220px);max-width:86vw}.uvt-mini{width:108px;height:108px}.uvt-wp{top:calc(var(--sat) + 148px);max-width:120px}}
@media (max-height:500px){.uvt-toast{top:auto;bottom:calc(var(--sab) + 16px);max-width:50vw}.uvt-mini{width:88px;height:88px;top:calc(var(--sat) + 26px)}.uvt-wp{top:calc(var(--sat) + 120px)}.uvt-acts{gap:6px}.uvt-acts button{height:46px;min-width:46px}}
`;

/** Baut das HUD in container (Standard: document.body) und gibt die Elemente zurück. */
export function createHud(container = document.body, o = {}) {
  if (!document.getElementById('uvt-css')) { const st = document.createElement('style'); st.id = 'uvt-css'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.className = 'uvt-root ' + (o.touch ? 'uvt-touch' : 'uvt-desk');
  root.innerHTML = `
  <canvas class="uvt-mini" width="132" height="132" role="button" aria-label="Karte öffnen"></canvas>
  <div class="uvt-wp uvt-glass" hidden></div>
  <div class="uvt-prompt uvt-glass" role="status" hidden></div>
  <div class="uvt-toast uvt-glass" role="status"></div>
  <div class="uvt-keys uvt-glass">WASD laufen · Shift rennen · Klick = hinlaufen · 1 Axt · 2 Schwert · 3 Bogen (Maus halten = zielen, loslassen = schießen) · E sprechen · M Karte</div>
  <div class="uvt-joy" hidden aria-hidden="true"><div class="uvt-knob"></div></div>
  <div class="uvt-acts">
    <button type="button" class="uvt-glass uvt-bow" aria-label="Bogen wählen" aria-pressed="false">${svg('jagd')}<span>Bogen</span></button>
    <div class="uvt-row"><button type="button" class="uvt-glass uvt-help" aria-label="Spielhilfe">?</button>
    <button type="button" class="uvt-glass uvt-mapbtn" aria-label="Karte">${svg('aussicht').replace('aussicht', '')}<span>Karte</span></button></div>
    <button type="button" class="uvt-glass uvt-int" aria-label="Interagieren">${svg('haendler')}<span>Interagieren</span></button>
  </div>
  <div class="uvt-map" hidden role="dialog" aria-modal="true" aria-label="Karte">
    <div class="uvt-maphead"><h2>Karte</h2><button type="button" class="uvt-glass uvt-close">Schließen</button></div>
    <div class="uvt-layer"><canvas></canvas></div>
    <div class="uvt-info"></div>
    <div class="uvt-opts"><span>Steuerung am Handy:</span><button type="button" data-mode="tap">Tippen &amp; Halten</button><button type="button" data-mode="joystick">Joystick</button></div>
  </div>`;
  container.appendChild(root);
  const q = (s) => root.querySelector(s);
  // Karten-Knopf: eigenes Kartensymbol
  q('.uvt-mapbtn').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/></svg><span>Karte</span>';
  let tt = 0;
  return {
    root, minimap: q('.uvt-mini'), wp: q('.uvt-wp'), prompt: q('.uvt-prompt'), toastEl: q('.uvt-toast'), joy: q('.uvt-joy'), knob: q('.uvt-knob'),
    btnInteract: q('.uvt-int'), btnMap: q('.uvt-mapbtn'), btnBow: q('.uvt-bow'), keys: q('.uvt-keys'),
    overlay: q('.uvt-map'), mapLayer: q('.uvt-layer'), mapCanvas: q('.uvt-layer canvas'), info: q('.uvt-info'), closeBtn: q('.uvt-close'), opts: q('.uvt-opts'),
    toast(msg, ms = 2200) { const t = q('.uvt-toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); },
  };
}
