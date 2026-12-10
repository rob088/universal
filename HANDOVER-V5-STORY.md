# Übergabe Shiva · V5-Geschichte „Die Überfahrt“

Branch `v5-story` (Basis `v5`, Commit 9baca45). Nur lokal, nichts gepusht, kein Deploy. `src/main.js`, Bundle `main.js`, `src/world/**`, `src/v4/**` sind **nicht** geändert. Keine neuen localStorage-Schlüssel, `noindex` unberührt.
Auftrag (Ara): Geschichte, die Erde und Antike verbindet: neuer Kapitän, drei Gefährten, Aufträge und Dialoge für Überfahrt und Ankunft, alles Deutsch, JSON für die vorhandene Dialog-Engine.

## Figuren (alle erfunden, neutral – Robin muss die Namen noch freigeben)
Ein Kapitän „Kapitän“ gab es im Repo noch nicht (Suche nach Kapitän, Galeere, Hafen: nur Toolbots Hafen-Daten `KUESTE_V5` in `src/world/antike-wandel.js`). Neu:
| Name | Rolle | Spielbezug |
|---|---|---|
| **Kapitän Jorin** | neuer Kapitän des Schiffs „Salzlerche“, steht an beiden Anlegern | Abfahrt, Heimfahrt |
| **Tessa** | Navigatorin | schickt zum Forum (Auftrag `markt`) |
| **Bero** | Zimmermann | sucht Holz für einen Mast (Hinweis, keine Pflicht) |
| **Mirel** | Kräuterkundige | möchte 5 Oliven (Auftrag `sammeln`) |
„Begleiter“ im Code sind schon Pferd/Adler (`src/v4/companions.js`), darum heißen die drei hier **Gefährten**.

## Dateien
| Datei | Inhalt |
|---|---|
| `src/dialogues/data/v5-kapitaen-erde.json` | Hafen am Dorf: Jorin; vor der Mission nur „noch nicht“, danach Abfahrt (Aktion `schiffReise` ziel `antike`) |
| `src/dialogues/data/v5-ueberfahrt-antike.json` | an Bord: Gefährten sprechen, Nebel, Ende kurz vor dem Wandel |
| `src/dialogues/data/v5-ankunft-antike.json` | Landung am Anleger, Verteilung der Gefährten, Rückfahrt-Auftrag aktiv |
| `src/dialogues/data/v5-kapitaen-antike.json` | Anleger Antike: Jorin, Heimfahrt (Aktion `schiffReise` ziel `erde`) |
| `src/dialogues/data/v5-ueberfahrt-erde.json` | Rückfahrt an Bord |
| `src/dialogues/data/v5-ankunft-erde.json` | Heimkehr am Hafen am Dorf |
| `src/dialogues/data/v5.json` | Personen, `ablauf` (Baum je Ziel und Phase), Ereignisnamen, Texte für Überblendung/Toasts/Beschriftung |
| `src/dialogues/data/quests.json` | + `v5_ueberfahrt`, `v5_ankunft`, `v5_rueckkehr` |
| `src/dialogues/index.js` | Registrierung der 6 Bäume, Export `V5`, Helfer `V5.baum(ziel, phase)` |
| `src/ui/quest-hud.js` | 2 kleine Änderungen, nur DOM-Anzeige (siehe unten) |
| `shiva-tools/check-dialogues.mjs` | Aktion `schiffReise`, Feld `ziel`, `v5.json`-Prüfung, V5-Bäume als feste Pfade |
| `shiva-tools/v5-story.test.mjs` | neue Prüfung ohne Browser (64 Prüfungen) |
| `vorschlaege/v5-story-main.js.patch` | Einbau-Vorschlag für Ara (`src/main.js`, `src/v4/mission-texts.js`); `git apply --check` ist grün |

Alle Bäume: feste Pfade (2–3 Antworten, keine bedingten Antworten, keine Sackgassen), Knotentext ≤ 200, Antwort ≤ 45 Zeichen, kurze Zeilen fürs Handy. Sprecherwechsel pro Knoten über `speaker`.

