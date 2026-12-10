# Übergabe Shiva · V5-Geschichte „Die Überfahrt“

Branch `v5-story`, Basis ist Aras `v5` mit Commit 719b30e. `tests/blocked-lists.js` bleibt wie in der Basis. Nur lokal, nichts gepusht, kein Deploy. `src/main.js`, Bundle `main.js`, `src/world/**`, `src/v4/**` sind **nicht** geändert. Keine neuen localStorage-Schlüssel, `noindex` unberührt.
Auftrag (Ara): Geschichte, die Erde und Antike verbindet: neuer Kapitän, drei Gefährten, Aufträge und Dialoge für Überfahrt und Ankunft, alles Deutsch, JSON für die vorhandene Dialog-Engine.

## Figuren (nur unsere vorhandenen Figuren)
Die früher vorgeschlagenen Namen für Kapitän, Gefährten und Schiff sind nicht freigegeben und vollständig entfernt.
| Rolle | Wer | Hinweis |
|---|---|---|
| Kapitän | **unbenannte Rolle „Kapitän“** (Sprecher „Kapitän“) | Steht an beiden Anlegern. Keine unserer Figuren übernimmt die Rolle, damit die gewählte Spielfigur nicht ihr eigenes Gegenüber ist. |
| Schiff | **„das Schiff“** (ohne Namen) | |
| Gefährten (3) | drei aus **Doris, Robin Hood, Christine Fee, Siva** | Alle aus `[doris, robinhood, christine, siva]` außer der gewählten Spielfigur. Ist die Spielfigur keine dieser vier (oder unbekannt), sind es Doris, Robin Hood und Christine Fee. |
| Simon | **„Freund des Wassers“** (so im bestehenden Code, `FIGURE_NAMES` in `src/dialog/dialog.js`; Händler sagt „Du riechst nach Fluss und Regen. Ein Freund des Wassers, was?“) | **Nicht** Teil der drei Gefährten. Ist immer am Hafen und an Bord dabei (Einwurf vor der Gefährten-Liste, ansprechbar). Ausnahme: Spielt der Spieler Simon, entfallen seine Einwürfe und Gespräche (Weiche `figure = simon`). Keine weitere Vorgeschichte erfunden. In der Figurwahl (`character-select.json`) als Dateneintrag ergänzt. |
Die Engine kennt die gewählte Figur (`state.figure`, von `main.js` übergeben). Darum wählt eine **Weiche** (`route` mit Bedingung `figure`) je Gespräch die passende Gefährten-Liste. Zusatzrollen: Doris = Späherin, Robin Hood = Jäger, Christine Fee = Heilerin, Siva = Händlerin (Sprecher z. B. „Doris · Späherin“). Simon spricht als „Simon · Freund des Wassers“. Magic Eric bleibt in der Figurwahl, hat aber keine Rolle in der neuen Geschichte.

