# Übergabe Shiva · Iteration 1 / V4 · Dialoge, Aufträge, HUD, Spielhilfe

Stand 10.12.2026 (Europe/Berlin). Basis `c14fbd7` (V3.2), lokales Git in `/workspace/universal-iter1-shiva`. **Nichts gepusht, kein Deploy.**
Nicht geändert: `src/main.js`, Bundle `main.js`, `src/world/**`, `src/tech/*` außer `howto.js`-Texten, Speicherformate. Keine neuen localStorage-Schlüssel.

## Für Toolbot / Ara zuerst
- **V4-Ablauf (Daten fertig, Einbau siehe `vorschlaege/V4-VERDRAHTUNG.md`):** Start Erde mit 300 Gold + 500 Holz (Holz = Platzhalter) → Mission `v4_handel` + `v4_jagd` → Wahl im Baum `v4-mission-erde`: **Erde** = `revealMapMarker: eric_hut` + Aktion `quest` (`v4_orden` aktiv) · **Antike** = Aktion `weltWandel` → Hook sendet `welt:wandel` (Toolbot baut die Karte um) → Antike-Aufträge `sammeln`, `markt`. Texte für Übergang/Marker/Ankunft in `data/v4.json`.
- **Feste Pfade:** Forum-Händler, Gelehrte, Tempelwächter und `v4-mission-erde`: jeder Knoten 2–3 Antworten, jede mit festem Ziel oder sauberem Ende, keine bedingten Antworten, keine Sackgassen (Prüfer + `v4-pfade.test.mjs`). Erde-Bezüge aus den Antike-Bäumen entfernt (→ `offen/altlast.json`). Erde-/Hütten-Bäume bleiben unverändert liegen.
- **treeIds der Bewohner = Dateinamen:** `bewohner-gelehrte-antike`, `bewohner-waechter-antike` (gleich wie `src/world/antike-npcs.js` @ `8ceb822`).
- **Verdrahtung `setOnTalk`:** `wireBewohner(bewohner, dialog)` aus `src/dialogues/index.js` (= `dialog.close(); dialog.setTree(getTree(n.treeId)); dialog.open();`). 2 Zeilen, siehe `vorschlaege/AP11-VERDRAHTUNG.md`.
- **Orts-IDs** in `data/orte.json`: forum, brunnen, saeulenhalle, tempel, altar, rundtempel, wohnviertel, tor (`place:enter` mit `first` → Hinweis nur bei `first`).
- **Figurwahl (nur Daten, UI baut Ara AP3.2):** `data/character-select.json`, Schlüssel bleibt `universal-character-1`. Fünf Figuren, alle `enabled: true`: `doris` Doris, `robinhood` Robin Hood, `magiceric` Magic Eric, `christine` Christine Fee, `siva` Siva (schwarzes Business-Hemd, schwarze Hose; Spielrolle Handel/Verhandeln, sonst keine Angaben zur Person). Kein „Holy C.“.
- **ID `christine`** (statt `holyc`): Erde-Händler-Varianten `holyc` → `christine`; `chakras.js` kennt `christine` zusätzlich zu `christinefee` (gleiche Elemente, nur Daten).

