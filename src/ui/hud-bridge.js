// HUD-Brücke (Shiva, Iteration 1): Ereignisse aus kit.events (3.2, Schema bereich:aktion) -> HUD.
// Sendet selbst keine Ereignisse. Kein eigener Speicher: alles wird aus Spielstand und chakras.js abgeleitet.
// Einbau (nur Ara, src/main.js): mountHud(kit, { world: WORLD, chakras, figure: chakraFigure, state: () => game.state() })
import css from './hud.css';
import { createChakraHud } from './chakra-hud.js';
import { createQuestHud } from './quest-hud.js';
import { createDialogFeedback } from './dialog-feedback.js';
import { questsFor, shrineText, placeHint, QUESTS } from '../dialogues/index.js';

/** Ereignisse, auf die die Brücke hört (neu) und alte Namen, die nur ein Auffrischen auslösen. */
export const HUD_EVENTS = ['place:enter', 'dialog:open', 'dialog:close', 'shrine:activate', 'chakra:unlock', 'chakra:denied', 'quest:update', 'res:change', 'trade:done', 'world:enter', 'welt:wandel', 'reise:ankunft'];
const LEGACY_REFRESH = ['shrine', 'antikeQuest', 'wood', 'loot'];

/**
 * @param {object} kit  Game-Kit (kit.events mit on/emit, optional off; kit.toast)
 * @param {{ world: 'erde'|'antike', chakras: object, figure: () => string, state: () => object,
 *   root?: HTMLElement, questToast?: boolean, poll?: number }} o
 *   questToast: bei quest:update status 'done' Toast „Auftrag erfüllt: …“ zeigen (Standard true; antike.js-Toast dann weglassen)
 */
export function mountHud(kit, o) {
  const doc = (o.root && o.root.ownerDocument) || document;
  if (!doc.getElementById('uhud-css')) { const st = doc.createElement('style'); st.id = 'uhud-css'; st.textContent = css; doc.head.appendChild(st); }
  const toast = (t, ms = 3200) => { if (t && kit.toast) kit.toast(t, ms); };
  const chakraName = (id) => { const c = (o.chakras.CHAKRAS || []).find((x) => x.id === id); return c ? c.name : ''; };
  const chakraHud = createChakraHud({ chakras: o.chakras, figure: o.figure, root: o.root });
  let world = o.world;
  const makeQuests = () => { const q = o.quests ? o.quests(world) : questsFor(world); return q.length ? createQuestHud({ quests: q, state: o.state, root: o.root }) : null; };
  let questHud = makeQuests();
  const seen = {}; // zuletzt gemeldeter Stand je Auftrag (quest:update), damit er beim Wechsel der Liste (Wandel, Reise) erhalten bleibt
  const replay = () => { if (questHud) for (const [id, st] of Object.entries(seen)) questHud.setStatus(id, st); };
  const feedback = createDialogFeedback({ root: o.root });
  let lastShrine = 0;
  const refresh = () => { chakraHud.refresh(); if (questHud) questHud.refresh(); };

  const H = {
    'place:enter': (p = {}) => { if (p.first && (!p.world || p.world === world)) toast(placeHint(p.id), 2800); if (questHud) questHud.refresh(); },
    'dialog:open': (p) => feedback.open(p),
    'dialog:close': () => feedback.close(),
    'shrine:activate': (p = {}) => {
      lastShrine = Date.now();
      const r = p.result || {};
      toast(shrineText(p.id, r, o.chakras).text, 3600);
      chakraHud.refresh(r.ok ? (r.chakraId || (r.chakra && r.chakra.id)) : undefined);
      if (questHud) questHud.refresh();
    },
    'chakra:unlock': (p = {}) => {
      chakraHud.pulse(p.chakraId);
      if (p.via && p.via !== 'shrine' && Date.now() - lastShrine > 400) toast(`Dein ${chakraName(p.chakraId)}-Chakra ist jetzt offen.`, 3200);
    },
    'chakra:denied': () => { chakraHud.refresh(); },
    'quest:update': (p = {}) => {
      if (p.id && p.status) seen[p.id] = p.status;
      if (questHud && p.id && p.status) questHud.setStatus(p.id, p.status);
      if (questHud) questHud.refresh();
      if (p.status === 'done' && o.questToast !== false) { const q = QUESTS.find((x) => x.id === p.id); if (q) toast(`Auftrag erfüllt: ${q.erledigt}`, 3000); }
    },
    'res:change': () => questHud && questHud.refresh(),
    'trade:done': () => questHud && questHud.refresh(),
    'world:enter': refresh,
    // V4: dieselbe Karte wird zur Antike (Toolbot). Auftragsliste wechselt auf die Antike-Aufträge.
    'welt:wandel': (p = {}) => { const nach = p.ziel || p.nach || p.to || 'antike'; if (nach === world) return; world = nach; if (questHud) questHud.destroy(); questHud = makeQuests(); replay(); refresh(); },
    // V5: Reise Erde <-> alte Antike-Welt (Toolbot): nach der Ankunft zeigt die Auftragsliste die Aufträge der Welt, in der man steht.
    // Zurück auf der Erde zählt die Karte (karte:'antike' = bereits gewandelte Erde).
    'reise:ankunft': (p = {}) => { const nach = p.welt === 'erde' ? (p.karte === 'antike' ? 'antike' : 'erde') : p.welt; if (!nach || nach === world) return; world = nach; if (questHud) questHud.destroy(); questHud = makeQuests(); replay(); refresh(); },
  };
  const subs = [];
  const on = (name, fn) => { if (kit.events && kit.events.on) { kit.events.on(name, fn); subs.push([name, fn]); } };
  for (const [k, fn] of Object.entries(H)) on(k, fn);
  for (const k of LEGACY_REFRESH) on(k, refresh);
  // Rückfall: leise alle 1 s abgleichen (nur DOM-Änderung, wenn sich der Stand geändert hat)
  const timer = setInterval(refresh, o.poll || 1000);
  refresh();
  return {
    chakraHud, get questHud() { return questHud; }, get world() { return world; }, feedback, refresh, events: HUD_EVENTS,
    destroy() {
      clearInterval(timer);
      if (kit.events && kit.events.off) for (const [n, f] of subs) kit.events.off(n, f);
      chakraHud.destroy(); questHud && questHud.destroy(); feedback.destroy();
    },
  };
}
export default mountHud;