## Dateien
| Datei | Inhalt |
|---|---|
| `src/dialogues/data/v5-kapitaen-erde.json` | Hafen am Dorf: der Kapitän; vor der Mission nur „noch nicht“, danach Abfahrt (Aktion `schiffReise` ziel `antike`) |
| `src/dialogues/data/v5-ueberfahrt-antike.json` | an Bord: Gefährten sprechen, Nebel, Ende kurz vor dem Auftauchen der Küste |
| `src/dialogues/data/v5-ankunft-antike.json` | Landung am Anleger, Verteilung der Gefährten, Rückfahrt-Auftrag aktiv |
| `src/dialogues/data/v5-kapitaen-antike.json` | Anleger Antike: der Kapitän, Heimfahrt (Aktion `schiffReise` ziel `erde`) |
| `src/dialogues/data/v5-ueberfahrt-erde.json` | Rückfahrt an Bord |
| `src/dialogues/data/v5-ankunft-erde.json` | Heimkehr am Hafen am Dorf |
| `src/dialogues/data/v5.json` | Personen, `ablauf` (Baum je Ziel und Phase), `ereignisse` (`reise:start`, `reise:ankunft`, `quest:update`), `aktion_dialog` (`schiffReise`), Zielwelt, Texte für Überblendung/Toasts/Beschriftung |
| `src/dialogues/data/quests.json` | + `v5_ueberfahrt`, `v5_ankunft`, `v5_rueckkehr`, Agora: `v5_sokrates`, `v5_geister`, `v5_tempel`, `v5_gold`, `v5_rolle`, `v5_rolle_schueler`, `v5_rolle_haendler`, `v5_rolle_waechter`, `v5_ross`, V6: `v6_schatz_insel_1`, `v6_schatz_insel_2` |
| `src/dialogues/data/v5-sokrates.json`, `v5-geist-tempel.json`, `v5-geist-stoa.json`, `v5-rolle-agora.json` | Agora: Sokrates (sokratisches Fragen, Aufgabe), Geist oben am Hephaistos-Tempel (Goldgabe), Geist an der Stoa, Rollenwahl |
| `src/dialogues/data/v5-ross.json` | Erde: ein Gefährte zeigt auf das weiße Pferd, Auftrag „Reite zum Hafen“ (`v5_ross`) |
| `src/dialogues/data/v5-schatz-insel_1.json`, `v5-schatz-insel_2.json` | V6 (vorbereitet): Truhen-Texte auf den Inseln, nur IDs, keine Inselnamen |
| `vorschlaege/v6-reise-inseln.json` | V6 (vorbereitet, `aktiv: false`): Ziele `insel_1`/`insel_2` über `reise:start {nach:'insel_<n>'}` / `reise:ankunft {welt:'insel_<n>'}` |
| `src/dialogues/index.js` | Registrierung der 13 V5-Bäume, Export `V5`, Helfer `V5.baum(ziel, phase)`, `V5.reiseStart(e)`, `V5.ankunft(p)`, `v5StadtAuftraege(event, p)` |
| `src/ui/quest-hud.js` | 2 kleine Änderungen, nur DOM-Anzeige (siehe unten) |
| `shiva-tools/check-dialogues.mjs` | Aktion `schiffReise`, Feld `ziel`, `v5.json`-Prüfung, V5-Bäume als feste Pfade |
| `shiva-tools/v5-story.test.mjs` | neue Prüfung ohne Browser (177 Prüfungen) |
| `vorschlaege/v5-story-main.js.patch` | Einbau-Vorschlag für Ara (`src/main.js`, `src/v4/mission-texts.js`); `git apply --check` ist grün |

Alle Bäume: feste Pfade (2–3 Antworten, keine bedingten Antworten, keine Sackgassen), Knotentext ≤ 200, Antwort ≤ 45 Zeichen, kurze Zeilen fürs Handy. Sprecherwechsel pro Knoten über `speaker`.

## Ablauf (Handlung)
Ziel der Fahrt ist die **alte Antike-Welt als eigener Ort** (bisher `?welt=antike`), nicht die gewandelte Erde-Karte. Die Stadt dort ist die **Agora**.
1. **Erde, Hafen am Dorf.** Vor der Mission (Handel + Tier) sagt der Kapitän „noch nicht“. Danach: Begrüßung, Ziel, Gefährten, „Leinen los!“.
2. **Überfahrt.** An Bord kann der Spieler die drei Gefährten fragen. Dann Nebelbank, Küste mit Säulen.
3. **Ankunft Antike.** Toolbot lädt die alte Antike-Welt und meldet `reise:ankunft { welt:'antike' }`. Darauf öffnet `v5-ankunft-antike`.
4. **Agora.** Sokrates, die Geister, der Hephaistos-Tempel und die Rollenwahl (siehe unten).
5. **Heimfahrt.** Kapitän am Anleger Antike → Aktion `schiffReise` ziel `erde` → Rückfahrt an Bord → `reise:ankunft { welt:'erde' }` → `v5-ankunft-erde`.

