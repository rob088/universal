// Lader für alle Dialog-Daten (Shiva, Iteration 1). Reine Daten, kein DOM.
// esbuild bündelt die JSON-Dateien direkt (kein Schritt in build.sh nötig).
import haendlerForum from './data/haendler-forum-antike.json' with { type: 'json' };
import haendlerErde from './data/haendler-erde.json' with { type: 'json' };
import wolfWald from './data/wolf-wald.json' with { type: 'json' };
import ericHuette from './data/eric-huette.json' with { type: 'json' };
import waechter from './data/bewohner-waechter-antike.json' with { type: 'json' };
import gelehrte from './data/bewohner-gelehrte-antike.json' with { type: 'json' };
import quests from './data/quests.json' with { type: 'json' };
import shrines from './data/shrines.json' with { type: 'json' };
import orte from './data/orte.json' with { type: 'json' };
import globalFlags from './data/global-flags.json' with { type: 'json' };
import characterSelect from './data/character-select.json' with { type: 'json' };
import v4Mission from './data/v4-mission-erde.json' with { type: 'json' };
import v4 from './data/v4.json' with { type: 'json' };
import v5 from './data/v5.json' with { type: 'json' };
import v5KapitaenErde from './data/v5-kapitaen-erde.json' with { type: 'json' };
import v5UeberfahrtAntike from './data/v5-ueberfahrt-antike.json' with { type: 'json' };
import v5AnkunftAntike from './data/v5-ankunft-antike.json' with { type: 'json' };
import v5KapitaenAntike from './data/v5-kapitaen-antike.json' with { type: 'json' };
import v5UeberfahrtErde from './data/v5-ueberfahrt-erde.json' with { type: 'json' };
import v5AnkunftErde from './data/v5-ankunft-erde.json' with { type: 'json' };
import v5Sokrates from './data/v5-sokrates.json' with { type: 'json' };
import v5GeistTempel from './data/v5-geist-tempel.json' with { type: 'json' };
import v5GeistStoa from './data/v5-geist-stoa.json' with { type: 'json' };
import v5RolleAgora from './data/v5-rolle-agora.json' with { type: 'json' };
import v5Ross from './data/v5-ross.json' with { type: 'json' };
import v5SchatzInsel1 from './data/v5-schatz-insel_1.json' with { type: 'json' };
import v5SchatzInsel2 from './data/v5-schatz-insel_2.json' with { type: 'json' };
// V6: Sokrates auf der Akropolis, Diskussion als leerer Haken (Wortlaut offen, Shiva oder Robin)
import sokratesV6 from './sokrates.json' with { type: 'json' };

/** Alle Bäume nach Baum-ID (= Schlüssel im Speicher 'universal-dialog', nie ändern). */
export const TREES = Object.freeze({
  [haendlerForum.id]: haendlerForum,
  [haendlerErde.id]: haendlerErde,
  [wolfWald.id]: wolfWald,
  [ericHuette.id]: ericHuette,
  [waechter.id]: waechter,
  [gelehrte.id]: gelehrte,
  [v4Mission.id]: v4Mission,
  [v5KapitaenErde.id]: v5KapitaenErde,
  [v5UeberfahrtAntike.id]: v5UeberfahrtAntike,
  [v5AnkunftAntike.id]: v5AnkunftAntike,
  [v5KapitaenAntike.id]: v5KapitaenAntike,
  [v5UeberfahrtErde.id]: v5UeberfahrtErde,
  [v5AnkunftErde.id]: v5AnkunftErde,
  [v5Sokrates.id]: v5Sokrates,
  [v5GeistTempel.id]: v5GeistTempel,
  [v5GeistStoa.id]: v5GeistStoa,
  [v5RolleAgora.id]: v5RolleAgora,
  [v5Ross.id]: v5Ross,
  [v5SchatzInsel1.id]: v5SchatzInsel1,
  [v5SchatzInsel2.id]: v5SchatzInsel2,
  [sokratesV6.id]: sokratesV6,
});
/** V4: Startwerte, erste Mission, Wahl Erde/Antike, Übergangs- und Marker-Texte. Start-Holz 500 = Platzhalter (OFFEN.md). */
export const V4 = v4;
export const getTree = (id) => TREES[id] || null;
/**
 * V5: Geschichte der Überfahrt (Kapitän als Rolle, Gefährten Doris, Robin Hood, Christine Fee, Siva). Reine Daten.
 * V5.baum(ziel, phase): ziel 'antike' | 'erde' = wohin die Fahrt geht; phase 'hafen' (Kapitän am Abfahrts-Anleger) | 'reise' (an Bord) | 'ankunft' (nach der Landung).
 */
