# V7 · Comic-2D · Übergabe

Stand 10.12.2026 (Ausbau abends), Branch `v7` (aus `v6`). Ziel: flacher 2D-Comic-Look, einfache Steuerung, vier Elemente. `main` und Pages bleiben unberührt.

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

## Ausbau (10.12.2026, abends): Erkunden, Chat, Feinschliff
Robins Richtung: keine Geschichte. Die Figuren treffen sich über ein Chat-Werkzeug und erkunden einfach.

**Erkunden**
- Beide Welten von 72×54 auf **112×66 Kacheln** vergrößert; alter Teil bleibt an seinem Platz.
- Moderne neu: Felder mit Feldweg, **Windmühle** (Flügel drehen sich), **Aussichtshügel** mit Fernrohr und Bank, **See mit Holzbrücke**, **Blumenwiese**, **Leuchtturm** auf einer Landzunge, **Insel** im Süden (Steg). Neue Nord-Süd-Straße.
- Antike neu: **Theater** (Halbrund auf Marmorfläche), **Weinberg**, **Ruinen**, **Quelle**, **Leuchtturm an der Mole**, **Insel** im Süden.
- Je Welt 14–15 **Orte** (`welt.orte`, Name + Radius) und 14–15 **Funde** (`welt.funde`: Muschel, Feder, Glanzstein, Seestern, Kleeblatt, Tonscherbe, Zapfen; nur Sammelstücke, keine Geschichte). Hinlaufen → Hinweis „Entdeckt: …“ / „Gefunden: …“, Zähler „Orte x/y · Funde x/y“.
- Gespeichert wird nur, was entdeckt/gefunden ist (`localStorage` `universal-v7-entdeckt`, je Welt). `src/v7/entdecken.js` (rein, getestet).
- **Mini-Karte** oben links (Spieler rot, Gruppe grün, andere Figuren grau, entdeckte Orte als Raute, Kamera-Rahmen). Tipp darauf oder Taste **M** → **Übersichtskarte** mit Ortsnamen (unentdeckt „?“) und gefundenen Funden. `src/v7/karte.js`, Kartengrund einmal je Welt vorgerendert.
- Alle Orte sind auch ohne Elemente erreichbar (Robin Hood hat nur Luft); Funde ggf. hinter Felsen/Dornen. Test prüft das per Flutfüllung.

**Chat (rein lokal)**
- Neben einer Figur (Startfiguren in der Welt, Siva, Partner) öffnet „Reden“/E das **Chat-Fenster**: Schnellsätze „Hallo!“, „Wer bist du?“, „Lass uns zusammen erkunden!“, „Schau mal hier!“, „Warte hier auf mich.“, „Bis später!“, sechs gezeichnete **Emotes** (Winken, Herz, Lachen, Stern, Frage, Staunen) und ein **Textfeld** (Enter oder „Senden“).
- Freitext: Steuerzeichen raus, **max. 120 Zeichen**, Anzeige nur über `textContent` bzw. Canvas-Text (nie HTML). **Filter**: alle Sperrnamen, Firmen, fremden Titel und gestrichenen Wendungen aus `tests/blocked-lists.js` → `***` (auch Groß/klein, Akzente, Satzzeichen, buchstabiert bis 8 Teile). Im Spiel liegen die Sperrwörter nur als Prüfsummen (`src/v7/chat-sperre.json`, erzeugt von `tools/chat-sperre.mjs`, läuft in `build.sh`; Test prüft Aktualität).
- Kein Netz, kein Mehrspieler, kein Speichern: Verlauf nur im Arbeitsspeicher dieser Sitzung (max. 60 Einträge), Hinweis „Chat bleibt auf diesem Gerät“.
- Figuren antworten **nur mit festen neutralen Sätzen** (`ANTWORTEN` in `src/v7/chat.js`), auf Freitext mit „Aha!“, „Klingt gut!“ usw., auf Emotes mit demselben Emote. Keine Geschichte, kein Lore-Text.
- Sprechblasen über den Köpfen (Canvas, Philosopher), stapeln sich statt sich zu überdecken; Kurzverlauf im Fenster.
- **Gruppe**: „Lass uns zusammen erkunden!“ → Figur folgt (Kette hinter der Spielerfigur), „Warte hier auf mich.“ → bleibt an der Stelle. Siva und der Partner (Christine Fee/Magic Eric) sind zu Beginn in der Gruppe, können aber auch warten. Katze folgt Maya immer (kein Chat). Gruppe im HUD unter der Mini-Karte; Kamera rückt leicht zur Gruppe.
- Magic Eric: im Chat zusätzlich „Über die Hütte reden“ (öffnet den vorhandenen Hütten-Dialog). Kapitän, Sokrates, Wolf usw. behalten ihre Dialog-Bäume.
- Handy: Eingabefeld 16 px (kein Zoom), Fenster rutscht per `visualViewport` über die Bildschirmtastatur, Element-Knöpfe/Joystick sind währenddessen ausgeblendet; quer kompakte Anordnung.

