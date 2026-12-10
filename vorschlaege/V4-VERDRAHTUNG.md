# V4 · Einbau der Daten (Vorschlag für Ara/Toolbot, nichts davon in main.js geändert)

Daten: `src/dialogues/data/v4.json` (Start, Mission, Wahl, Texte), `v4-mission-erde.json` (Baum `v4-mission-erde`), `quests.json` (`v4_handel`, `v4_jagd`, `v4_orden`; Antike: `sammeln`, `markt`).
Zugriff: `import { V4, getTree } from './dialogues/index.js'`.

1. **Start (neuer Spielstand Erde):** `res.gold = V4.start.gold` (300), `res.holz = V4.start.holz` (500 = Platzhalter, OFFEN.md). Gleicher Speicher-Schlüssel, kein neuer.
2. **Händler Erde:** in V4 den Baum `v4-mission-erde` statt `haendler-erde` öffnen (`dialog.setTree(getTree('v4-mission-erde'))`). Route nach Spielstand: `trades ≥ 1`, `total.fell ≥ 1`.
3. **Dialog-Hooks** in `createDialog({ hooks })` der Erde ergänzen:
```js
weltWandel: () => kit.events.emit('welt:wandel', { von: 'erde', nach: 'antike', quelle: 'dialog' }),
quest: (e) => kit.events.emit('quest:update', { id: e.id, status: e.status }),   // Orden: { id:'v4_orden', status:'aktiv' }
```
   `revealMapMarker: 'eric_hut'` gibt es schon (orden-wald.js). Ist der Orden erreicht: `quest:update { id:'v4_orden', status:'done' }`.
4. **Übergang:** bei `welt:wandel` `V4.texte.uebergang_titel/uebergang_text` zeigen, nach dem Umbau `V4.texte.ankunft_antike` als Toast. Die HUD-Brücke wechselt bei `welt:wandel` selbst auf die Antike-Aufträge.
5. Manuelle Aufträge (`v4_orden`) zeigt das HUD erst nach `quest:update` (nur Sitzung). Dauerhaft: Ara setzt `state.done.v4_orden` im bestehenden Spielstand.