## Aufträge (HUD-Texte in `quests.json`)
| id | Welt | Titel | Aktiv / erledigt (nur bestehende Felder) |
|---|---|---|---|
| `v5_ueberfahrt` | erde, `manuell` | Über das Meer | aktiv: Begrüßung am Hafen (Dialog) · erledigt: `reise:ankunft {welt:'antike'}` |
| `v5_ankunft` | antike | Ankunft in der Antike | aktiv: `reise:ankunft {welt:'antike'}` · erledigt: Ankunftsbaum `v5-ankunft-antike` fertig gesprochen oder mit Esc beendet (`dialog:close`) |
| `v5_rueckkehr` | antike, `manuell` | Zurück zur Erde | aktiv: `reise:ankunft {welt:'antike'}` · erledigt: `reise:ankunft {welt:'erde'}` |
| `v5_sokrates` | antike, `manuell` | Mit Sokrates sprechen | erledigt: Gespräch erreicht die Aufgabe von Sokrates (Dialog) |
| `v5_geister` | antike, `manuell` | Die Geister der Agora | erledigt: `visited.v5_geist_stoa` und `visited.v5_geist_tempel` (Dialog oder `geist:begegnet`) |
| `v5_tempel` | antike, `manuell` | Oben am Hephaistos-Tempel | erledigt: `tempel:oben {ort:'hephaistos'}` |
| `v5_gold` | antike | Gold der Agora | erledigt: 20 Gold (`res.gold` bzw. `res.muenzen`) |
| `v5_rolle` | antike | Deine Rolle in der Stadt | erledigt: Rolle gewählt (`rolle:gewaehlt` oder Dialog) |
| `v5_rolle_schueler` | antike, `manuell` | Schüler des Sokrates | erledigt: `visited.v5_sokrates` |
| `v5_rolle_haendler` | antike, `manuell` | Händler an der Agora | erledigt: einmal am Markt gehandelt (`trades` ≥ 1) |
| `v5_rolle_waechter` | antike, `manuell` | Tempelwächter | erledigt: `visited.v5_tempel` und `visited.v5_geist_tempel` |
| `v5_ross` | erde, `manuell` | Reite zum Hafen | aktiv: Hinweis eines Gefährten auf das weiße Pferd (Baum `v5-ross`) · erledigt: `ross:aufgesessen` |
| `v6_schatz_insel_1` / `v6_schatz_insel_2` | V6, `manuell` | Schatz auf der ersten/zweiten Insel | erledigt: `schatz:gefunden {insel:'insel_<n>', id, menge}` oder Truhe im Baum `v5-schatz-insel_<n>` |
Alle Meldungen laufen über das **bestehende** Ereignis `quest:update {id, status:'aktiv'|'done'}`. Ein kleiner Hörer (Patch) schreibt in den **bestehenden** Spielstand: `visited.<id>` bei `done`, `visited.<id>_aktiv` bei `aktiv`. Das sind Einträge in `visited` (wie `visited.blick`, `visited.orden`), kein neuer Schlüssel. Die Dialoge der Ankunft enthalten selbst keine Auftrags-Effekte mehr, damit es nur eine Quelle gibt.
`quest-hud.js` (nur Anzeige): (a) manuelle Aufträge bleiben nach dem Neuladen sichtbar, wenn `visited.<id>_aktiv` im Spielstand steht (bisher nur pro Sitzung); (b) bei `v5_*` kein Fortschrittstext „Orte 0/1“, es steht der Auftragstext.

## Vertrag für Toolbot und Ara (Ereignisse und Aktionen)
Start: `reise:start { nach, von, quelle:'dialog' }` (aus der Dialog-Aktion `schiffReise`). Ankunft: `reise:ankunft { welt }`. Das Story-Paket sendet und hört auf kein anderes Start- oder Wandel-Ereignis; Ankunfts-Dialoge öffnen nur bei `reise:ankunft`.
1. **Dialog-Aktion** `{ action: 'schiffReise', ziel: 'antike' | 'erde' }` (nur Dialog-Seite; `v5-kapitaen-erde` ziel `antike`, `v5-kapitaen-antike` ziel `erde`).
2. **Hook** (Patch, beide Welten): `schiffReise: (e) => { const p = V5.reiseStart(e); if (p) kit.events.emit('reise:start', p); }` mit `p = { nach: ziel, von, quelle: 'dialog' }`.
3. **Ereignis `reise:start`** `{ nach, von, quelle:'dialog' }` → Toolbot: Schiff legt ab. Das Paket öffnet bei diesem Ereignis `V5.baum(p.nach, 'reise')`, solange kein Gespräch offen ist.
4. **Ereignis `reise:ankunft`** `{ welt: 'antike' | 'erde' }`, von Toolbot nach dem Laden der Zielwelt. Das Paket ruft `V5.ankunft(p)` auf, meldet die Aufträge (Tabelle oben) und öffnet `V5.baum(welt, 'ankunft')`.
   `dialog:close` mit `treeId === 'v5-ankunft-antike'` → `quest:update { id:'v5_ankunft', status:'done' }`.
