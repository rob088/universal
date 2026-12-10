# Übergabe V5 · Erde-Auftrag mit drei Schritten (Ara)

Basis: `719b30e` (Branch `v5`). Nur lokal, nichts gepusht.

## Regel (Robin, über Prime)
Der Wandel der Erde kommt nach drei Schritten:
1. 1 Handel mit dem Händler
2. 1 Baum gefällt bzw. Holz gesammelt
3. 1 Trainingspfeil geschossen (jeder Pfeilschuss zählt, ein Treffer ist nicht nötig)

Erst danach erscheint die Wahl „Auf der Erde bleiben“ / „In die Antike gehen“.

## Ereignisse
| Schritt | Ereignis | Quelle |
|---|---|---|
| Handel | `trade` | Händler-Tausch (Kauf oder Verkauf), `src/tech/game.js` |
| Holz | `holz:gesammelt` (neu) `{ n, baum }` | Baum-Interaktion „Holz sammeln“ (Interaktionstaste) und Axt-Schlag, `src/tech/game.js`. Oliven nach dem Wandel senden nur `olive`. |
| Trainingspfeil | `bow` (Pfeil abgeschossen) oder `jagd:treffer` | `src/v4/weapons.js`, `src/tech/index.js`, Hirsch |

`animalHit` zählt nicht mehr (Schwert-Kill). `welt:wandel { ziel }` ist unverändert.

## Spielstand
Fortschritt liegt im vorhandenen Auftragsobjekt `m` des Spielstands `universal-v4-save-1`: `{ trade, hit, holz, choice }`.
`m.hit` ist jetzt der Pfeil-Schritt. `m.holz` ist neu im selben Objekt. Kein neuer Speicherschlüssel.
Alte V4-Stände mit Handel + Treffer, aber ohne Wahl, brauchen noch den Holz-Schritt.

## Auftragsliste (HUD)
Erde zeigt: `v4_handel`, `v5_holz`, `v5_pfeil` (plus `v4_orden` nach der Wahl Erde). Die Liste ist in `src/v4/mission-texts.js` (`ERDE_SCHRITTE`) überschrieben, `src/dialogues/data/quests.json` bleibt unverändert.
Fortschritt je Schritt über `path` (`m.trade`, `m.holz`, `m.hit`), Anzeige in `src/ui/quest-hud.js`.
Bei jedem Schritt: `quest:update { id, status: 'done' }`. Wenn alle drei fertig sind: `quest:update { id: 'v5_wandel', status: 'aktiv' }`.

## Händler-Gespräch (Shiva)
Der Baum `v4-mission-erde.json` prüft noch „trades + total.fell“. Damit er die Wahl erst nach allen drei Schritten anbietet, liefert `v4dialogState()` in `src/main.js` `total.fell = 1` nur, wenn Holz und Trainingspfeil erledigt sind.
Offen für Shiva: Die Texte im Baum sagen noch „erlege ein Tier“.

## Tests
- Neu: `node tests/v5mission/mission-3-schritte.test.mjs` → 24 OK / 0 FEHL
- `scripts/check.sh` grün, `shiva-tools/v4-pfade.test.mjs` 15/0, `shiva-tools/check-dialogues.mjs` 0 Fehler
- `tests/negative.test.js`: 1 von 26 rot („Namenslisten: genau 5 freigegeben“), schon bei `719b30e` rot
- `tests/antikeplus/tiere-land.test.mjs`: läuft nicht, Paket `three` fehlt (schon bei `719b30e`)
- Browser `tests/playwright/v4-flow.test.js` (Desktop): rot sind „Tier fällt einfach um“ und „Wahl B“ samt Folgeprüfungen, genauso bei `719b30e`. Wahl B setzt einen Stand mit `trade + hit` ohne `holz`, dort fehlt jetzt absichtlich der Holz-Schritt.

## Weißes Ross auf der Erde (eigener Commit)

- Datei: `src/v4/ross.js` (neu). Einbau nur auf der Erde-Karte in `src/main.js` (`WORLD === 'erde'`). Schiffs- und Reisecode ist nicht angefasst.
- Platz: 6 m vor der Figur am Start, `(0, 22)`, auf Land (Start `(0, 28)`, See um `(45, 40)`). Ist der Platz belegt, nimmt das Ross einen Nachbarplatz, immer auf Land.
- Bedienung: vorhandene Interaktionstaste E. Hinweis „E – Aufsitzen“ bzw. „E – Absteigen“ (die Taste setzt das Hinweis-Element davor).
- Tempo beritten: Gehen 7,4 statt 4,6, Laufen 14,5 statt 8,5 (wie beim Begleiter-Pferd). Kamera und Steuerung bleiben unverändert.
- Ereignisse auf `kit.events`: `ross:aufgesessen { x, z }` und `ross:abgesessen { x, z }`.
- Kein Name. Das Ross geht nicht ins Wasser: Beritten wird eine Bewegung ins Wasser auf den letzten Landpunkt zurückgenommen (Land-Prüfung `istLand` aus `src/world/antike-wandel.js`, nur gelesen).
- Das Begleiter-Pferd (Taste R) und das Ross kann man nicht gleichzeitig reiten.
- Modell: selbst gebaut aus Three.js-Grundformen, zu einem Netz mit Eckenfarben verschmolzen, weißes Fell. Keine fremden Dateien.
- Test: `node tests/v5ross/ross.test.mjs` → 19 OK / 0 FEHL. Testzugriff im Browser mit `?test=1`: `window.__uv4v.ross`.

## Simon in der Figurwahl (eigener Commit)

- Passt zu Shivas Commit `7723a6e` (Branch `v5-story`, `/workspace/universal-v5-shiva`), der Simon in `src/dialogues/data/character-select.json` einträgt (`id: simon`, Name „Simon“, Titel „Freund des Wassers“). Dieser Commit ist nicht gemergt, und `character-select.json` ist hier nicht geändert.
- `src/v4/figure-ids.js`: `CANON` enthält jetzt `simon`, `NAMES.simon = 'Simon'`. Damit bleibt eine gespeicherte Figur „simon“ nach dem Neuladen erhalten (`canonical`).
- `src/v4/character-texts.js`: Karte `simon`: Name „Simon“, Rolle „Freund des Wassers“, Text „Simon ist der Freund des Wassers.“, Zusatz „Element Wasser“.
- `src/v4/character.js`: Porträt als eigene SVG-Zeichnung im Stil der anderen Karten (Wasser, Steg-Pfahl, blaue Kleidung). Raster der Karten von 5 auf 6 Spalten (Desktop). Spielfigur Simon: vorhandene Wanderkleidung (CC0), blau eingefärbt, keine Waffe.
- Gefährten-Regel (Spieler Simon → Simon nicht als Gefährte) liegt in Shivas Dialogdaten. Hier nicht geändert.
- Test: `node tests/v5simon/simon-figurwahl.test.mjs` → 8 OK / 0 FEHL. Browser: Figurwahl zeigt 6 Karten, Simon lässt sich wählen, gespeichert als `simon`.
- Bekannt: `tests/playwright/v4-select.test.js` erwartet „fünf Figuren“ und wird mit sechs rot.