## Ablauf (Handlung)
1. **Erde, Hafen am Dorf.** Vor der Mission (Handel + Tier) sagt Jorin „noch nicht“ und es gibt keinen Pfad zur Abfahrt. Danach: Begrüßung, Ziel (alte Küste hinter dem Nebel), Gefährten, „Leinen los!“.
2. **Überfahrt.** An Bord kann der Spieler Tessa, Bero, Mirel fragen (je ein Wunsch, der auf bestehende Aufträge zeigt). Dann Nebelbank. Das gesprochene Stück endet **vor** dem Wandel („Der Nebel reißt auf, ich lege an“).
3. **Wandel + Ankunft Antike.** Die Mechanik wandelt die Welt (siehe Vertrag), danach öffnet `v5-ankunft-antike`: Jorin bleibt beim Schiff, die Gefährten verteilen sich (Forum, Hain, Olivenhain), Auftrag „Zurück zur Erde“ wird aktiv.
4. **Heimfahrt.** Jorin am Anleger Antike: „Zurück zur Erde“ → Aktion `schiffReise` ziel `erde` → Rückfahrt-Gespräch → Wandel → `v5-ankunft-erde` (Heimkehr, Auftrag erledigt). Jederzeit wieder fahrbar.

## Aufträge (HUD-Texte in `quests.json`)
| id | Welt | Titel | Erledigt, wenn (nur bestehende Felder) |
|---|---|---|---|
| `v5_ueberfahrt` | erde, `manuell` | Über das Meer | `visited.v5_ueberfahrt` (gesetzt am Ende der Überfahrt) |
| `v5_ankunft` | antike | Ankunft in der Antike | `visited.v5_ankunft` (gesetzt am Ende der Ankunftsszene) |
| `v5_rueckkehr` | antike, `manuell` | Zurück zur Erde | `visited.v5_rueckkehr` (gesetzt bei der Heimkehr) |
Gesetzt werden die Einträge von den Dialogen selbst über die **bestehende** Aktion `quest` (`{action:'quest', id, status:'aktiv'|'done'}` → Hook `quest` → Ereignis `quest:update`). Aus `quest:update` schreibt ein kleiner Hörer (Patch) in den **bestehenden** Spielstand: `visited.<id>` bei `done`, `visited.<id>_aktiv` bei `aktiv`. Das sind Einträge in `visited` (wie `visited.blick`, `visited.orden`), kein neuer Schlüssel.
`quest-hud.js` (nur Anzeige): (a) manuelle Aufträge bleiben nach dem Neuladen sichtbar, wenn `visited.<id>_aktiv` im Spielstand steht (bisher nur pro Sitzung); (b) bei `v5_*` kein Fortschrittstext „Orte 0/1“, es steht der Auftragstext.

## Vertrag für Toolbot und Ara (Ereignisse und Aktionen)
Neu ist nur **eine** Aktion und **ein** Ereignis. `welt:wandel`, `welt:gewandelt`, `dialog:close`, `quest:update` gibt es schon.
1. **Dialog-Aktion** `{ action: 'schiffReise', ziel: 'antike' | 'erde' }` (steht nur in `v5-kapitaen-erde` mit ziel `antike` und in `v5-kapitaen-antike` mit ziel `erde`). Das Gespräch schließt sich selbst.
2. **Hook** (Patch): `schiffReise: (e) => kit.events.emit('schiff:reise', { ziel, von, quelle: 'dialog' })`.
3. **Ereignis `schiff:reise`** `{ ziel: 'antike'|'erde', von: 'erde'|'antike', quelle: 'dialog' }` → **Toolbot**: Schiff fährt ab (Route/Anleger aus `KUESTE_V5`). Die Fahrt darf auch nur eine Überblendung sein. Sinnvoll: Titel/Text aus `V5.texte.reise_titel_<ziel>` / `reise_text_<ziel>`.
4. **An Bord öffnen** (Toolbot): `dialog.close(); dialog.setTree(V5.baum(ziel, 'reise')); dialog.open();` (wie `wireBewohner`). Bäume: `v5-ueberfahrt-antike` bzw. `v5-ueberfahrt-erde`.
5. **Wandel** (Toolbot): sobald `dialog:close` mit `treeId === V5.ablauf[ziel].reise` kommt (auch bei Esc), Überblendung, dann das vorhandene `welt:wandel` mit `{ ziel, von, nach, quelle: 'schiff' }` und danach `welt:gewandelt { ziel }`. Das HUD wechselt dabei selbst die Auftragsliste (liest `ziel`).
   **Nicht** die Aktion `weltWandel` benutzen: sie ruft `v4mission.choose('antike')` und setzt die V4-Wahl.
