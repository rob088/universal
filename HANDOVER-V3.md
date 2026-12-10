# Übergabe V3 (Stand 10.12.2026, Prime → Ara)

Zweig: `earth-v2` (nur lokal, **nicht gepusht**). Basis live: `6824df4` (V2.1). SW-Cache ist auf `universal-v3-0` gesetzt, Banner „Prototyp V3“.
Zweig `deities-wip` = Stand der Gottheiten vor dem Zusammenführen (bereits in `earth-v2` enthalten). Es gibt **keinen** Zweig `antike-start`: an Antike wurde nichts begonnen.

## Fertig (im Code, gebaut, getestet – siehe „Tests“)
- **Raumschiff-Start neu** (`src/tech/game.js`): Bedingung = 3 Felle gesamt (`total.fell`) + 1 Handel (`s.trades`, jeder Kauf oder Verkauf) + 5 **gesammelte** Holz (`total.holz`, nicht der Bestand; Start mit 100 Holz zählt nicht). Fortschritt im Aufgabenfeld (HUD): „Holz sammeln n/5“, „Felle jagen n/3“, „Beim Händler handeln n/1“. Ersetzt „2 Aufwertungen“. Test-Hooks: `__ugame.progress()`, `__ugame.checkUnlock()`.
- **Hook `playLaunchCutscene(done)`** (`game.js`, `defaultLaunchFade`): beim Betreten der freigeschalteten Raumstation; Standard = kurzes Abblenden. Überschreibbar mit `kit.playLaunchCutscene = (done) => {...}` oder `startGame(kit, { playLaunchCutscene })`. Inhalt (Comic) **nicht** gebaut.
- **How to play** (`src/tech/howto.js`, „?“-Knopf neben dem Karten-Knopf in `ui.js`): englisch, 5 Zeilen + Steuerzeile (Handy/PC), beim ersten Start sichtbar (`localStorage universal-howto-seen`), im Testmodus nur mit `?howto`. Die Zeile „Statues of the gods“ ersetzt den ursprünglich geplanten Absatz über benannte Figuren (die es noch nicht gibt).
- **Gottheiten als NPCs** (aus dem Pausen-Zweig): `src/js/deities.js` (SkeletonUtils-Import angepasst, Texte neutral umgeschrieben: keine Firmen-/Markennamen, keine internen Rollen), `src/tech/deityworld.js` (13 Figuren auf 5 Orten: Dorf, Aussichtspunkt, Raumstation, Waldrand, Ostwiese; Laden/Entladen nach Entfernung, Handy-Obergrenze 3, Desktop 6; Blickrichtung zur Mitte geprüft – In unserer Welt gilt `yaw = atan2(dx, dz)` zur Mitte, die Formel `faceCenterYaw` aus deities.js ist für Planetenkoordinaten; E oder Antippen = Name + Info; Kartenmarker „Gottheiten“ in `icons.js`). Zusammenfassen kleiner Robenteile im Leichtmodus (`mergeStatic`): **zuletzt geändert, nur kurz geprüft**.
- **Namensfreigabe** (`tests/blocked-lists.js`): Christine Fee, Simon, Levent, Erik sind freigegeben („freigegeben von Robin 10.12.2026“); gesperrt bleiben der in `tests/blocked-lists.js` geführte Name und alle Spiel-/Markennamen. Neue Sperrliste auch in `scripts/check.sh` (Punkt 5b: Inhalt **und** Dateinamen, ohne `tests/`, `legacy/`). Testfixtures dafür auf den gesperrten Namen umgestellt.

## Teilweise
- Gottheiten: **Leistung** auf dem Handy noch nicht auf V2.1-Niveau. Im Software-Renderer kostet eine geladene Figur ca. 20–45 % fps (viele Skinned Meshes). Messskript: `/workspace/universal-v2-tech/tests/perf22.js` (`U=<URL> PHONE=1 node …`, Vergleich mit V2.1 per `git archive 6824df4`). Wenn nötig `createDeityWorld` in `src/main.js` hinter ein Flag legen (`?gottheiten=0` o. ä.) oder `cap` in `deityworld.js` (`conf()`) senken.

