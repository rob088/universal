# Übergabe Shiva · V5-Geschichte „Die Überfahrt“

Branch `v5-story`, Basis ist Aras `v5` mit Commit 719b30e. `tests/blocked-lists.js` bleibt wie in der Basis. Nur lokal, nichts gepusht, kein Deploy. `src/main.js`, Bundle `main.js`, `src/world/**`, `src/v4/**` sind **nicht** geändert. Keine neuen localStorage-Schlüssel, `noindex` unberührt.
Auftrag (Ara): Geschichte, die Erde und Antike verbindet: neuer Kapitän, drei Gefährten, Aufträge und Dialoge für Überfahrt und Ankunft, alles Deutsch, JSON für die vorhandene Dialog-Engine.

## Figuren (nur unsere vorhandenen Figuren)
Die früher vorgeschlagenen Namen für Kapitän, Gefährten und Schiff sind nicht freigegeben und vollständig entfernt.
| Rolle | Wer | Hinweis |
|---|---|---|
| Kapitän | **unbenannte Rolle „Kapitän“** (Sprecher „Kapitän“) | Steht an beiden Anlegern. Keine unserer Figuren übernimmt die Rolle, damit die gewählte Spielfigur nicht ihr eigenes Gegenüber ist. |
| Schiff | **„das Schiff“** (ohne Namen) | |
| Gefährten (3) | drei aus **Doris, Robin Hood, Christine Fee, Siva** | Die gewählte Spielfigur fährt nicht als Gefährtin mit. Ist die Spielfigur keine dieser vier (oder unbekannt), sind es Doris, Robin Hood und Christine Fee. |
Die Engine kennt die gewählte Figur (`state.figure`, von `main.js` übergeben). Darum wählt eine **Weiche** (`route` mit Bedingung `figure`) je Gespräch die passende Gefährten-Liste. Zusatzrollen: Doris = Späherin, Robin Hood = Jäger, Christine Fee = Heilerin, Siva = Händlerin (Sprecher z. B. „Doris · Späherin“). Magic Eric bleibt in der Figurwahl, hat aber keine Rolle in der neuen Geschichte.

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
| `src/dialogues/data/quests.json` | + `v5_ueberfahrt`, `v5_ankunft`, `v5_rueckkehr`, Agora: `v5_sokrates`, `v5_geister`, `v5_tempel`, `v5_gold`, `v5_rolle`, `v5_rolle_schueler`, `v5_rolle_haendler`, `v5_rolle_waechter` |
| `src/dialogues/data/v5-sokrates.json`, `v5-geist-tempel.json`, `v5-geist-stoa.json`, `v5-rolle-agora.json` | Agora: Sokrates (sokratisches Fragen, Aufgabe), Geist oben am Hephaistos-Tempel (Goldgabe), Geist an der Stoa, Rollenwahl |
| `src/dialogues/index.js` | Registrierung der 10 V5-Bäume, Export `V5`, Helfer `V5.baum(ziel, phase)`, `V5.reiseStart(e)`, `V5.ankunft(p)`, `v5StadtAuftraege(event, p)` |
| `src/ui/quest-hud.js` | 2 kleine Änderungen, nur DOM-Anzeige (siehe unten) |
| `shiva-tools/check-dialogues.mjs` | Aktion `schiffReise`, Feld `ziel`, `v5.json`-Prüfung, V5-Bäume als feste Pfade |
| `shiva-tools/v5-story.test.mjs` | neue Prüfung ohne Browser (161 Prüfungen) |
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
**Rolle in der Stadt:** Wahl im Baum `v5-rolle-agora` (Schüler des Sokrates / Händler / Tempelwächter). Gespeichert über `quest:update` in `visited.v5_rolle` und `visited.v5_rolle_<rolle>`, zusätzlich als Dialog-Flag `rolle_<rolle>` im vorhandenen Dialog-Speicher. Je Rolle ein Auftrag. Wechsel der Rolle ist im Baum möglich; alte Rollen-Aufträge bleiben dann aktiv (offen).

## Einbau (Ara)
`vorschlaege/v5-story-main.js.patch` (mit `git apply vorschlaege/v5-story-main.js.patch` im Repo-Hauptordner, geprüft auf 719b30e): Import `V5`, Hook `schiffReise` in beiden Welten (sendet `reise:start`), `quest:update`-Hörer für `visited`, Hörer auf `reise:start` (Reise-Baum) und `reise:ankunft` (Aufträge + Ankunftsbaum), Hörer auf `dialog:close` (v5_ankunft erledigt), ein auskommentierter Beispielaufruf für die Kapitän-Interaktion, und in `src/v4/mission-texts.js` die V5-Aufträge in der Antike-Liste (dort ist `sammeln` fest verdrahtet).

## Tests (10.12.2026, ohne Browser, Stand 719b30e)
- `node shiva-tools/check-dialogues.mjs`: 24 Dateien, 0 Fehler, 5 Warnungen (alle schon in der Basis, Erde-Altbäume).
- `node shiva-tools/v5-story.test.mjs`: **161 OK / 0 FEHL** (Knotenverweise und Quest-IDs lösen auf, alle Pfade enden, Routing am Erde-Hafen, Gefährten je Spielfigur, Spielstand-Simulation mit `reise:ankunft`, Agora-Ereignisse, Gold, die fünf nicht freigegebenen Namen und Magic Eric fehlen in den V5-Daten, Sperrlisten, kein €/Link/Firmenname).
- `node shiva-tools/v4-pfade.test.mjs`: 15 OK / 0 FEHL.
- `scripts/check.sh`: alle Prüfungen bestanden.
- `git apply --check vorschlaege/v5-story-main.js.patch` auf 719b30e: grün.

## Offene Punkte (mit Robin/Ara klären)
1. **Kapitän als unbenannte Rolle**: Ist das so gewollt, oder soll eine unserer Figuren Kapitän sein? (Gefährten: Doris, Robin Hood, Christine Fee, Siva je nach Spielfigur.)
2. **Gold in der alten Antike-Welt** heißt `res.muenzen`. Der `barter`-Hook muss `gold` darauf abbilden (Toolbot/Ara).
3. Rollenwechsel: alte Rollen-Aufträge bleiben aktiv. Soll beim Wechsel der alte Auftrag verschwinden?
4. Wie Toolbot den Spielstand (`visited.v5_*`) beim Weltwechsel mitnimmt.
5. Sichtbare Figuren für Sokrates und die Geister: Toolbot.
