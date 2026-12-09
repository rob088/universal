# Universal · Erde (Prototyp, interner Test)

Die Erde als kleiner Planet: eine Spielfigur (Robin Hood, Magic E oder Holy C.) läuft, rennt und springt, sammelt Funken, löst drei Aufgaben, kleidet sich beim Händler ein und reist zur Raumstation und nach Zukunft 1. Dort baut sie die Zeitmaschine. Ende: „Fortsetzung folgt“.
Live (nach Deploy): https://rob088.github.io/universal/ · noindex, nichts wird gesendet, Spielstand nur im eigenen Browser.

## Aufbau
| Pfad | Inhalt |
|---|---|
| `index.html`, `feedback.html`, `og.png`, `manifest.webmanifest`, `sw.js`, `icons/` | Seite, Vorschaubild (WhatsApp), installierbare Web-App; Cache `universal-v2-1` |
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