const v5nach = (x) => (x === 'erde' ? 'erde' : x === 'antike' ? 'antike' : null);
export const V5 = Object.freeze({
  ...v5,
  /** Baum nach Ziel/Welt und Phase. param = ziel aus dem Dialog-Effekt, nach aus reise:start, welt aus reise:ankunft. */
  baum: (param, phase) => getTree(((v5.ablauf || {})[v5nach(param)] || {})[phase]),
  /** Dialog-Aktion schiffReise { ziel } -> Nutzlast für reise:start { nach, von, quelle:'dialog' }. */
  reiseStart: (e = {}) => { const nach = v5nach(e.ziel) || v5nach(e.nach); return nach ? { nach, von: nach === 'antike' ? 'erde' : 'antike', quelle: 'dialog' } : null; },
  /**
   * Ankunft laut Ereignis reise:ankunft { welt }. Liefert den Ankunftsbaum, der geöffnet werden soll,
   * und die Aufträge, die dabei gemeldet werden (quest:update {id,status}). v5_ueberfahrt gilt mit der Ankunft in der Antike als erledigt.
   */
  ankunft: (p = {}) => {
    const welt = v5nach(p.welt);
    if (!welt) return null;
    const auftraege = welt === 'antike'
      ? [{ id: 'v5_ueberfahrt', status: 'done' }, { id: 'v5_ankunft', status: 'aktiv' }, { id: 'v5_rueckkehr', status: 'aktiv' }]
      : [{ id: 'v5_rueckkehr', status: 'done' }];
    return { welt, baum: getTree(v5.ablauf[welt].ankunft), auftraege };
  },
});
/**
 * V5 · Alte Antike-Welt (Agora): Aufträge aus Ereignissen der Mechanik (Toolbot). Reine Zuordnung, sendet nichts.
 * tempel:oben {ort:'hephaistos'} -> v5_tempel erledigt
 * geist:begegnet {id:'geist_tempel'|'geist_stoa'} -> visited.v5_geist_tempel / visited.v5_geist_stoa (beide -> v5_geister erledigt)
 * gold:gesammelt {menge, quelle} -> Bestand ändert die Mechanik; Auftrag v5_gold prüft res.gold bzw. res.muenzen
 * rolle:gewaehlt {rolle:'schueler'|'haendler'|'waechter'} -> v5_rolle erledigt, v5_rolle_<rolle> aktiv
 * ross:aufgesessen -> v5_ross erledigt (Pferd ohne Namen: das weiße Pferd)
 * schatz:gefunden {insel:'insel_1'|'insel_2',id,menge} -> v6_schatz_<insel> erledigt (V6, vorbereitet)
 * gold:gesammelt {menge, quelle:'schatz'} -> Bestand ändert die Mechanik, kein eigener Auftrag
 */
export const V5_STADT_BAEUME = Object.freeze({ sokrates: 'sokrates', geist_tempel: 'v5-geist-tempel', geist_stoa: 'v5-geist-stoa', rolle: 'v5-rolle-agora' });
export const V5_ROLLEN = Object.freeze(['schueler', 'haendler', 'waechter']);
export function v5StadtAuftraege(event, p = {}) {
  const done = (id) => ({ id, status: 'done' });
  if (event === 'tempel:oben') return p.ort && p.ort !== 'hephaistos' ? [] : [done('v5_tempel')];
  if (event === 'geist:begegnet') return ['geist_tempel', 'geist_stoa'].includes(p.id) ? [done('v5_' + p.id)] : [];
  if (event === 'ross:aufgesessen') return [done('v5_ross')];
  if (event === 'schatz:gefunden') return ['insel_1', 'insel_2'].includes(p.insel) ? [done('v6_schatz_' + p.insel)] : [];
  if (event === 'rolle:gewaehlt') {
    if (!V5_ROLLEN.includes(p.rolle)) return [];
    // Nur die gewählte Rolle ist aktiv. Die anderen Rollen-Aufträge werden pausiert (Fortschritt bleibt in visited.*), beim Zurückwechseln wieder aktiv.
    return [done('v5_rolle'), { id: 'v5_rolle_' + p.rolle, status: 'aktiv' },
      ...V5_ROLLEN.filter((r) => r !== p.rolle).map((r) => ({ id: 'v5_rolle_' + r, status: 'pausiert' }))];
  }
  return [];
}
export { quests as QUESTS, shrines as SHRINES, orte as ORTE };
/** Texte der Figurwahl (nur Daten; die Oberfläche baut Ara, AP3.2). Speicher bleibt 'universal-character-1'. */
export const CHARACTER_SELECT = characterSelect;
/** Wählbare Figuren der Figurwahl (enabled: true). */
export const selectableCharacters = () => characterSelect.figuren.filter((f) => f.enabled);
export const GLOBAL_FLAGS = Object.freeze([...(globalFlags.flags || [])]);

