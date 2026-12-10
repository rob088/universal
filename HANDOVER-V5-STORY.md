# Übergabe Shiva · V5-Geschichte „Die Überfahrt“

Branch `v5-story`, Basis ist Aras `v5` mit Commit 719b30e. `tests/blocked-lists.js` bleibt wie in der Basis. Nur lokal, nichts gepusht, kein Deploy. `src/main.js`, Bundle `main.js`, `src/world/**`, `src/v4/**` sind **nicht** geändert. Keine neuen localStorage-Schlüssel, `noindex` unberührt.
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
| `src/dialogues/data/v5-ueberfahrt-antike.json` | an Bord: Gefährten sprechen, Nebel, Ende kurz vor dem Auftauchen der Küste |
| `src/dialogues/data/v5-ankunft-antike.json` | Landung am Anleger, Verteilung der Gefährten, Rückfahrt-Auftrag aktiv |
| `src/dialogues/data/v5-kapitaen-antike.json` | Anleger Antike: Jorin, Heimfahrt (Aktion `schiffReise` ziel `erde`) |
| `src/dialogues/data/v5-ueberfahrt-erde.json` | Rückfahrt an Bord |
| `src/dialogues/data/v5-ankunft-erde.json` | Heimkehr am Hafen am Dorf |
| `src/dialogues/data/v5.json` | Personen, `ablauf` (Baum je Ziel und Phase), `ereignisse` (`reise:start`, `reise:ankunft`, `quest:update`), `aktion_dialog` (`schiffReise`), Zielwelt, Texte für Überblendung/Toasts/Beschriftung |
| `src/dialogues/data/quests.json` | + `v5_ueberfahrt`, `v5_ankunft`, `v5_rueckkehr` |
| `src/dialogues/index.js` | Registrierung der 6 Bäume, Export `V5`, Helfer `V5.baum(ziel, phase)`, `V5.reiseStart(e)`, `V5.ankunft(p)` |
| `src/ui/quest-hud.js` | 2 kleine Änderungen, nur DOM-Anzeige (siehe unten) |
| `shiva-tools/check-dialogues.mjs` | Aktion `schiffReise`, Feld `ziel`, `v5.json`-Prüfung, V5-Bäume als feste Pfade |
| `shiva-tools/v5-story.test.mjs` | neue Prüfung ohne Browser (78 Prüfungen) |
| `vorschlaege/v5-story-main.js.patch` | Einbau-Vorschlag für Ara (`src/main.js`, `src/v4/mission-texts.js`); `git apply --check` ist grün |

Alle Bäume: feste Pfade (2–3 Antworten, keine bedingten Antworten, keine Sackgassen), Knotentext ≤ 200, Antwort ≤ 45 Zeichen, kurze Zeilen fürs Handy. Sprecherwechsel pro Knoten über `speaker`.

## Ablauf (Handlung)
Ziel der Fahrt ist die **alte Antike-Welt als eigener Ort** (bisher `?welt=antike`), nicht die gewandelte Erde-Karte.
1. **Erde, Hafen am Dorf.** Vor der Mission (Handel + Tier) sagt Jorin „noch nicht“ und es gibt keinen Pfad zur Abfahrt. Danach: Begrüßung, Ziel (alte Küste hinter dem Nebel), Gefährten, „Leinen los!“.
2. **Überfahrt.** An Bord kann der Spieler Tessa, Bero, Mirel fragen (je ein Wunsch, der auf bestehende Aufträge zeigt). Dann Nebelbank. Das gesprochene Stück endet, wenn die Küste mit Säulen auftaucht.
3. **Ankunft Antike.** Toolbot lädt die alte Antike-Welt und meldet `reise:ankunft { welt:'antike' }`. Darauf öffnet `v5-ankunft-antike`: Jorin bleibt beim Schiff, die Gefährten verteilen sich (Forum, Hain, Olivenhain).
4. **Heimfahrt.** Jorin am Anleger Antike: „Zurück zur Erde“ → Aktion `schiffReise` ziel `erde` → Rückfahrt-Gespräch an Bord → Toolbot lädt die Erde und meldet `reise:ankunft { welt:'erde' }` → `v5-ankunft-erde` (Heimkehr). Jederzeit wieder fahrbar.