5. **Kapitän ansprechbar** (Figur/Modell baut Toolbot): Erde `V5.baum('antike','hafen')`, alte Antike-Welt `V5.baum('erde','hafen')`. Beschriftung `V5.texte.interagieren_erde/antike`.
6. **Spielstand:** Gold, Holz, Felle und Figur laufen wie von Toolbot geplant mit. Die alte Antike-Welt hat einen eigenen Spielstand: bitte `visited.v5_*` mitnehmen.

### Alte Antike-Welt (Agora): neue Bäume und Ereignisse
Bäume (registriert in `src/dialogues/index.js`): `v5-sokrates`, `v5-geist-tempel` (Geist oben auf dem Tempel), `v5-geist-stoa` (Geist an der Stoa), `v5-rolle-agora`. Alle auf Deutsch, feste Pfade, kurze Zeilen. Sokrates ist eine historische Person; die Texte sind selbst geschrieben, keine Zitate.

Vorgeschlagene Ereignisse von Toolbot (Namen wie angekündigt). Zuordnung zu Aufträgen: `v5StadtAuftraege(event, p)` in `src/dialogues/index.js`; der Patch hängt sie an `quest:update`.
| Ereignis | Nutzlast | Wirkung |
|---|---|---|
| `tempel:oben` | `{ ort:'hephaistos' }` | `v5_tempel` erledigt (`visited.v5_tempel`) |
| `geist:begegnet` | `{ id:'geist_tempel' / 'geist_stoa' }` | `visited.v5_geist_tempel` bzw. `visited.v5_geist_stoa`; beide gesetzt → `v5_geister` erledigt |
| `gold:gesammelt` | `{ menge, quelle }` | Bestand ändert die Mechanik. `v5_gold` prüft `res.gold` (Erde) bzw. `res.muenzen` (alte Antike-Welt, dort heißt Gold „Münzen“) |
| `rolle:gewaehlt` | `{ rolle:'schueler' / 'haendler' / 'waechter' }` | `v5_rolle` erledigt, `v5_rolle_<rolle>` aktiv |
Die Dialoge setzen dieselben Einträge auch selbst über die bestehende Aktion `quest`, damit es ohne Ereignis funktioniert. Doppelte Meldungen sind harmlos (nur `visited.<id> = true`).
Geist-Dialoge öffnen, wenn der Spieler den Geist anspricht: `dialog.setTree(getTree('v5-geist-tempel'))` bzw. `'v5-geist-stoa'`. Sokrates: `'v5-sokrates'`, Rollenwahl: `'v5-rolle-agora'`.

**Gold:** Es gibt die bestehende Dialog-Aktion `barter` (`give`/`get` je Ressource, Hook in der Erde vorhanden). Der Geist oben am Tempel gibt einmalig 15 Gold (`{action:'barter', get:{gold:15}}`). Der Patch ergänzt den Hook `barter` auch im Antike-Dialog. In der alten Antike-Welt heißt der Bestand `res.muenzen`; dort muss der Hook `gold` auf `muenzen` abbilden (Toolbot/Ara). Keine neuen Speicherschlüssel.
**Rolle in der Stadt:** Wahl im Baum `v5-rolle-agora` (Schüler des Sokrates / Händler / Tempelwächter). Gespeichert über `quest:update` in `visited.v5_rolle` und `visited.v5_rolle_<rolle>`. Die **aktuelle** Rolle steht in `visited.v5_rolle_aktiv` (Wert `schueler` | `haendler` | `waechter`, gleicher Spielstand, kein neuer Schlüssel).