/** Aufträge einer Welt in Reihenfolge. */
export const questsFor = (welt) => quests.filter((q) => !q.welt || q.welt === welt);

/**
 * Ergebnis von chakras.unlockAtShrine in einen Code (3.2 chakra:denied) übersetzen.
 * Nimmt result.code, sobald Ara ihn liefert (A-3); bis dahin aus dem alten Freitext-reason abgeleitet.
 */
export function shrineCode(r) {
  if (!r) return 'kein_chakra_hier';
  if (r.ok) return 'erfolg';
  if (r.code) return r.code;
  const t = String(r.reason || '');
  if (/schon offen|alle Chakren dieser Figur sind offen/.test(t)) return 'schon_offen';
  if (/nächstes Chakra|vorheriges Chakra/.test(t)) return 'nicht_dran';
  if (/keine Chakren|keine Figur/.test(t)) return 'keine_chakren';
  if (/nicht für diese Figur/.test(t)) return 'nicht_fuer_figur';
  return 'kein_chakra_hier';
}

/**
 * Spielertext für einen Schrein (nie technischer Text).
 * @param {string} shrineId  'shrine_1' | 'shrine_2'
 * @param {object} r         Ergebnis aus unlockAtShrine ({ ok, chakraId?, chakra?, nextChakra?, code?, reason? })
 * @param {object|Function} [chakras]  chakras.js (CHAKRAS) oder Funktion Chakra-ID -> Anzeigename
 * Liegt das nächste Chakra laut chakras.js an einem anderen Schrein aus shrines.json, kommt der Text „anderer_schrein“.
 */
export function shrineText(shrineId, r, chakras) {
  const s = shrines[shrineId] || shrines.shrine_1;
  const list = (chakras && typeof chakras === 'object' && chakras.CHAKRAS) || [];
  const nameOf = typeof chakras === 'function' ? chakras : (id) => ((list.find((c) => c.id === id) || {}).name || '');
  let code = shrineCode(r);
  const cid = (r && (r.chakraId || (r.chakra && r.chakra.id) || r.nextChakra)) || '';
  const name = (r && r.chakra && r.chakra.name) || (cid ? nameOf(cid) : '');
  let key = code;
  if (code === 'nicht_dran' && cid && s.anderer_schrein) {
    const c = list.find((x) => x.id === cid);
    const ref = c && c.unlock && c.unlock.type === 'shrine' ? c.unlock.ref : null;
    if (ref && ref !== shrineId && shrines[ref]) key = 'anderer_schrein';
  }
  let t = s[key] || s[code] || s.kein_chakra_hier;
  // Ohne Chakra-Namen den Einschub weglassen, damit nie „{chakra}“ sichtbar wird
  if (!name) t = t.replace(/Dein \{chakra\}-Chakra/g, 'Ein Chakra').replace(/, \{chakra\},/g, '').replace(/\{chakra\}-?/g, '').replace(/\s{2,}/g, ' ');
  return { code, text: t.replace(/\{chakra\}/g, name), name: s.name };
}

/**
 * AP1.1-Bewohner (Toolbot, src/world/antike-npcs.js) mit der Dialog-Engine verbinden.
 * Wie in HANDOVER-AP11.md: bewohner.setOnTalk((n) => { dialog.close(); dialog.setTree(BAUM); dialog.open(); }).
 * Fehlt ein Baum zur treeId, bleibt das Modul beim eigenen dialog:open (Übergang).
 * @returns {boolean} true, wenn verdrahtet
 */
export function wireBewohner(bewohner, dialog) {
  if (!bewohner || typeof bewohner.setOnTalk !== 'function' || !dialog) return false;
  bewohner.setOnTalk((n) => {
    const tree = getTree(n && n.treeId);
    if (!tree) { console.warn(`Dialog: kein Baum für treeId "${n && n.treeId}"`); return; }
    dialog.close(); dialog.setTree(tree); dialog.open();
  });
  return true;
}

/** Hinweistext zu einem Ort (place:enter). */
export const placeHint = (id) => (orte[id] && orte[id].hinweis) || '';

export default { TREES, getTree, CHARACTER_SELECT, selectableCharacters, QUESTS: quests, SHRINES: shrines, ORTE: orte, GLOBAL_FLAGS, questsFor, shrineCode, shrineText, placeHint, wireBewohner, V4, V5 };
