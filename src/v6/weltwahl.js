// V6 · Startbildschirm Weltwahl (Robin, 10.12.2026, 09:59): „Normale Welt“ (Erde) oder „Antike Welt“ (sonnige Mittelmeer-Antike mit Olivenernte wie V3.2).
// Danach folgt die Figurwahl (src/v4/character.js). Die Wahl ändert nur den Schauplatz; Figur, Elemente und Fortschritt bleiben gleich.
// Gespeichert lokal unter SPEICHER ('universal-welt-1'); erneut wählbar über den Knopf „Welt“ in der Aktionsleiste (oder Taste ohne Belegung: keine).
// Antike: Wechsel in die alte Antike-Welt ohne Fahrt-Animation über die V5-Welten-Mechanik (reise mit quelle 'start', sofort),
// am Anleger der Antike. Die Geschichte (Kapitän, „Leinen los!“) bleibt unverändert dialoggesteuert.
// Test: ?test blendet die Weltwahl aus (bestehende Tests), ?weltwahl=1 zeigt sie; ?start=moderne|antike wählt direkt.
export const WELTEN_WAHL = [
  { id: 'normal', welt: 'erde', titel: 'Normale Welt', zeile: 'Erde, Dorf, Hafen' },
  { id: 'antike', welt: 'antike', titel: 'Antike Welt', zeile: 'Sonnige Küste, Olivenhain, Akropolis' },
];
export const SPEICHER = 'universal-welt-1';
const ALT = { moderne: 'normal' }; // ältere Kennung (?start=moderne)
const lies = () => { try { return localStorage.getItem(SPEICHER); } catch (_) { return null; } };
const schreib = (v) => { try { localStorage.setItem(SPEICHER, v); } catch (_) { /* privat */ } };
const CSS = `
#weltwahl{position:fixed;inset:0;z-index:48;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 40px) 14px calc(env(safe-area-inset-bottom,0px) + 14px);
 background:radial-gradient(ellipse at 50% 25%,rgba(40,58,86,.6),rgba(4,6,12,.9))}
#weltwahl[hidden]{display:none}
#weltwahl .ww-box{width:min(980px,100%);text-align:center;color:#fff8ea}
#weltwahl h1{margin:0 0 22px;font-size:clamp(30px,6vw,54px);font-weight:900;letter-spacing:.02em;color:#ffe08a;-webkit-text-stroke:2px #17120e;paint-order:stroke fill;text-shadow:0 4px 0 #17120e}
#weltwahl .ww-karten{display:grid;grid-template-columns:1fr 1fr;gap:clamp(12px,3vw,28px)}
#weltwahl button{position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:clamp(180px,38vh,340px);padding:18px;border:4px solid #17120e;border-radius:22px;cursor:pointer;
 font:inherit;color:#fff;text-align:left;box-shadow:0 8px 0 #17120e;transition:transform .12s ease,box-shadow .12s ease;overflow:hidden}
#weltwahl button:hover,#weltwahl button:focus-visible{transform:translateY(-4px);box-shadow:0 12px 0 #17120e;outline:none}
#weltwahl button:focus-visible{border-color:#ffe08a}
#weltwahl button[data-welt="normal"]{background:linear-gradient(180deg,#7cc7f2 0,#bfe6f7 38%,#5fae4e 39%,#3f8a3a 70%,#2f6aa0 71%,#24578a 100%)}
#weltwahl button[data-welt="antike"]{background:linear-gradient(180deg,#5fb1e8 0,#cfe9f5 40%,#f1e2b6 41%,#e0c98e 68%,#2a86b8 69%,#1d6b98 100%)}
#weltwahl .ww-titel{font-size:clamp(28px,5vw,46px);font-weight:900;-webkit-text-stroke:2px #17120e;paint-order:stroke fill;text-shadow:0 3px 0 #17120e}
#weltwahl .ww-zeile{margin-top:4px;font-size:clamp(14px,2.2vw,18px);font-weight:800;-webkit-text-stroke:1px #17120e;paint-order:stroke fill}
@media (max-width:560px){#weltwahl .ww-karten{grid-template-columns:1fr}#weltwahl button{min-height:150px}}`;

/**
 * @param {{ params:URLSearchParams, onWahl:(w:{id:string,welt:string})=>void, onOffen?:()=>void }} o
 * @returns {{ el:HTMLElement|null, offen:boolean, waehle:(id:string)=>boolean, gewaehlt:string|null }}
 */
export function createWeltwahl(o) {
  const { params } = o; let gewaehlt = null;
  const api = { el: null, get offen() { return !!(api.el && !api.el.hidden); }, get gewaehlt() { return gewaehlt; }, waehle, oeffnen };
  function waehle(id) {
    id = ALT[id] || id; const w = WELTEN_WAHL.find((x) => x.id === id); if (!w) return false;
    if (gewaehlt && !api.offen) return false;
    const erst = !gewaehlt; gewaehlt = w.id; schreib(w.id); if (api.el) api.el.hidden = true; o.onWahl(w, { erst }); return true;
  }
  function oeffnen() { bauen(); api.el.hidden = false; if (o.onOffen) o.onOffen(); setTimeout(() => { const b = api.el.querySelector(`button[data-welt="${gewaehlt}"]`) || api.el.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 30); }
  // Knopf „Welt“ in der Aktionsleiste: Wahl jederzeit ändern
  const acts = document.querySelector('.uvt-acts');
  if (acts && !params.has('test') || acts && params.has('weltwahl')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'uvt-glass v4-btn'; b.dataset.v6 = 'welt'; b.textContent = 'Welt'; b.setAttribute('aria-label', 'Welt wählen'); b.addEventListener('click', () => oeffnen()); acts.appendChild(b); }
  // Ältere Test-Adressen (?welt=antike) wählen die Antike Welt direkt, auch mit ?test. ?antike=1 gehört zum V4-Ablauf (Wahl-Dialog) und startet auf der Erde.
  const direkt = params.get('start') || (params.get('welt') === 'antike' ? 'antike' : null);
  if (direkt && WELTEN_WAHL.some((x) => x.id === (ALT[direkt] || direkt))) { setTimeout(() => waehle(direkt), 0); return api; }
  if (params.has('test') && !params.has('weltwahl')) return api;
  const gemerkt = lies();
  if (gemerkt && WELTEN_WAHL.some((x) => x.id === gemerkt) && !params.has('weltwahl')) { setTimeout(() => waehle(gemerkt), 0); return api; }
  bauen(); if (o.onOffen) o.onOffen();
  setTimeout(() => { const b = api.el.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 30);
  return api;
  function bauen() {
  if (api.el) return;
  if (!document.getElementById('v6-weltwahl-css')) { const st = document.createElement('style'); st.id = 'v6-weltwahl-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.id = 'weltwahl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'wwTitel');
  el.innerHTML = `<div class="ww-box"><h1 id="wwTitel">Wähle deine Welt</h1><div class="ww-karten">${
    WELTEN_WAHL.map((w) => `<button type="button" data-welt="${w.id}"><span class="ww-titel">${w.titel}</span><span class="ww-zeile">${w.zeile}</span></button>`).join('')}</div></div>`;
  el.addEventListener('click', (e) => { const b = e.target.closest('button[data-welt]'); if (b) waehle(b.dataset.welt); });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') { const bs = [...el.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement); bs[(i + 1) % bs.length].focus(); e.preventDefault(); } });
  document.body.appendChild(el); api.el = el;
  }
}