**Rollenwechsel (Entscheidung Ara):** Nur die gewählte Rolle hat aktive Aufträge. Die Aufträge der anderen Rollen sind **pausiert**: Sie verschwinden aus der Auftragsliste, ihr Fortschritt bleibt in `visited.*` erhalten. Wechselt der Spieler zurück, sind sie wieder da, mit Fortschritt.
- Meldung: `quest:update { id:'v5_rolle_<rolle>', status:'aktiv' }` für die gewählte Rolle, `status:'pausiert'` für die anderen beiden. So melden es der Dialog (`ok_<rolle>` in `v5-rolle-agora`) und `v5StadtAuftraege('rolle:gewaehlt', {rolle})`.
- Der `quest:update`-Hörer (Patch) setzt bei `aktiv` eines Rollen-Auftrags `visited.v5_rolle_aktiv`. `pausiert` ändert nichts am gespeicherten Fortschritt.
- Die Auftragsliste (`src/ui/quest-hud.js`, Funktion `questSichtbar`) zeigt einen Rollen-Auftrag (Feld `rolle` in `quests.json`) nur, wenn `visited.v5_rolle_aktiv` seine Rolle ist. Pausiert heißt also nur ausgeblendet.
- Der Start des Baums `v5-rolle-agora` zeigt den Stand der aktuellen Rolle (`stand_<rolle>`), Weiche über `path: {'visited.v5_rolle_aktiv': ...}`.
- Hinweis: `trades` (Händler-Rolle) ist ein gemeinsamer Zähler. Hat der Spieler schon früher gehandelt, gilt der Händler-Auftrag sofort als erledigt.

## Zusatzumfang (Ross, Hafen freiwillig, V6-Inseln)
- **Ross:** Baum `v5-ross` (Erde). Ein Gefährte (nicht die Spielfigur) zeigt auf „das weiße Pferd“ und sagt, dass es zum Hafen geht. Steuerung: nah herangehen und R drücken. Das Pferd hat keinen Namen. Ereignis `ross:aufgesessen` → `v5_ross` erledigt.
- **Hafen, Fahrt freiwillig:** Der Kapitän sagt, dass das Schiff bereit liegt, aber nur ablegt, wenn der Spieler will („Leinen los!“ / „Noch nicht.“). In V5 gibt es am Hafen nur das Ziel **Antike**.
- **V6-Inseln (vorbereitet, gesperrt):** `vorschlaege/v6-reise-inseln.json` mit `aktiv: false` und Zielen `insel_1`, `insel_2` (Start `reise:start {nach:'insel_<n>'}`, Ankunft `reise:ankunft {welt:'insel_<n>'}`). Kein Inselname, kein Ereignis `insel:ankunft`. Die V5-Dialoge bieten kein Inselziel an; Simon gibt am Hafen nur einen Hinweis auf weitere Inseln.
- **Schatz (V6):** Truhen-Bäume `v5-schatz-insel_1/2` (Sprecher „Truhe“): zu → öffnen → Gold nehmen → leer. Gold zählt über `gold:gesammelt {menge, quelle:'schatz'}` (Bestand ändert die Mechanik).
- Neue Zuordnung in `v5StadtAuftraege`: `ross:aufgesessen` → `v5_ross` erledigt; `schatz:gefunden {insel:'insel_1'|'insel_2'}` → `v6_schatz_<insel>` erledigt.

## Einbau (Ara)
`vorschlaege/v5-story-main.js.patch` (mit `git apply vorschlaege/v5-story-main.js.patch` im Repo-Hauptordner, geprüft auf 719b30e): Import `V5`, Hook `schiffReise` in beiden Welten (sendet `reise:start`), `quest:update`-Hörer für `visited`, Hörer auf `reise:start` (Reise-Baum) und `reise:ankunft` (Aufträge + Ankunftsbaum), Hörer auf `dialog:close` (v5_ankunft erledigt), Hörer auf `tempel:oben`, `geist:begegnet`, `rolle:gewaehlt`, `ross:aufgesessen`, `schatz:gefunden` (→ `quest:update`), ein auskommentierter Beispielaufruf für die Kapitän-Interaktion, und in `src/v4/mission-texts.js` die V5-Aufträge in der Antike-Liste (dort ist `sammeln` fest verdrahtet).

## Tests (10.12.2026, ohne Browser, Stand 719b30e)
- `node shiva-tools/check-dialogues.mjs`: 27 Dateien, 0 Fehler, 5 Warnungen (alle schon in der Basis, Erde-Altbäume).
- `node shiva-tools/v5-story.test.mjs`: **282 OK / 0 FEHL** (inkl. Rollenwechsel, Gefährten-Liste ohne Simon, Simon immer dabei außer bei Spieler Simon, Simon in der Figurwahl, Ross, V6-Schätze, Inselziele gesperrt; Knotenverweise und Quest-IDs lösen auf, alle Pfade enden, Routing am Erde-Hafen, Gefährten je Spielfigur, Spielstand-Simulation mit `reise:ankunft`, Agora-Ereignisse, Gold, die fünf nicht freigegebenen Namen und Magic Eric fehlen in den V5-Daten, Sperrlisten, kein €/Link/Firmenname).
- `node shiva-tools/v4-pfade.test.mjs`: 15 OK / 0 FEHL.
- `scripts/check.sh`: alle Prüfungen bestanden.
- `git apply --check vorschlaege/v5-story-main.js.patch` auf 719b30e: grün.

