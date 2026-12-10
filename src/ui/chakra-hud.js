// Chakra-Leiste (Shiva, Iteration 1): 7 Punkte in den Farben aus chakras.js, offen = gefüllt, zu = Ring.
// Zustand kommt immer aus chakras.js (Speicher 'uv3.chakras'), kein eigener Speicher. Nach Reload identisch.
// [OFFEN: E2 Chakra-Design] Aussehen und Ort sind neutral gehalten, bis Robin entscheidet.

/**
 * @param {{ chakras: object, figure: () => string, root?: HTMLElement, anchor?: string }} o
 *   chakras: Modul src/dialog/chakras.js (CHAKRAS, getChakraState)
 *   figure:  liefert die kanonische Figur-ID (z. B. 'magiceric')
 *   anchor:  Element, unter dem die Leiste sitzt (Standard: Minikarte '.uvt-mini')
 */
export function createChakraHud(o) {
  const doc = (o.root && o.root.ownerDocument) || document;
  const root = o.root || doc.body;
  const el = doc.createElement('div');
  el.className = 'uhud uhud-chakra';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span class="cap">Chakren</span><span class="dots"></span><span class="zahl"></span>';
  root.appendChild(el);
  const dotsEl = el.querySelector('.dots'), zahlEl = el.querySelector('.zahl');
  const list = (o.chakras.CHAKRAS || []).slice().sort((a, b) => a.order - b.order);
  dotsEl.innerHTML = list.map((c) => `<i class="dot" data-chakra="${c.id}" style="--c:${c.color}"></i>`).join('');
  let last = '';

  function stateNow() {
    const fig = o.figure();
    let st = null;
    try { st = fig ? o.chakras.getChakraState(fig) : null; } catch (_) { st = null; }
    const open = new Set(st ? st.chakras.filter((c) => c.unlocked).map((c) => c.id) : []);
    return { fig, open };
  }
  function place() {
    const a = doc.querySelector(o.anchor || '.uvt-mini');
    const r = a && a.getBoundingClientRect();
    const vw = doc.documentElement.clientWidth;
    if (r && r.width > 0) {
      el.style.top = `${Math.round(r.bottom + 8)}px`;
      const w = el.offsetWidth || 150;
      // rechtsbündig unter der Karte, nie aus dem Bild
      el.style.left = `${Math.max(8, Math.min(vw - w - 8, Math.round(r.right - w)))}px`;
      el.style.right = 'auto';
    } else { el.style.top = 'calc(env(safe-area-inset-top,0px) + 180px)'; el.style.right = '12px'; el.style.left = 'auto'; }
  }
  function refresh(neuId) {
    const { fig, open } = stateNow();
    const key = fig + ':' + [...open].join(',');
    if (key !== last || neuId) {
      last = key;
      for (const d of dotsEl.children) {
        const c = list.find((x) => x.id === d.dataset.chakra);
        const on = open.has(c.id);
        d.classList.toggle('offen', on);
        d.title = `${c.name}: ${on ? 'offen' : 'noch zu'}`;
        if (neuId && neuId === c.id) { d.classList.remove('neu'); void d.offsetWidth; d.classList.add('neu'); }
      }
      zahlEl.textContent = `${open.size}/${list.length}`;
      el.setAttribute('aria-label', `Chakren: ${open.size} von ${list.length} offen`);
      el.hidden = !fig;
    }
    place();
  }
  const onResize = () => place();
  addEventListener('resize', onResize);
  refresh();
  return {
    el, refresh, pulse: (id) => refresh(id),
    get openIds() { return [...stateNow().open]; },
    destroy() { removeEventListener('resize', onResize); el.remove(); },
  };
}
