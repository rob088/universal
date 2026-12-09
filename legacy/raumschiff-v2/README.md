# Raumschiff-Prototyp (nur lokal)

Interner Test, nicht veröffentlicht. Visueller Stil: „Fantasy-Game“ (eigene Formen und Farben, keine fremden Assets). Kein Build-Schritt, Three.js liegt in `vendor/`.

## Starten
```
# im Projektordner
python3 -m http.server 8765
```
Dann `http://localhost:8765/` öffnen (nicht per `file://`, wegen Modulen und `ages.json`).

## Steuerung
- Laufen: WASD oder Pfeiltasten (links/rechts = drehen, oben/unten = vor/zurück)
- Handy: Joystick unten links
- Geist ansprechen: E, Klick/Tippen auf den Geist oder Knopf „Ansprechen“
- Schiff: leuchtende Kugel (unten rechts, am Handy unten mittig), Taste B oder Esc

## Dateien
- `index.html`, `main.js` – Szene, Steuerung, HUD, Schiff-Ansicht
- `ages.json` – 9 Zeitalter; nur „spielbar“ ist wählbar (derzeit Steinzeit). Unbekannte Felder werden ignoriert.
- `feedback.html` – Feedback-Seite (nur Anzeige, speichert und sendet nichts)
- `vendor/three.module.js` – Three.js 0.160.0

## App-Steuerung / PWA
- `manifest.webmanifest` (fullscreen/standalone, `start_url` und `scope` = `./`), Icons in `icons/` (selbst erzeugt), `sw.js` (Cache `raumschiff-v3`, räumt alte Caches beim Aktivieren, skipWaiting + clients.claim). Nur relative Pfade, läuft in jedem Unterordner (z. B. `/raumschiff-test/`).
- Bei Dateiänderungen die Versionsnummer in `sw.js` (`CACHE`) erhöhen.
- Rechte Bildschirmhälfte ziehen = Kamera drehen (Maus: überall ziehen). Vollbild-Knopf oben rechts, wo der Browser es erlaubt (iPhone-Safari: „Zum Home-Bildschirm“ nutzen).

## Optionen
- `?lite=1` – leichter Modus (Pixelratio 1, weniger Dekor, keine Schatten). Greift automatisch bei höchstens 2 CPU-Kernen.
- `?joy=1` – Joystick auch am Desktop zeigen.

## Runde 2 (v2)
- Fortbewegung: Laufen, Reiten (Pferd, Taste R oder Knopf „Pferd“), Fliegen (Adler, Taste F oder Knopf „Adler“; Leertaste/▲ steigen, Shift/▼ sinken). Welche Arten ein Planet erlaubt, steht in `movement` (Status „spielbar“).
- `specialPlanets` in `ages.json`: Adler-Planet (Flug), Figuren-Planet (Figur 1–3), Spirit-Planet (begehbar), Tools-Planet (Werkzeug 1–3, „bald verfügbar“), Goldener Coaching-Planet (Zeiten nur als Text). Im Schiff unter „Besondere Planeten“ wählbar.
- Magier als NPC mit Sprechblase (Steinzeit, Adler-, Spirit-Planet), Daten in `planetEncounters` (figure „magier“).
- Karte „Geschichte – bald verfügbar“ im Schiff (nur Anzeige).
- Zeitalter „im Ausbau“/„später“ bleiben gesperrt.

## Stand
Fortschritt der Stationen liegt im localStorage des Browsers. Daten passen zu Toolbots Schema (`validate-config.js`: gültig).