## Nicht begonnen
- Heldenlook (Toon-/Rim-Shader, Proportionen, Umhang, Kapuze), bessere Animationen (Idle-Varianten, Bogen spannen, Händlergeste, Zauber, Flügelschlag), niedrigere Update-Rate für ferne Figuren im Leichtmodus. Ansatzpunkte: `src/js/chars.js` (`pbr()` → Toon-Material, Knochenskalierung nach `mixer.update` in `Figure.update`, vorhandene Clips in `models/v2/anims_h.glb`: Idle_Loop, Idle_Talking_Loop, Walk_Loop, Jog_Fwd_Loop, Sprint_Loop, Pistol_Aim_Neutral, Pistol_Shoot, Sword_Attack, Spell_Simple_Shoot, Interact, PickUp_Table, Roll u. a.).
- Neue Figuren Christine Fee, Simon (Dreadlocks), Levent (schwarzer Magier), Erik (Hüter des Lichts), Stella, Krähe auf der Schulter, Handgelenksklinge; `ages.json` kennt `kriegerin` und `hippie` („Bald“).
- Fähigkeitsleiste (Bogen, Axt, Sprint, eigene Fähigkeit), Axt-Neubau, Aufträge/Missionen-Panel, Ordenshaus und Initiation durch Erik, Krähenflug, Regionen, Händler-Dialog (`traderBrain.reply`, `lore.js`), optionaler WebLLM-Händler, Gottheiten-Animation.
- V3.1 „Antike“: Ara.

## Bauen und testen
```
cd /workspace/universal-earth-repo
./build.sh                                   # esbuild -> main.js (npx esbuild@0.20.2)
bash scripts/check.sh                        # noindex, robots, Preise/Zahlung, Sperrnamen, SW-Version
rm -rf _site && mkdir _site && for f in index.html feedback.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do [ -e "$f" ] && cp "$f" _site/; done; for d in vendor icons models js; do cp -r "$d" _site/; done
./run-tests.sh _site --skip-links vendor
(cd _site && python3 -m http.server 8978 --bind 127.0.0.1 &)
cd tests/playwright && URL=http://127.0.0.1:8978/ SHOTS=<Ordner>/ NODE_PATH=/workspace/universal-smoke/node_modules node v2.test.js
```
Playwright: `playwright-core` + `/usr/bin/google-chrome` (Software-Renderer, daher sehr niedrige fps; Schwellen im Test sind darauf angepasst).

## Sperrliste (immer beachten)
Nie im Code, in Kommentaren, Dateinamen, Credits oder Commit-Texten: Spielnamen/Hersteller (siehe `tests/blocked-lists.js`), Firmenmarken, der gesperrte Personen-/Firmenname aus `blocked-lists.js`, keine Preise/Zahlungs-/Meeting-Links, keine internen Pfade, `noindex` + `robots.txt Disallow: /` bleiben. Namen Christine Fee, Simon, Levent, Erik nur als Figurenbeschriftung (freigegeben).

## Tests (Stand beim Übergeben)
Siehe unten (vom Übergebenden eingetragen).

- `scripts/check.sh`: grün. `./run-tests.sh _site --skip-links vendor`: grün (Site-Checks, 23 Negativtests, Config).
- `tests/playwright/v2.test.js` (Desktop + iPhone 13 + Gottheiten): **93 OK, 0 FEHL** (im Software-Renderer; erster Lauf hatte 1 Fehler, ein zu strenger Test auf eine bestimmte Figur – auf „irgendeine Dorf-Figur“ geändert). Danach nur noch eine Textzeile im How-to-Panel geändert und neu gebaut (check.sh und run-tests erneut grün, Playwright nicht erneut).
- Messwerte (Software-Renderer, nicht auf echtem Handy): Handy-Leichtmodus ohne Gottheiten 275 992 Dreiecke / 136 Aufrufe / 14 fps; mit Gottheiten in der Nähe 277 224 / 119 / 12 fps. Frühere Einzelmessung: Waldrand mit einer Figur 12,8 fps statt 24,5–26.
- Screenshots: `/workspace/universal-v2-tech/shots/site-v22/` (u. a. `desktop-howto.png`, `iphone-howto.png`, `iphone-gottheiten-start.png`).
