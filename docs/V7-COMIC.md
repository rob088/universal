# V7 · Comic-2D · Übergabe

Stand 10.12.2026, Branch `v7` (aus `v6`). Ziel: flacher 2D-Comic-Look, einfache Steuerung, vier Elemente. `main` und Pages bleiben unberührt.

## Was gebaut ist
- Canvas2D, Draufsicht (leicht schräg) auf Kachelwelten 72×54: **Moderne** (Dorf, Platz mit Brunnen, Park, Wald mit Hütte, Felsen, Strand, Steg, Schiff) und **Antike** (Küste, Olivenhain, Agora mit Säulen, Akropolis mit Tempel, weiße Häuser).
- Start: Weltwahl (zwei Comic-Panels mit Vorschau der echten Welt) → Figurwahl (sechs Comic-Karten mit gezeichneter Figur, Rolle, Element-Chips) → Spiel.
- Figuren im Code gezeichnet: Tusche-Kontur, flache Farben, 4 Laufbilder, Wirk-Pose, Vorder- und Rückansicht, unterscheidbar über Silhouette und Farbe. Katze, Wolf, Monster ebenso.
- Elemente mit Tasten 1–4 (Desktop) oder Knöpfen (Handy), kurze Abklingzeit, Wirkung in der Welt (Felsen brechen, Feuer löschen, Dornen brennen, Feuerschalen zünden, Laub verwehen), Lautwörter. Ereignis `element:gebaendigt { figur, element, faehigkeit }`.
- Monster (drei je Welt) nehmen Schaden; Figuren, Begleiter und Bewohner nie (kein PvP, keine Treffer auf Verbündete).
- Begleiter: Siva und (wenn man Christine Fee oder Magic Eric spielt) der Partner folgen der Figur; Katze folgt Maya; die übrigen Startfiguren stehen in der Welt.
- Sprechblasen mit den vorhandenen Dialog-Bäumen (Kapitän Moderne/Antike mit Schiffsreise, Sokrates, Händler, Wächter, Gelehrte, weißer Wolf, Magic Erics Hütte). Kapitän: Crew-Antwort ausgeblendet.
- Schrift „Philosopher“ (SIL OFL 1.1) lokal in `assets/fonts/`, per `@font-face` in `index.html`; HUD, Sprechblasen, Menüs; Ersatz `serif`. Lautwörter im Bild bleiben in fetter Grotesk (Comic-Effekt).
- Spielstand lokal (Welt, Figur, Position). Google-Anmeldung und Cloud-Abgleich aus v6 (`src/save/start.js`) unverändert eingebunden: V7 schreibt Welt und Figur zusätzlich in die bisherigen Speicherstellen und meldet `welt:wandel`; aus, solange `supabase.json` Platzhalter hat. Sprechtaste unverändert, aus bis eingerichtet. Speicher-Schutz aus v6 (`src/tech/speicher-schutz.js`) wird zuerst geladen.
- Alte 3D-Dateien (V1–V6) sind auf `v7` gelöscht; sie liegen weiter auf `v6` und `main`.

## Tests
- `./scripts/check.sh` (inkl. repo-weiter Sperrsuche `tests/v7/sperr-scan.cjs`)
- `./run-tests.sh _site --skip-links vendor` (Site-Checks, Negativtests inkl. gesperrter Titel/Beinamen, `tests/v7/*.test.mjs`)
- Browser lokal: `tests/v7/browser.test.cjs` (Desktop 1280×720, iPhone quer 844×390 DPR 3; Bildschirmfotos)
- Sperrlisten-Fixtures enthalten Platzhalter; die Sperrwörter werden erst zur Laufzeit in einer Temp-Kopie eingesetzt.

## Offen, Robin entscheidet
- Aussehen aller Figuren: Shivas Spec nennt nur „Mädchen im Kleid“ (Maya); sonst „offen“. Benutzt wurden die Merkmale aus `character-select.json` (Robin Hood: Kapuze, Bogen; Christine Fee: lange Haare, Flügel, Lichtstab, helle Fee; Magic Eric: dunkle Kapuzen-Kutte, Eisstab; Maya: fröhlich, Kleid, Katze; Siva: schwarzes Hemd, schwarze Hose). **Doris und Simon: kein Aussehen belegt**, neutral gewählt. Alle Farben, Frisuren und Hautton sind Platzhalter (für alle gleich).
- Fähigkeiten je Figur: nicht belegt. V7 nutzt je Element eine Fähigkeit (Erdwand, Wasserstrahl, Feuerstoß, Windstoß) für alle.
- Stufen: nicht belegt; alle wirken auf Stufe 1.
- Maya: sieben Chakra-Knoten ohne Zuordnung; V7 gibt ihr alle vier Elemente sofort. Wahl „mit anderen“ oder „allein mit Katze“ nicht gebaut (Katze ist immer dabei).
- Katze, Sokrates, Kapitän: Bändigen offen; in V7 bändigen sie nicht.
- Siva: Rolle widersprüchlich (Spec: Händlerin/Verhandlerin; `figuren.json` V6: Geschäftsmann). V7 zeigt keine Rolle.
- Magic Eric: keine Rolle belegt. Simon: keine Rolle, kein Titel.
- Robin Hood nur Luft, Simon Luft und Feuer (nach Spec); „alle anderen: Erde“ gilt hier nicht für die beiden.
- Monster: Aussehen und Zweck erfunden als neutrale Gegner ohne Story-Text.
- Anmeldeknopf aus v6 sitzt unten links (Systemschrift) und würde auf dem Handy den Joystick-Bereich überlappen, sobald die Anmeldung eingeschaltet ist; Position und Schrift erst mit echter Konfiguration anpassen.
- 60 fps auf echtem iPhone 13 noch nicht gemessen (nur headless Chrome).
