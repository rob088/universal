# DESIGN-ARA: was aus Aras Vision in der Erde steckt

Quelle: Chat mit Ara (Ara · OS), 9.12.2026, ca. 19:08 und 21:08 Uhr (Zeitalter-System, Architektur). Nichts davon ist von Robin als endgültig abgenommen.
Genutzt wird nur, was zur Erde passt. Alles andere (Login, Supabase, Fluggerät-Menü (in V6 entfernt), weitere Zeitalter) ist abgeschaltet oder offen.

| Punkt aus Aras Vision | Stand in der Erde |
|---|---|
| Statisch auf GitHub Pages (rob088), kein Backend, noindex bis Robins Launch-Check (19:08) | umgesetzt (`robots.txt`, `noindex`, Banner „Prototyp · interner Test“) |
| Inhalte als Konfigurationsdatei (JSON), Entscheidungen sind nur ein Eintrag (19:08) | `ages.json` (Figuren, Outfits, drei Stufen, Missionen) |
| Getrennte, austauschbare Module (19:08) | jede Stufe ist ein eigenes Modul in `js/stages/`, wird erst beim Betreten geladen |
| Pro Zeitalter 3 Missionen plus Punkteschwelle für den Aufstieg, je ca. 10–15 Min. (21:08) | Gegenwart: 3 Aufgaben + 200 Punkte; Station (in V6 entfernt): 3 Aufgaben + 160 Punkte |
| Reihenfolge Gegenwart → Station (in V6 entfernt) → Zukunftsgebiet (in V6 entfernt) | umgesetzt; danach Zeitmaschine und „Fortsetzung folgt“ |
| Zukunftsgebiet (in V6 entfernt): KI-Helfer, digitale Tools bauen, Franchise-Vorlage (Entwurf, nicht abgenommen) | als drei Aufgaben umgesetzt, je Aufgabe ein Bauteil der Zeitmaschine |
| Nur Stil-Inspiration und Spielmechanik klassischer Aufbauspiele, keine fremden Assets, Namen, Grafiken | keine fremden Assets; Figuren sind CC0 (siehe CREDITS.md) |
| Ressourcen in Business-Sprache, Spielpunkte statt Geld (21:08) | Währung „Funken“, keine Preise, keine Zahlung |
| Intro überspringen, reduced motion, Barrierefreiheit (19:08) | Kein Intro; `prefers-reduced-motion` entfernt Übergänge. Weiteres offen, mit Robin klären |

## Widersprüche und Offenes (offen, mit Robin klären)
- Zeitalter-Liste: 19:08 neun Zeitalter (Steinzeit … Zukunft 2), 21:08 sechs (Steinzeit, Antike, Mittelalter, Industrie, Zukunftsgebiet (in V6 entfernt), Zukunft 2), jetzt nur Gegenwart, Station (in V6 entfernt), Zukunftsgebiet (in V6 entfernt). Offen, mit Robin klären.
- „Rein statisch“ (19:08) gegenüber Login mit Google/Apple über Supabase (19:09): Login ist in der Erde nicht enthalten, Spielstand liegt nur lokal im Browser.
- Hosting auf GitHub Pages ist für Vorschau und Showcase gedacht; die echte Firmenseite: offen, mit Robin klären.
- Namen der Figuren: Rollen „Robin Hood“, „Magic Eric“, „Christine Fee“ sind Spielfiguren; die Figurennamen sind von Robin freigegeben. Weitere Figuren (Kriegerin, Hippie, Coachin, Schamane, Mann im Anzug) sind nur als „Bald“ gelistet.
- Das Fluggerät-Menü (in V6 entfernt) und die anderen Zeitalter sind abgeschaltet (`features` in `ages.json`), der Code liegt unter `legacy/fluggeraet-v2/`.

## Freigaben V6 (Branch v6)

Erteilt durch Robin, 10.12.2026 10:20 (per Call):

1. Eigenes kostenloses Supabase-Projekt für V6 in Frankfurt (eu-central-1). Nur Google-Anmeldung, Apple entfällt. Projekt-URL und öffentlicher Schlüssel kommen über Ara; im Repo stehen nur Platzhalter, keine Geheimnisse. Adapter bleibt aus, bis die Daten da sind.
2. Google-OAuth-Client für die V6-Anmeldung.
3. Vorschau-Repo für GitHub Pages mit noindex (`rob088/universal-v6-preview`, „Interne V6-Vorschau, nicht öffentlich verlinkt“). V5 (`rob088/universal`, main und Pages) bleibt unberührt, kein Merge.

## V7 (Branch v7): Comic-2D

Stand 10.12.2026. Robin: 3D zu aufwendig, stattdessen flacher Comic-Look mit vier Elementen, eigene Figuren aus Shivas Spec (Google-Doc, Entwurf, nur gelesen).

| Entscheidung | Umsetzung in V7 |
|---|---|
| Flacher 2D-Comic-Look, eigener Stil aus allgemeinen Merkmalen | Canvas2D, Tusche-Konturen, Cel-Farben, Raster-Hintergründe, Panels, Sprechblasen, Lautwörter |
| Sechs Startkarten: Doris, Robin Hood, Simon, Christine Fee, Magic Eric, Maya | Figurwahl mit Comic-Karten; Siva ist Begleiterin, keine Startkarte |
| Elemente: Doris Erde+Wasser, Robin Hood Luft, Simon Luft+Feuer, alle anderen Erde Stufe 1, Maya alle vier | `src/v7/figuren.json`, Test `tests/v7/regeln.test.mjs` |
| Maya immer mit Katze; Magic Eric und Christine Fee ein Paar; keine weiteren festen Bindungen | Katze folgt Maya; Christine folgt Magic Eric (oder dem Spieler, wenn er Magic Eric spielt) |
| Kein PvP, keine Treffer auf Verbündete | nur Monster nehmen Schaden |
| Welten Moderne und Antike, Reise mit dem Kapitän | zwei Kachelwelten, Reise über den vorhandenen Kapitän-Dialog |
| Handy quer, Joystick und Element-Knöpfe | umgesetzt, Ziel 60 fps auf iPhone 13 |
| Google-Login, Cloud-Spielstand, Sprechtaste bleiben wie sie sind | Module unverändert, aus bis eingerichtet |
| Schrift „Philosopher“ (Robin, 10.12.2026) | lokal (`assets/fonts/`, SIL OFL), HUD, Sprechblasen und Menüs; Ersatz serif |

Offene Punkte und fehlende Figurendetails: `docs/V7-COMIC.md`.
