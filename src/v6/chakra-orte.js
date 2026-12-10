// V6 · Chakra-Orte (Robin, 10.12.2026): sieben Orte in beiden Welten öffnen die sieben Chakren über einen festen Gesprächspfad.
// Erde: Dorf (Wurzel), Wald (Sakral), Aussichtspunkt (Solarplexus). Antike: erster und zweiter Schrein (Herz, Hals; bestehende Schreine),
// Forum (Stirn), Akropolis bei Sokrates (Krone). Fünf Orte baut dieses Modul, die zwei Schreine bleiben wie sie sind.
// Öffnen: Gesprächsbaum CHAKRA_BAUM (feste Zeilen), Effekt unlockChakra -> chakras.js -> Ereignis chakra:unlock.
import * as THREE from 'three';
import { createDialog } from '../dialog/dialog.js';

const NAMEN = { wurzel: 'Wurzel', sakral: 'Sakral', solarplexus: 'Solarplexus', herz: 'Herz', hals: 'Hals', stirn: 'Stirn', krone: 'Krone' };
export const ORTE = [
  { id: 'ort_dorf', welt: 'erde', chakra: 'wurzel', name: 'Chakra-Ort im Dorf', wo: (k) => { const V = k.terrain.zones.village; return { x: V.x - 9, z: V.z + 6 }; } },
  { id: 'ort_wald', welt: 'erde', chakra: 'sakral', name: 'Chakra-Ort im Wald', wo: (k) => { const F = k.terrain.zones.forest; return { x: F.x + 30, z: F.z + 25 }; } },
  { id: 'ort_aussicht', welt: 'erde', chakra: 'solarplexus', name: 'Chakra-Ort am Aussichtspunkt', wo: (k) => { const P = k.terrain.zones.viewpoint; return { x: P.x - 6, z: P.z - 6 }; } },
  { id: 'ort_rundtempel', welt: 'antike', chakra: 'stirn', name: 'Chakra-Ort am Forum', wo: (k) => { const m = k.map.markers.get('markt'); return m ? { x: m.x + 6, z: m.z + 6 } : null; } },
  { id: 'ort_akropolis', welt: 'antike', chakra: 'krone', name: 'Chakra-Ort auf der Akropolis', wo: () => ({ x: -71, z: 9.5 }) },
];

/** Fester Gesprächsbaum: je Ort fünf Knoten (bereit, offen, schon, nicht_dran, nicht_fuer_figur). Nur Deutsch. */
export const CHAKRA_BAUM = (() => {
  const nodes = {};
  for (const o of ORTE) {
    const N = NAMEN[o.chakra];
    nodes[o.id + '_bereit'] = { text: `Ein stiller Ort. Hier wacht dein ${N}-Chakra.`, options: [{ text: 'Chakra öffnen', next: o.id + '_offen', effects: [{ unlockChakra: o.chakra }] }, { text: 'Später', close: true }] };
    nodes[o.id + '_offen'] = { text: `Dein ${N}-Chakra ist jetzt offen. Deine Energie steigt.`, options: [{ text: 'Weiter', close: true }] };
    nodes[o.id + '_schon_offen'] = { text: `Dein ${N}-Chakra ist schon offen.`, options: [{ text: 'Weiter', close: true }] };
    nodes[o.id + '_nicht_dran'] = { text: `Hier wacht das ${N}-Chakra. Öffne zuerst die Chakren davor.`, options: [{ text: 'Weiter', close: true }] };
    nodes[o.id + '_nicht_fuer_figur'] = { text: `Dieser Ort bleibt still. Das ${N}-Chakra gehört nicht zu deinem Weg.`, options: [{ text: 'Weiter', close: true }] };
  }
  return { schema: 1, id: 'v6-chakra-orte', speaker: 'Chakra-Ort', world: 'beide', start: ORTE[0].id + '_bereit', nodes };
})();

export function createChakraOrte(kit, o) {
  const { chakras, figur } = o;
  const gebaut = new Set(); const api = { orte: new Map(), letzter: null };
  const dlg = createDialog({ tree: CHAKRA_BAUM, chakras, showWallet: false, storage: null, state: () => ({ figure: figur(), flags: {} }),
    onAction: (e) => { if (e.action === 'unlockChakra' && e.result && e.result.ok) kit.events.emit('chakra:unlock', { figure: figur(), chakraId: e.unlockChakra, via: 'ort', flags: e.result.flags }); },
    onOpen: () => { kit.input.enabled = false; kit.controller.stop(); kit.events.emit('dialog:open', { treeId: CHAKRA_BAUM.id, source: 'chakra-ort' }); },
    onClose: () => { kit.input.enabled = true; kit.events.emit('dialog:close', { treeId: CHAKRA_BAUM.id }); } });
  const geoStein = new THREE.CylinderGeometry(0.35, 0.45, 0.5, 6), geoSaeule = new THREE.CylinderGeometry(0.18, 0.18, 1.6, 8, 1, true);
  const matStein = new THREE.MeshLambertMaterial({ color: '#9a9184' });
  function bauen(welt, parent) {
    if (gebaut.has(welt)) return; gebaut.add(welt);
    for (const ort of ORTE.filter((x) => x.welt === welt)) {
      const p = ort.wo(kit); if (!p) continue;
      const c = (chakras.CHAKRAS.find((k) => k.id === ort.chakra) || {}).color || '#ffffff';
      const g = new THREE.Group(); g.name = 'v6-' + ort.id;
      // Steinkreis (ein Netz) + leuchtende Säule in der Chakra-Farbe
      const ring = new THREE.InstancedMesh(geoStein, matStein, 7);
      const m4 = new THREE.Matrix4(); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; m4.makeTranslation(Math.cos(a) * 1.6, 0.25, Math.sin(a) * 1.6); ring.setMatrixAt(i, m4); }
      const licht = new THREE.Mesh(geoSaeule, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })); licht.position.y = 0.8;
      g.add(ring, licht); g.position.set(p.x, kit.terrain.getHeightAt(p.x, p.z), p.z); parent.add(g);
      kit.controller.colliders.push({ x: p.x, z: p.z, r: 0.6 });
      const item = kit.interact.register({ id: 'v6-' + ort.id, type: 'npc', x: p.x, z: p.z, radius: 2.8, pickHeight: 1.2, label: () => ort.name, enabled: () => !dlg.isOpen,
        onInteract: () => oeffnen(ort.id) });
      kit.addMarker && kit.addMarker({ id: 'v6-' + ort.id, type: 'auftrag', label: ort.name, x: p.x, z: p.z });
      // Nur in der Nähe zeichnen
      const D2 = 60 * 60; let t = 0; kit.onUpdate((dt) => { t -= dt; if (t > 0) return; t = 0.3; const pp = kit.player.position; g.visible = (pp.x - p.x) ** 2 + (pp.z - p.z) ** 2 < D2; licht.material.opacity = chakras.isUnlocked(figur(), ort.chakra) ? 0.75 : 0.35; }, welt);
      api.orte.set(ort.id, { ...ort, ...p, group: g, item });
    }
  }
  /** Gespräch am Ort öffnen (fester Pfad je Ergebnis). */
  function oeffnen(ortId) {
    const r = chakras.unlockAtOrt(figur(), ortId, true); api.letzter = r;
    if (dlg.isOpen) dlg.close(); dlg.setTree(CHAKRA_BAUM); dlg.open(ortId + '_' + (r.code === 'bereit' ? 'bereit' : r.code));
    return r;
  }
  api.bauen = bauen; api.oeffnen = oeffnen; api.dialog = dlg;
  return api;
}