## Dateien
| Datei | Inhalt |
|---|---|
| `src/dialogues/data/haendler-forum-antike.json` | Forum-Händler (13 Knoten, feste Pfade), Aufträge-Route |
| `src/dialogues/data/bewohner-gelehrte-antike.json`, `bewohner-waechter-antike.json` | Antike-Bewohner (11 / 8 Knoten, feste Pfade) |
| `src/dialogues/data/haendler-erde.json`, `wolf-wald.json`, `eric-huette.json` | Erde-Bäume migriert (ohne E4-Zweige, ohne „Holy C.“-Namen) |
| `src/dialogues/data/v4.json`, `v4-mission-erde.json` | V4: Startwerte, Mission, Wahl, Übergangs-/Marker-/Ankunftstext; Händler-Baum der Mission (13 Knoten) |
| `src/dialogues/data/quests.json`, `shrines.json`, `orte.json`, `global-flags.json`, `character-select.json` | Aufträge (Erde V4 + Antike), Schreintexte (alle 5 Codes + `anderer_schrein`), Orte, globale Flags, Figurwahl-Texte |
| `src/dialogues/index.js` | TREES, getTree, QUESTS, SHRINES, ORTE, CHARACTER_SELECT, selectableCharacters, shrineText, shrineCode, placeHint, wireBewohner |
| `src/dialogues/OFFEN.md`, `src/dialogues/offen/*.json` | Platzhalter-Liste, Altlast, Vorschlag E9 (nicht geladen) |
| `src/dialog/forum-tree.js`, `trader-dialog.js`, `wolf-dialog.js`, `eric-hut-dialog.js` | nur noch Re-Export der JSON (gleiche Exportnamen) |
| `src/tech/howto.js` | Spielhilfe deutsch (Erde/Antike, Maus zuerst, Touch zweite Zeile) |
| `src/ui/hud.css`, `chakra-hud.js`, `quest-hud.js`, `dialog-feedback.js`, `hud-bridge.js` | Chakra-Leiste (7 Punkte, n/7), Auftragsliste (wechselt bei `welt:wandel` auf Antike; manuelle Aufträge nach `quest:update`), HUD tritt im Gespräch zurück. **Nur DOM** |
| `vorschlaege/main.js.patch`, `antike.js.patch`, `dialog.css.patch`, `AP11-VERDRAHTUNG.md`, `V4-VERDRAHTUNG.md` | Einbau für Ara (HUD, Events, Schließen-Knopf 44 px auf Touch, Bewohner) |
| `shiva-tools/*` | Migration, Prüfer `check-dialogues.mjs`, Vorschau-Bau, Tests (Desktop, Mobil, AP1.1-Integration) |
| `screenshots/01–04` Desktop, `05–06` Mobil 390×844, `raw/` Querformat/iPhone/Erde | |

## Ereignisse
Hört (`kit.events`): `dialog:open`, `dialog:close`, `place:enter`, `shrine:activate`, `chakra:unlock`, `chakra:denied`, `quest:update`, `res:change`, `trade:done`, `world:enter`, `welt:wandel` + 1-s-Abgleich mit Spielstand. **Sendet nichts.** Die Sender stehen in `vorschlaege/main.js.patch` und `V4-VERDRAHTUNG.md` (Hooks `weltWandel` → `welt:wandel`, `quest` → `quest:update`).

## Platzhalter
Alle in `src/dialogues/OFFEN.md` (E1–E9, Chakra-Design, Ordensblick, E4-Bonus (gestrichen), Ersatznamen, Stärken, **V4 Start-Holz 500**, V4 Orden-Ort, Schwert nur Text, Siva Elemente/Chakren). In `data/*.json` steht **kein** `[OFFEN]` mehr (alle fünf Figuren sind freigegeben).

## Tests (10.12.2026, Rechner unter Last 15–35 auf 8 Kernen)
- `scripts/check.sh`: grün (20 OK). `run-tests.sh` auf nur-shiva, mit-vorschlag, mit-ap11: ALLE PRÜFUNGEN GRÜN.
- `check-dialogues.mjs`: 13 Dateien, 0 Fehler, 5 Warnungen (nur Erde-Altbäume wie c14fbd7). Neu: Prüfung „feste Pfade“, Negativtest rot bestätigt.
- `v4-pfade.test.mjs` (ohne Browser): **15 OK / 0 FEHL** – alle Pfade enden sauber, Wahl erst nach Mission, Antike → `weltWandel`, Erde → Marker + `v4_orden`. Lead `probe/tree-check.mjs`: 0 Probleme.
- `ap11-integration.test.cjs` (AP1.1 + meine Bäume): **15 OK / 0 FEHL** – beide Bewohner öffnen den richtigen Baum, Eingabe gesperrt, Esc gibt frei.
- `mobile.test.cjs`: **100 OK / 0 FEHL** (siehe unten).
- `antike.test.js` (Prime) auf nur-shiva: **95 OK / 0 FEHL** (Lead-Basis 94/1). Unter Volllast anderer Bots scheitern Basis und meine Variante gleich (Bildrate).
- `it1-shiva.test.cjs` (Desktop + iPhone, Budget, Screenshots 01–04): **47 OK / 0 FEHL** (inkl. V4-Aufträge Erde, `quest:update` Orden, `welt:wandel` → Antike-Aufträge).

