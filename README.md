# Universal · V7 Comic-Welt (Prototyp, interner Test)

**V7 (10.12.2026, Branch `v7`):** flacher 2D-Comic-Look statt 3D. Kräftige Tusche-Konturen, flache Cel-Farben, Comic-Panels,
Sprechblasen und Lautwörter. Zwei Welten (Moderne, Antike), sechs Startkarten, vier Elemente (Erde, Wasser, Feuer, Luft).
Alle Figuren, Gebäude und Effekte sind im Code gezeichnet (Canvas2D), keine fremden Grafiken, keine KI-Figuren.
Schrift: „Philosopher“ (SIL OFL 1.1), lokal in `assets/fonts/`, ohne externe Anfrage. noindex, keine Preise, keine Zahlung, keine externen Links.

## Spielen
Start: **Welt wählen** (Moderne oder Antike) → **Figur wählen** (Doris, Robin Hood, Simon, Christine Fee, Magic Eric, Maya) → Welt.

| | Desktop | Handy (quer) |
|---|---|---|
| Laufen | WASD oder Pfeiltasten | linke Bildhälfte ziehen (Joystick) |
| Element wirken | Taste 1 Erde · 2 Wasser · 3 Feuer · 4 Luft (nur eigene Elemente) | runde Element-Knöpfe rechts unten |
| Reden | E oder Enter, Antworten mit 1–9 | Knopf „Reden“, Antwort antippen |
| Menü | Knöpfe „Welt“ und „Figur“ oben rechts | dieselben Knöpfe |

| Element | Fähigkeit | Wirkung in der Welt | Abklingzeit |
|---|---|---|---|
| Erde | Erdwand | Felswand vor der Figur, bricht Felsen | 1,2 s |
| Wasser | Wasserstrahl | Welle, löscht Feuer | 0,9 s |
| Feuer | Feuerstoß | Flammenkegel, brennt Dornen weg, zündet Feuerschalen | 0,8 s |
| Luft | Windstoß | Böe, verweht Laub, schiebt Monster | 0,7 s |

Nur Monster nehmen Schaden (kein PvP, keine Treffer auf Verbündete). Monster kommen nach 30 s wieder.
Gespräche nutzen die vorhandenen Dialog-Bäume (`src/dialogues/data/`); der Kapitän bringt die Figur per Schiff zwischen Moderne und Antike.
Andere Figuren zeigen nur eine kurze Namens-Blase (Name · Rolle · Elemente), keine neuen Story-Texte.

## Aufbau
| Pfad | Inhalt |
|---|---|
| `src/main.js` | Einstieg, startet `src/v7/app.js` |
| `src/v7/app.js` | Startbildschirme, HUD, Touch, Spielschleife, Spielstand (lokal), Test-Hooks (`?test`) |
| `src/v7/spiel.js` | Welt laden, Bewegung, Kollision, Elemente wirken, Monster, Begleiter, Zeichnen |
| `src/v7/regeln.js` + `figuren.json` | Regeln ohne DOM: Elemente je Figur, Tasten, Abklingzeiten, Treffer, Wirkungen |
| `src/v7/zeichnen.js` | Figuren in Tusche-Optik (Stehen, 4 Laufbilder, Wirk-Pose; vorn/hinten), Katze, Wolf, Monster |
| `src/v7/welt.js`, `kulisse.js` | Kachelwelten 72×54 (Moderne, Antike), Gelände-Blöcke im Cache, Objekte |
| `src/v7/effekte.js` | Erdwand, Welle, Feuerstoß, Böe, Partikel, Lautwörter |
| `src/v7/eingabe.js`, `dialog.js`, `stil.css` | Tastatur/Joystick, Sprechblasen, Comic-Oberfläche |
| `src/save/`, `src/net/voice/` | Spielstand (Cloud-Login aus, bis eingerichtet), Sprechtaste (aus, bis eingerichtet) – unverändert |
| `assets/fonts/` | Philosopher Regular/Bold (woff2) und `OFL.txt` |
| `main.js` | **gebaut** mit `./build.sh` (esbuild, ein Bündel, keine Fremdbibliothek) |
| `tests/v7/` | Node-Tests (Regeln, Dialog, Inhalt, Schrift, repo-weite Sperrsuche) und Browser-Test mit Bildschirmfotos |

URL-Parameter: `?welt=moderne|antike&figur=doris|robinhood|simon|christine|magiceric|maya` springt direkt ins Spiel; `?test` schaltet `window.__v7` frei.

```bash
ESBUILD=npx\ -y\ esbuild@0.20.2 ./build.sh && ./scripts/check.sh
rm -rf _site && mkdir -p _site && for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do [ -e "$f" ] && cp "$f" _site/; done; for d in vendor icons models js assets; do [ -d "$d" ] && cp -r "$d" _site/; done
./run-tests.sh _site --skip-links vendor
# Browser-Test (lokal, braucht Chrome und playwright-core):
(cd _site && python3 -m http.server 8979 --bind 127.0.0.1) & cd tests/playwright && npm i && URL=http://127.0.0.1:8979/ SHOTS=./shots/ node ../v7/browser.test.cjs
```

Frühere Stände (V1 bis V6, 3D) liegen auf den Branches `main` und `v6`; Übergabe und offene Punkte zu V7 in `docs/V7-COMIC.md`.