## Offene Punkte (mit Robin/Ara klären)
1. **Kapitän als unbenannte Rolle**: Ist das so gewollt, oder soll eine unserer Figuren Kapitän sein? (Gefährten: drei aus Doris, Robin Hood, Christine Fee, Siva je nach Spielfigur; Simon immer dabei.)
2. **Gold in der alten Antike-Welt** heißt `res.muenzen`. Der `barter`-Hook muss `gold` darauf abbilden (Toolbot/Ara).
3. Rollenwechsel: entschieden (Ara) – alte Rollen-Aufträge werden pausiert, Fortschritt bleibt. Umgesetzt.
4. Wie Toolbot den Spielstand (`visited.v5_*`) beim Weltwechsel mitnimmt.
5. Sichtbare Figuren für Sokrates und die Geister: Toolbot.
6. **Simon in der Figurwahl:** In `character-select.json` als Dateneintrag ergänzt (`id: simon`, `enabled: true`, Titel „Freund des Wassers“). Die Oberfläche der Figurwahl (`src/v4/character.js`) baut ihre Karten aber aus `CANON` in `src/v4/figure-ids.js` und den Texten in `src/v4/character-texts.js`; dort fehlt Simon noch, ebenso ein Bild. Das muss Ara ergänzen (Grafik). Nicht von uns geändert.

## Änderung nach 5206d1f: Ring-Regel entfernt, Simon neu eingeordnet
- Ring-Regel entfernt. Begleiter-Liste = Doris, Robin Hood, Christine Fee, Siva minus Spielfigur (wie vor der Ring-Regel).
- Simon („Freund des Wassers“) steht nicht in der Liste. Vor jeder Gefährten-Liste steht ein Einwurf, dass Simon dabei ist, mit der Antwort „Simon fragen“. Ist die Spielfigur Simon, führt die Weiche direkt zur Freundes-Liste, ohne Simon-Einwurf.
- Betroffen: Hafen Erde, Überfahrt, Ankunft Antike, Kapitän Antike, Rückfahrt, Heimkehr Erde. Ross-Baum: Simon ist dort kein Sprecher mehr.
- Der Ton-Durchgang (Textüberarbeitung) liegt gesichert auf dem Branch `v6-ton` und ist nicht in diesem Commit.

## Korrektur: alter Jagd-Auftrag → drei Schritte des Erde-Auftrags (auf 7723a6e)
Der Erde-Auftrag vor dem Wandel hat drei Schritte (Ara/Prime, `HANDOVER-V5-MISSION.md` im Lead-Repo): Handel, Holz sammeln, Trainingspfeil. Texte, die noch „erlege ein Tier“ oder die Jagd als Auftrag nannten, sind angepasst:
- `v4-mission-erde.json` (Händler-Mission): intro, Option „Wo finde ich Tiere?“ (3×) → „Wie geht der Trainingspfeil?“, `jagd_info`, `handel_offen`, `jagd_offen`, `mission_fertig`. Knoten-IDs unverändert.
- `v5-kapitaen-erde.json`: `noch_nicht`, `noch_nicht_wieder`.
- `v5.json`: `texte.hinweis_noch_nicht`.
Nicht geändert (kein alter Auftrag, sondern Jagd-Tipps, Fluggerät (in V6 entfernt)-Start mit 3 Fellen oder Figurenbeschreibung): `haendler-erde.json`, `quests.json` (`v4_jagd`, wird im Lead durch die drei Schritte ersetzt), `v4.json` (`texte.start`), `wolf-wald.json`, `eric-huette.json`, `character-select.json`.


## Änderung 10.12.2026 (V6, Branch v6)

- Feste Dreier-Gruppe gestrichen (Robin, 10:18). Alle Figuren sind Freunde und frei; einzige feste Bindung ist das Duo Magic Eric + Christine Fee. Knoten `<hub>__trio` heißen jetzt `<hub>__freunde`, Texte unverändert.
