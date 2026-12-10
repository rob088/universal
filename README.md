# Universal · Offene Welt V2 (Prototyp, interner Test)

**V2 (10.12.2026): kein Planet mehr.** Offene Landschaft mit Karte: Dorf mit Händler und Auftragstafel, Wald (Holz sammeln), Jagdgebiet (Bogenjagd), Aussichtspunkt, Landeplatz mit Raumschiff: nach 3 Fellen, 1 Handel und 5 Holz einsteigen, frei über die Erde fliegen, „Nach Antike fliegen“ (Antike kommt bald). Zwei Ausrüstungen beim Händler aufwerten → Raumstation frei → betreten → Gebiet „Zukunft 1“ erscheint auf der Karte. Figuren: Robin Hood, Magic Eric, Holy C. (Shivas realistische CC0-Figuren aus `src/js/chars.js`). Spielstand nur im eigenen Browser, kein Geld, keine Preise.

## V2 kurz
| Pfad | Inhalt |
|---|---|
| `src/main.js` | Einstieg V2: Figurwahl, Figur/Händler (chars.js), Spiel (`src/tech/game.js`) |
| `src/tech/` | Technik-Modul (Prime): `index.js` (createGameKit), `terrain.js`, `camera.js`, `input.js`, `player.js`, `map.js`, `interact.js`, `bow.js`, `perf.js`, `env.js`, `ui.js`, `icons.js`, `game.js` |
| `main.js` | **gebaut** mit `./build.sh` (esbuild, ein Bundle, Three.js extern) |
| `tests/playwright/v2.test.js` | Browser-Tests V2 (Desktop 1280×800 + iPhone 13) |

**Steuerung.** Handy (Standard „Tippen & Halten“): Tippen auf den Boden = hinlaufen, Tippen auf Händler/Baum/Tier = hinlaufen und interagieren, Finger halten = Figur folgt dem Finger, loslassen = Stopp; Kamera: zwei Finger ziehen oder am Bildrand ziehen, zwei Finger spreizen = Zoom. Joystick optional (Karte → „Steuerung am Handy“, oder `?joy=1`). Knöpfe rechts: Bogen, Karte, Interagieren. Desktop: WASD/Pfeile, Shift rennen, Klick = hinlaufen, Maus ziehen = Kamera (Doppelklick fängt die Maus, Esc löst), E interagieren, M Karte, F Bogen.
**Karte.** Minikarte oben rechts (dreht mit), Vollbild mit M/„Karte“ oder Tipp auf die Minikarte. Symbole antippen = Wegpunkt (Lichtsäule in der Welt + Entfernung unter der Minikarte); freie Stelle antippen = eigene Markierung.
**Leistung.** DPR max. 2 (Desktop) / 1,5 (Touch); `?lite=1` erzwingt, `?lite=0` verbietet den Leichtmodus; Auto-Leicht nach Messung von Bild 30–90 (> 40 ms/Bild). Leichtmodus: DPR 1, keine Schatten, kürzerer Nebel, weniger Bäume/Segmente. Test-Hooks `window.__uvt`, `window.__ugame` nur mit `?test`.

```bash
./build.sh && ./scripts/check.sh
rm -rf _site && mkdir -p _site && for f in index.html feedback.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do [ -e "$f" ] && cp "$f" _site/; done; for d in vendor icons models js; do [ -d "$d" ] && cp -r "$d" _site/; done
./run-tests.sh _site --skip-links vendor
(cd _site && python3 -m http.server 8978 --bind 127.0.0.1) &  cd tests/playwright && npm i && URL=http://127.0.0.1:8978/index.html SHOTS=./shots/ node v2.test.js
```

---
## Früherer Stand (V1 Erde, Planet) – nur zur Einordnung

Die Erde als kleiner Planet: eine Spielfigur (Robin Hood, Magic Eric oder Holy C.) läuft, rennt und springt, sammelt Funken, löst drei Aufgaben, kleidet sich beim Händler ein und reist zur Raumstation und nach Zukunft 1. Dort baut sie die Zeitmaschine. Ende: „Fortsetzung folgt“.
Live (nach Deploy): https://rob088.github.io/universal/ · noindex, nichts wird gesendet, Spielstand nur im eigenen Browser.

## Aufbau
| Pfad | Inhalt |
|---|---|
| `index.html`, `feedback.html`, `og.png`, `manifest.webmanifest`, `sw.js`, `icons/` | Seite, Vorschaubild (WhatsApp), installierbare Web-App; Cache `universal-v2-3` |
| `main.js`, `js/` | **Gebaut** aus `src/` (`./build.sh`, esbuild). Jede Stufe ist ein eigenes Modul in `js/stages/` |
| `src/` | Quellcode (Spiel, Welt, Figuren, Stufen) |
| `ages.json`, `ages.schema.json` | Konfiguration: Figuren, Outfits, Stufen, Aufgaben. `features.raumschiff:false` schaltet das Raumschiff-Menü ab |
| `models/` | Figuren und Animationen (KayKit, CC0), Umfärbungen |
| `vendor/three.module.min.js` | Three.js 0.160.0, minifiziert |
| `legacy/raumschiff-v2/` | alter Stand mit Raumschiff und Zeitaltern (abgeschaltet, nicht Teil der Seite) |
| `scripts/check.sh`, `tools/`, `tests/`, `run-tests.sh` | Prüfpaket (Toolbot-Validator, Site-Checks); `tests/playwright/` Browser-Tests (nur lokal) |
| `.github/workflows/ci.yml` | Prüfungen, ein Pages-Upload, `concurrency`, Deploy bei Push auf `main` |

## Prüfen
```bash
./scripts/check.sh
mkdir -p _site && cp index.html feedback.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js _site/ && cp -r vendor icons models js _site/
./run-tests.sh _site --skip-links vendor
# Browser-Tests (lokal): python3 -m http.server --bind 127.0.0.1 <port>;  cd tests/playwright && npm i && BASE=http://127.0.0.1:<port>/ node earth.test.js
```
Test-Hook nur mit `?test=1`. `?lite=1` erzwingt den Leichtmodus (Schwache Handys: keine Schatten/Kanten, weniger Deko).

## Steuerung
Desktop: WASD/Pfeile gehen, Shift rennen, Leertaste springen, E handeln, Maus ziehen oder Q/R Kamera. Handy: Joystick, Symbol-Knöpfe für Springen und Handeln, einklappbare Aufgabenliste.

## Regeln
Keine Preise, keine Zahlungs- oder Meeting-Links, keine echten Personennamen, keine fremden Spiele/Assets. Quellen: `CREDITS.md`. Ara-Bezug: `DESIGN-ARA.md`.
