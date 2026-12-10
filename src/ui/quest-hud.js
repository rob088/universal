// Auftragsliste (Shiva, Iteration 1): Aufträge aus src/dialogues/data/quests.json, Stand aus dem Spielstand der Welt
// (state.done, state.total, state.trades, state.visited). Kein eigener Speicher. Nach Reload identisch.
import { checkCond } from '../dialog/dialog.js';

const PATH_NAMES = { 'm.trade': 'Handel', 'm.holz': 'Holz', 'm.hit': 'Trainingspfeil' };
const NAMES = { oliven: 'Oliven', marmor: 'Marmor', muenzen: 'Münzen', holz: 'Holz', gold: 'Gold', fell: 'Felle', federn: 'Federn' };
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const asArr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Fortschrittszeile aus der Bedingung, z. B. „Oliven 3/5 · Marmor 1/3“. */
export function questProgress(cond, s = {}) {
  const parts = [];
  const c = cond || {};
  for (const [k, n] of Object.entries(c.total || {})) parts.push(`${NAMES[k] || k} ${Math.min(n, num((s.total || {})[k]))}/${n}`);
  for (const [k, n] of Object.entries(c.res || {})) parts.push(`${NAMES[k] || k} ${Math.min(n, num((s.res || {})[k]))}/${n}`);
  if (c.trades != null) parts.push(`Handel ${Math.min(c.trades, num(s.trades))}/${c.trades}`);
  // V5: Schritte des Erde-Auftrags im Auftragsobjekt m des Spielstands (m.trade, m.holz, m.hit)
  if (c.path) for (const [k, v] of Object.entries(c.path)) if (PATH_NAMES[k] && typeof v === 'number') { const got = String(k).split('.').reduce((o, x) => (o == null ? undefined : o[x]), s); parts.push(`${PATH_NAMES[k]} ${Math.min(v, got === true ? 1 : num(got))}/${v}`); }
  if (c.visited != null) { const v = asArr(c.visited); if (!v.every((x) => /^v5_/.test(x))) parts.push(`Orte ${v.filter((x) => s.visited && s.visited[x]).length}/${v.length}`); }
  return parts.join(' · ');
}
/**
 * V5: Ist ein Auftrag in der Auftragsliste sichtbar? manual: erst nach quest:update (Sitzung) oder visited.<id>_aktiv.
 * Rollen-Aufträge (feld rolle): nur, wenn visited.v5_rolle_aktiv diese Rolle ist (pausierte Rollen sind ausgeblendet, Fortschritt bleibt).
 */
export function questSichtbar(q, s = {}, status = {}) {
  if (q.rolle && !(s.visited && s.visited.v5_rolle_aktiv === q.rolle)) return false;
  return !q.manuell || !!status[q.id] || !!(s.visited && s.visited[`${q.id}_aktiv`]);
}
export function questDone(q, s = {}) { return !!((s.done && s.done[q.id]) || checkCond(q.bedingung, s)); }

/**
 * @param {{ quests: object[], state: () => object, root?: HTMLElement, anchor?: string }} o
 *   anchor: Element, unter dem die Liste sitzt (Standard: Vorrat '.ug-res'); ist es eingeklappt (.min), klappt die Liste mit ein
 */
export function createQuestHud(o) {
  const doc = (o.root && o.root.ownerDocument) || document;
  const root = o.root || doc.body;
  const el = doc.createElement('div');
  el.className = 'uhud uhud-quests';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Aufträge');
  root.appendChild(el);
  let last = '', doneBefore = null;
  const status = {}; // manuelle Aufträge (quests.json manuell:true): erst sichtbar nach quest:update {status:'aktiv'|'done'}; nur Sitzung

  function place() {
    const a = doc.querySelector(o.anchor || '.ug-res');
    const r = a && a.getBoundingClientRect();
    const min = a && a.classList.contains('min');
    el.hidden = !el.querySelector('li') || !!min;
    if (r && r.width > 0) { el.style.top = `${Math.round(r.bottom + 6)}px`; el.style.left = `${Math.round(r.left)}px`; }
    else { el.style.top = 'calc(env(safe-area-inset-top,0px) + 34px)'; el.style.left = '10px'; }
  }
  function refresh() {
    const s = (o.state && o.state()) || {};
    // V5: manuelle Aufträge bleiben nach dem Neuladen sichtbar, wenn der Spielstand visited.<id>_aktiv trägt (setzt der quest:update-Hörer)
    const rows = o.quests.filter((q) => questSichtbar(q, s, status)).map((q) => ({ q, done: status[q.id] === 'done' || questDone(q, s), prog: questProgress(q.bedingung, s) }));
    const key = JSON.stringify(rows.map((r) => [r.q.id, r.done, r.prog]));
    if (key !== last) {
      last = key;
      const neu = new Set(doneBefore ? rows.filter((r) => r.done && !doneBefore.has(r.q.id)).map((r) => r.q.id) : []);
      el.innerHTML = `<h3>Aufträge</h3><ul>${rows.map((r) => `<li data-q="${esc(r.q.id)}" class="${r.done ? 'erledigt' : ''}${neu.has(r.q.id) ? ' neu' : ''}"><b>${esc(r.q.titel)}</b>${r.done ? `✓ ${esc(r.q.erledigt)}` : esc(r.prog || r.q.text)}</li>`).join('')}</ul>`;
      doneBefore = new Set(rows.filter((r) => r.done).map((r) => r.q.id));
    }
    place();
  }
  const onResize = () => place();
  addEventListener('resize', onResize);
  refresh();
  return { el, refresh, setStatus(id, st) { if (id && st) { status[id] = st; refresh(); } }, get doneIds() { return doneBefore ? [...doneBefore] : []; }, destroy() { removeEventListener('resize', onResize); el.remove(); } };
}