6. **Ankunft** (Toolbot): Schiff liegt am Zielanleger, dann `dialog.setTree(V5.baum(ziel, 'ankunft')); dialog.open();` (Toasts: `V5.texte.ankunft_antike` / `ankunft_erde`).
7. **Kapitän ansprechbar** (Toolbot baut Figur/Modell, Ara hängt die Interaktion ein): am Anleger Erde `V5.baum('antike', 'hafen')`, am Anleger Antike `V5.baum('erde', 'hafen')`. Beschriftung `V5.texte.interagieren_erde/antike`.
8. **Spielstand:** Gold, Holz, Felle, Figur laufen wie von Toolbot geplant mit. Die Auftragsbedingungen lesen nur `visited.v5_*` aus dem Spielstand der **gerade aktiven** Welt. Läuft die Antike als eigene Welt (`?welt=antike`, eigener Spielstand), bitte `visited.v5_*` zusammen mit den Vorräten mitkopieren. Auf der gewandelten Erde-Karte (ein Spielstand) ist nichts nötig.
9. Ob die Gefährten als sichtbare Figuren an Bord/Land stehen, ist **optional**: Die Gespräche laufen ohne.

## Einbau (Ara)
`vorschlaege/v5-story-main.js.patch` (mit `git apply vorschlaege/v5-story-main.js.patch` im Repo-Hauptordner): Import `V5`, Hook `schiffReise`, `quest:update`-Hörer für `visited`, ein auskommentierter Beispielaufruf für die Kapitän-Interaktion, und in `src/v4/mission-texts.js` die V5-Aufträge in der Antike-Liste (dort ist `sammeln` fest verdrahtet).

## Tests (10.12.2026, ohne Browser)
- `node shiva-tools/check-dialogues.mjs`: 20 Dateien, 0 Fehler, 5 Warnungen (alle schon in der Basis, Erde-Altbäume).
- `node shiva-tools/v5-story.test.mjs`: **64 OK / 0 FEHL** (alle Knotenverweise und Quest-IDs lösen auf, alle Pfade enden, Routing am Erde-Hafen, Spielstand-Simulation der drei Aufträge, vor der Mission kein Pfad zur Abfahrt, Sperrlisten, kein €/Link/Firmenname).
- `node shiva-tools/v4-pfade.test.mjs`: 15 OK / 0 FEHL (V4 unverändert).
- `scripts/check.sh`: alle Prüfungen bestanden (inkl. Sperrnamen, Preis/Zahlung, noindex).
- `./run-tests.sh .`: dieselben Fehler wie auf der Basis `v5` (Pfad-Treffer in älteren Übergabedateien, Fixture-Preise, Negativtest „Namenslisten“). Durch diesen Zweig kommt nichts dazu; diese Datei hält sich an die Regel (keine internen Pfade).
- Keine Browser-/Playwright-Läufe, `main.js`-Bündel nicht neu gebaut.

## Offene Punkte (mit Robin/Ara klären)
1. **Namen** Jorin, Tessa, Bero, Mirel, Schiff „Salzlerche“ sind Vorschläge, noch nicht von Robin freigegeben.
2. **V4-Wahl „Antike“** (Händler-Baum, `weltWandel`) neben dem Schiff: bleibt sie, oder wird die Antike in V5 nur per Schiff erreicht? Die Daten funktionieren in beiden Fällen, der Kapitän ist unabhängig von `m.choice`.
3. Welche Antike ist das Ziel: gewandelte Erde-Karte oder die alte Welt `?welt=antike` (Spielstand-Mitnahme, Punkt 8)?
4. Neu zu benennen/zu bauen: Ereignis `schiff:reise` und Aktion `schiffReise` (Ara OK?).
5. Gefährten als sichtbare Figuren: ja/nein (Toolbot).