**Feinschliff**
- Laufen: 8 Laufbilder statt 4 mit weicher Phase (Hub und Schritt als Sinus), Staubwölkchen an den Füßen; Gruppe holt zügig auf.
- Touch: Joystick-Ring wandert mit, wenn der Daumen weit hinausgleitet; weiche Totzone; kurze Vibration bei Element-Tipp (wo der Browser es kann); Druck-Animation der Knöpfe.
- Elemente: Treffer-Ring mit Strahlen, leichtes Bildschirm-Wackeln (Erde stärker), Fund-Glitzer. Lautwörter bleiben in fetter Grotesk.
- Unterpfad `/universal/v7/`: nur relative Pfade; Service Worker mit eigenem Cache `universal-v7-3` und räumt **nur eigene** `universal-v7-*`-Caches auf (früher wurden alle anderen Caches gelöscht, auch die von V6 auf demselben Origin).

**Tests (neu)**
- `tests/v7/entdecken.test.mjs` (Weltgröße, Wahrzeichen, Orte/Funde erreichbar, Zähler, Speicherung) und `tests/v7/chat.test.mjs` (nur feste Sätze, Gruppe, 120 Zeichen, HTML als Text, Filter für jede Sperrliste, Prüfsummen aktuell, kein Netz/Speicher im Chat-Code); beide in `run-tests.sh`.
- `tests/v7/inhalt.test.mjs`: Unterpfad-Test (Cache-Name, Aufräumen, relative Pfade).
- Browser lokal: `tests/v7/ausbau.browser.cjs` (Desktop 1280×720, iPhone hoch 390×844, quer 844×390; optional `SUB_URL=…/universal/v7/` für den Unterpfad mit Service Worker).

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
- Anmeldeknopf: sitzt seit `0f76dc1` oben rechts neben Welt/Figur (Philosopher), bleibt aus, solange `supabase.json` Platzhalter hat.
- 60 fps auf echtem iPhone 13 noch nicht gemessen (nur headless Chrome).
- Ausbau: Namen der neuen Orte und Fund-Arten sind neutrale Beschreibungen (Vorschlag), keine Geschichte. Ob Funde später etwas bewirken: offen.
- Chat-Antworten der Figuren sind für alle gleich (nur `{name}` unterscheidet); eigene Sprechweise je Figur: offen.
- Gleiche Speicherstellen wie V6 auf demselben Origin: V7 schreibt Welt/Figur weiter in die V6-Schlüssel (`src/save/start.js`, für den Cloud-Abgleich). Unter `/universal/v7/` teilen sich V6 und V7 damit „zuletzt gewählte Welt/Figur“. Trennen oder lassen: offen, mit Robin klären.
- V6 im Wurzelpfad: dessen Service Worker löscht beim Aktivieren eventuell alle anderen Caches (auch `universal-v7-*`); das betrifft nur den Offline-Zwischenspeicher, nicht das Spiel. Nicht auf `v7` lösbar.