## Aufträge (HUD-Texte in `quests.json`)
| id | Welt | Titel | Aktiv / erledigt (nur bestehende Felder) |
|---|---|---|---|
| `v5_ueberfahrt` | erde, `manuell` | Über das Meer | aktiv: Begrüßung am Hafen (Dialog) · erledigt: `reise:ankunft {welt:'antike'}` |
| `v5_ankunft` | antike | Ankunft in der Antike | aktiv: `reise:ankunft {welt:'antike'}` · erledigt: Ankunftsbaum `v5-ankunft-antike` fertig gesprochen oder mit Esc beendet (`dialog:close`) |
| `v5_rueckkehr` | antike, `manuell` | Zurück zur Erde | aktiv: `reise:ankunft {welt:'antike'}` · erledigt: `reise:ankunft {welt:'erde'}` |
Alle Meldungen laufen über das **bestehende** Ereignis `quest:update {id, status:'aktiv'|'done'}`. Ein kleiner Hörer (Patch) schreibt in den **bestehenden** Spielstand: `visited.<id>` bei `done`, `visited.<id>_aktiv` bei `aktiv`. Das sind Einträge in `visited` (wie `visited.blick`, `visited.orden`), kein neuer Schlüssel. Die Dialoge der Ankunft enthalten selbst keine Auftrags-Effekte mehr, damit es nur eine Quelle gibt.
`quest-hud.js` (nur Anzeige): (a) manuelle Aufträge bleiben nach dem Neuladen sichtbar, wenn `visited.<id>_aktiv` im Spielstand steht (bisher nur pro Sitzung); (b) bei `v5_*` kein Fortschrittstext „Orte 0/1“, es steht der Auftragstext.

## Vertrag für Toolbot und Ara (Ereignisse und Aktionen)
Start: `reise:start { nach }`. Ankunft: `reise:ankunft { welt }`.
1. **Dialog-Aktion** `{ action: 'schiffReise', ziel: 'antike' | 'erde' }` (nur Dialog-Seite; steht in `v5-kapitaen-erde` mit ziel `antike` und in `v5-kapitaen-antike` mit ziel `erde`). Das Gespräch schließt sich selbst.
2. **Hook** (Patch, in beiden Welten): `schiffReise: (e) => { const p = V5.reiseStart(e); if (p) kit.events.emit('reise:start', p); }` mit `p = { nach: ziel, von, quelle: 'dialog' }`.
3. **Ereignis `reise:start`** `{ nach: 'antike' | 'erde', von: 'erde' | 'antike', quelle: 'dialog' }` → **Toolbot**: Schiff legt ab (Route/Anleger aus `KUESTE_V5`). Das Paket öffnet bei diesem Ereignis den Reise-Baum `V5.baum(p.nach, 'reise')` (Patch), solange kein Gespräch offen ist. Titel/Text für die Überblendung: `V5.texte.reise_titel_<nach>` / `reise_text_<nach>`.
4. **Weltwechsel** (Toolbot): Fahrt läuft, danach lädt Toolbot die Zielwelt (alte Antike-Welt bzw. Erde). Wie das technisch geschieht (Neuladen mit `?welt=antike` o. ä.), entscheidet Toolbot; das Story-Paket braucht davon nichts.
5. **Ereignis `reise:ankunft`** `{ welt: 'antike' | 'erde' }`, von Toolbot nach dem Laden der Zielwelt gesendet. Das Paket (Patch) ruft `V5.ankunft(p)` auf, meldet die Aufträge (siehe Tabelle) und öffnet `V5.baum(welt, 'ankunft')`. Toasts: `V5.texte.ankunft_antike` / `ankunft_erde`.
   `dialog:close` mit `treeId === 'v5-ankunft-antike'` → `quest:update { id:'v5_ankunft', status:'done' }`.