## Mobil (390×844, 360×740, 430×932 hoch; 844×390, 740×360 quer; Touch, Joystick-Modus)
- Antworten ≥ 44 px (hoch 48, quer 44), alle im Bild, 2–3 sichtbar, kein waagerechter Überlauf, Antworten scrollen nicht.
- Schrift: Dialogtext/Antworten 15–16 px, Sprecher 13 px, HUD ≥ 11 px.
- Schließen-Knopf heute 40×40 → mit `vorschlaege/dialog.css.patch` 44×44 (Ara).
- HUD überdeckt weder Joystick (unten links), Aktionsknöpfe (unten rechts), Minikarte noch Vorrat – geprüft mit eingeklappten und aufgeklappten Aufträgen. Am Handy startet der Vorrat eingeklappt, die Auftragsliste klappt mit ein (wie V3.2).
- Kein Seitenüberlauf, HUD ganz im Bild, HUD tritt im Gespräch zurück.
- Figurwahl-Texte: Tagline ≤ 45 Zeichen, Beschreibung ≤ 163 Zeichen, Stärken ≤ 44 Zeichen, UI-Wörter ≤ 15 Zeichen (Hinweise ≤ 54).

## Budget (renderer.info, Blickpunkt wie `antike.test.js`)
| Messung | Basis c14fbd7 | mit Shiva-HUD |
|---|---|---|
| Desktop, Magic Eric | 132 558 / 56 | 132 558 / 56 |
| Desktop, Robin Hood | 133 982 / **69** | 133 982 / 69 |
| Lite (iPhone, ohne Figur) | 40 820 / 36 | 40 820 / 36 |
HUD = **+0 Draw-Calls, +0 Dreiecke**. Die 69 mit Robin Hood (> 67) sind schon in der Basis (Ara/Toolbot), nicht durch mich.

## Bekannte Punkte / Konflikte
1. Auftrag wollte `[OFFEN]` in Daten, Lead-Prüfer verbietet es → Platzhalter in `OFFEN.md`.
2. Antike-Spielhilfe bleibt englisch, bis Ara `main.js.patch` übernimmt; `ui.js` Zeile 64 `aria-label="How to play"` (Ara).
3. `index.html` (Ara): Figurwahl-Karte und `og:description` nennen noch „Holy C.“; `dialog.js` `FIGURE_NAMES.holyc` = „Holy C.“ (meine Texte nutzen kein `{figur}` mehr).
4. Prime: `v2.test.js` erwartet englische Hilfe; `antike.test.js` Zeile 85 erwartet `.ug-res [data-q]` (entfällt mit `antike.js.patch`). Tests anpassen.
5. Nicht im Lead-Schema: `orte.json`, `character-select.json`, Schreintext `anderer_schrein`.
6. Gruß-/Rückweg-Knoten (Erde) im Forum-Händler für V4 ausgebaut (`offen/altlast.json`); Flags `heardAntike`/`grussAusgerichtet` bleiben nur in `global-flags.json`.
7. E4-Zweige nicht migriert; E4 ist laut Robin (10.12.2026) gestrichen.
8. Auftrag nannte einen Hafen – gibt es im Spiel nicht, kein Text dazu.
9. Tempelwächter steht laut Toolbot am Forum-Nordausgang, nicht im Rundtempel; Text verweist „nordöstlich“ zum Rundtempel.
10. **„Siva“** steht nicht in `tests/blocked-lists.js` `releasedNames` (nicht meine Datei) → mein Prüfer nimmt Siva per Robin-Freigabe 10.12. zusätzlich an; Prime ergänzt die Liste. `chakras.js` ohne `siva` → Schrein „hält noch nichts bereit“. Doris-Text nur aus `chakras.js`.
11. Kanonische IDs im Lead-Paket nennen `christinefee`; Robin/Ara: künftig `christine`. Bäume haben beide Varianten, bis Ara umbenennt.
12. `chakras.unlockAtShrine` liefert nur `reason`; `shrineCode()` leitet den Code ab, bis Ara `code` ergänzt.
13. V4-Einbau fehlt noch (Ara/Toolbot): Startwerte, Baum `v4-mission-erde` am Händler, Hooks `weltWandel`/`quest`, Orden erreicht → `quest:update done`. Manuelle Aufträge sind ohne Spielstand-Feld nur pro Sitzung sichtbar.
14. `index.html`/`main.js` V3.2 zeigen noch „Holy C.“ und den alten Figurensatz (Ara, AP3.2).
