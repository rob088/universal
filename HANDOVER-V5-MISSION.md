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