6. **Kapitän ansprechbar** (Toolbot baut Figur/Modell, Ara hängt die Interaktion ein): auf der Erde `V5.baum('antike', 'hafen')`, in der alten Antike-Welt `V5.baum('erde', 'hafen')`. Beschriftung `V5.texte.interagieren_erde/antike`.
7. **Spielstand:** Gold, Holz, Felle und Figur laufen wie von Toolbot geplant mit. Die Auftragsbedingungen lesen nur `visited.v5_*` aus dem Spielstand der gerade aktiven Welt. Weil die alte Antike-Welt einen eigenen Spielstand hat, bitte `visited.v5_*` zusammen mit den Vorräten mitnehmen (Toolbot).
8. Ob die Gefährten als sichtbare Figuren an Bord/Land stehen, ist **optional**: Die Gespräche laufen ohne.

## Einbau (Ara)
`vorschlaege/v5-story-main.js.patch` (mit `git apply vorschlaege/v5-story-main.js.patch` im Repo-Hauptordner, geprüft auf 719b30e): Import `V5`, Hook `schiffReise` in beiden Welten (sendet `reise:start`), `quest:update`-Hörer für `visited`, Hörer auf `reise:start` (Reise-Baum) und `reise:ankunft` (Aufträge + Ankunftsbaum), Hörer auf `dialog:close` (v5_ankunft erledigt), ein auskommentierter Beispielaufruf für die Kapitän-Interaktion, und in `src/v4/mission-texts.js` die V5-Aufträge in der Antike-Liste (dort ist `sammeln` fest verdrahtet).

## Tests (10.12.2026, ohne Browser, Stand 719b30e)
- `node shiva-tools/check-dialogues.mjs`: 20 Dateien, 0 Fehler, 5 Warnungen (alle schon in der Basis, Erde-Altbäume).
- `node shiva-tools/v5-story.test.mjs`: **78 OK / 0 FEHL** (Knotenverweise und Quest-IDs lösen auf, alle Pfade enden, Routing am Erde-Hafen, Spielstand-Simulation mit `reise:ankunft`, `reise:start`-Nutzlast, Vertrag im Patch, vor der Mission kein Pfad zur Abfahrt, Sperrlisten, kein €/Link/Firmenname).
- `node shiva-tools/v4-pfade.test.mjs`: 15 OK / 0 FEHL (V4 unverändert).
- `scripts/check.sh`: alle Prüfungen bestanden.
- `git apply --check vorschlaege/v5-story-main.js.patch` auf 719b30e: grün.
- Sperrwort-Suche über den gesamten Diff gegen 719b30e (Fremdtitel, Spiele, Marken): 0 Treffer. Alter Ereignisname: 0 Treffer.

## Offene Punkte (mit Robin/Ara klären)
1. **Namen** Jorin, Tessa, Bero, Mirel, Schiff „Salzlerche“ sind Vorschläge, noch nicht von Robin freigegeben.
2. **V4-Wahl „Antike“** (Händler-Baum, `weltWandel`) neben dem Schiff: bleibt sie, oder wird die Antike in V5 nur per Schiff erreicht? Die Daten funktionieren in beiden Fällen, der Kapitän ist unabhängig von `m.choice`.
3. Erledigt: Ziel ist die alte Antike-Welt als eigener Ort. Offen bleibt nur, wie Toolbot den Spielstand (`visited.v5_*`) beim Weltwechsel mitnimmt.
4. Passt die Aufteilung für `v5_ankunft`: aktiv bei `reise:ankunft`, erledigt beim Schließen des Ankunftsbaums? Alternativ: schon bei `reise:ankunft` erledigt.
5. Gefährten als sichtbare Figuren: ja/nein (Toolbot).
