# Übergabe V3 (Stand 10.12.2026, Prime → Ara)

Zweig: `earth-v2` (nur lokal, **nicht gepusht**). Basis live: `6824df4` (V2.1). SW-Cache ist auf `universal-v3-1` gesetzt, Banner „Prototyp V3.1“.
Zweig `deities-wip` = Stand der Gottheiten vor dem Zusammenführen (bereits in `earth-v2` enthalten). Es gibt **keinen** Zweig `antike-start`: an Antike wurde nichts begonnen.

## Fertig (im Code, gebaut, getestet – siehe „Tests“)
- **Fluggerät (in V6 entfernt)-Ablauf (Robins Entscheidung, `src/tech/ship.js`, eingebunden in `game.js`)**: Kein Start ins All, keine Station (in V6 entfernt) mehr. Freischaltung unverändert: 3 Felle gesamt (`total.fell`) + 1 Handel (`s.trades`) + 5 **gesammelte** Holz (`total.holz`); Fortschritt im Aufgabenfeld; `unlocked.station` im Spielstand bleibt als Schlüssel (Antike-Modul liest ihn). Ablauf: am Landeplatz „E · Ins Fluggerät (in V6 entfernt) einsteigen“ (Handy: Interagieren-Knopf) → senkrechter Start → **freier Flug über die Erde**: PC `WASD` fliegen, Maus ziehen = Kamera (Blick nach oben + W = steigen, nach unten = sinken), `Leertaste` hoch, `C` runter, `Shift` schneller, `E` landen, `N` = Nach Antike. Handy: Joystick (im Flug automatisch an), Knöpfe „Hoch“/„Runter“ (gedrückt halten), „Landen (E)“. Landen sucht einen freien Platz (keine Bäume/Felsen/Gebäude), das Schiff bleibt dort geparkt (Karte und Einsteigen-Hinweis folgen), die Figur steigt daneben aus. Weltgrenze, Geländeabstand (mind. 4 m) und gesperrte Gebiete halten das Schiff im Spielfeld.
- **„Nach Antike fliegen“**: Knopf im Flug (oder `N`) → kurze Flug-Animation (Schiff beschleunigt und steigt, Sternenstrahlen, Abblenden; ca. 2,6 s, Leichtmodus 1,8 s) → globaler Einsprung `window.travelToAntike()`. Gibt der Aufruf `false` zurück oder wirft er, fliegt man weiter. **Ist `window.travelToAntike` nicht definiert** (Platzhalter bis zum Antike-Modul): HUD-Hinweis „Antike kommt bald“, Schiff fliegt zurück an die Flugposition und landet auf der Erde. `travelToEarth()` liefert das Antike-Modul (Ara); sie ist nicht Teil dieses Zweigs. Die Animation lässt sich ersetzen: `kit.playFlightAnimation = (done) => {...}` oder `startGame(kit, { playFlightAnimation })` (ersetzt den alten Einsprung `playLaunchCutscene(done)`, der entfernt ist). „Zukunftsgebiet (in V6 entfernt)“ (lila Planet) und die Gottheiten-Planeten sind geparkt: das Gebiet bleibt verborgen und gesperrt, nichts davon wird freigeschaltet.
- **Technik**: `kit.setVehicle(v)` in `src/tech/index.js` (Fahrzeug übernimmt Bewegung und Kamerabezug, Joystick erzwungen, Bodeninteraktion aus); `InteractionSystem.suspended`; `cam.maxDist`. Test-Hooks: `__ugame.ship` (`state`, `pos`, `board()`, `land()`, `flyToAntike()`, `_fly()`, `_reset()`), `__ugame.progress()`, `__ugame.checkUnlock()`.
- **How to play** (`src/tech/howto.js`, „?“-Knopf neben dem Karten-Knopf in `ui.js`): englisch, 6 Zeilen (inkl. Fluggerät (in V6 entfernt) und „Nach Antike fliegen“) + Steuerzeile (Handy/PC, mit Flugsteuerung), beim ersten Start sichtbar (`localStorage universal-howto-seen`), im Testmodus nur mit `?howto`. Die Zeile „Statues of the gods“ ersetzt den ursprünglich geplanten Absatz über benannte Figuren (die es noch nicht gibt).
- **Gottheiten als NPCs** (aus dem Pausen-Zweig): `src/js/deities.js` (SkeletonUtils-Import angepasst, Texte neutral umgeschrieben: keine Firmen-/Markennamen, keine internen Rollen), `src/tech/deityworld.js` (13 Figuren auf 5 Orten: Dorf, Aussichtspunkt, Station (in V6 entfernt), Waldrand, Ostwiese; Laden/Entladen nach Entfernung, Handy-Obergrenze 3, Desktop 6; Blickrichtung zur Mitte geprüft – In unserer Welt gilt `yaw = atan2(dx, dz)` zur Mitte, die Formel `faceCenterYaw` aus deities.js ist für Planetenkoordinaten; E oder Antippen = Name + Info; Kartenmarker „Gottheiten“ in `icons.js`). Zusammenfassen kleiner Robenteile im Leichtmodus (`mergeStatic`): **zuletzt geändert, nur kurz geprüft**.
- **Namensfreigabe** (`tests/blocked-lists.js`, `releasedNames`): freigegeben sind genau Magic Eric (mit c), Christine Fee, Robin Hood, Doris, Simon (Robin, 10.12.2026). Alle anderen Personennamen bleiben gesperrt; die Krähenhüterin erscheint nur unter dieser Rolle. Die Schreibweise „Eric“ wird in `scripts/check.sh` geprüft (Altform = Fehler). Gesperrte Namen, Spiele und Marken stehen zusammengesetzt in `tests/blocked-lists.js` (Wortgrenzen, ohne Groß-/Kleinschreibung; u. a. auch fremde Serien-Namen) und werden in `scripts/check.sh` (Punkt 5b: Inhalt **und** Dateinamen, ohne `tests/`, `legacy/`) sowie in `tests/site-checks.js` geprüft. Zusätzlich prüft `tests/negative.test.js`, dass genau diese fünf Namen freigegeben sind.

## Teilweise
- Gottheiten: **Leistung** auf dem Handy noch nicht auf V2.1-Niveau. Im Software-Renderer kostet eine geladene Figur ca. 20–45 % fps (viele Skinned Meshes). Messskript: `/workspace/universal-v2-tech/tests/perf22.js` (`U=<URL> PHONE=1 node …`, Vergleich mit V2.1 per `git archive 6824df4`). Neu: `?gottheiten=0` schaltet `createDeityWorld` ab (Flag in `src/main.js`, Standard = an) oder `cap` in `deityworld.js` (`conf()`) senken.

## Nicht begonnen
- Heldenlook (Toon-/Rim-Shader, Proportionen, Umhang, Kapuze), bessere Animationen (Idle-Varianten, Bogen spannen, Händlergeste, Zauber, Flügelschlag), niedrigere Update-Rate für ferne Figuren im Leichtmodus. Ansatzpunkte: `src/js/chars.js` (`pbr()` → Toon-Material, Knochenskalierung nach `mixer.update` in `Figure.update`, vorhandene Clips in `models/v2/anims_h.glb`: Idle_Loop, Idle_Talking_Loop, Walk_Loop, Jog_Fwd_Loop, Sprint_Loop, Pistol_Aim_Neutral, Pistol_Shoot, Sword_Attack, Spell_Simple_Shoot, Interact, PickUp_Table, Roll u. a.).
- Neue Figuren Christine Fee, Simon (Dreadlocks), Doris, Magic Eric (Hüter des Lichts), die Krähenhüterin (nur als Rolle), Krähe auf der Schulter, Handgelenksklinge; `ages.json` kennt `kriegerin` und `hippie` („Bald“).
- Fähigkeitsleiste (Bogen, Axt, Sprint, eigene Fähigkeit), Axt-Neubau, Aufträge/Missionen-Panel, Ordenshaus und Initiation durch Magic Eric, Krähenflug, Regionen, Händler-Dialog (`traderBrain.reply`, `lore.js`), optionaler WebLLM-Händler, Gottheiten-Animation.
- V3.1 „Antike“: Ara.

## Bauen und testen
```
cd /workspace/universal-earth-repo
./build.sh                                   # esbuild -> main.js (npx esbuild@0.20.2)
bash scripts/check.sh                        # noindex, robots, Preise/Zahlung, Sperrnamen, SW-Version
rm -rf _site && mkdir _site && for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do [ -e "$f" ] && cp "$f" _site/; done; for d in vendor icons models js; do cp -r "$d" _site/; done
./run-tests.sh _site --skip-links vendor
(cd _site && python3 -m http.server 8978 --bind 127.0.0.1 &)
cd tests/playwright && URL=http://127.0.0.1:8978/ SHOTS=<Ordner>/ NODE_PATH=/workspace/universal-smoke/node_modules node v2.test.js
```
Playwright: `playwright-core` + `/usr/bin/google-chrome` (Software-Renderer, daher sehr niedrige fps; Schwellen im Test sind darauf angepasst).

## Sperrliste (immer beachten)
Nie im Code, in Kommentaren, Dateinamen, Credits oder Commit-Texten: Spielnamen/Hersteller, fremde Serien- und Figurennamen, Firmenmarken und nicht freigegebene Personennamen (vollständige Liste: `tests/blocked-lists.js`), keine Preise/Zahlungs-/Meeting-Links, keine internen Pfade, `noindex` + `robots.txt Disallow: /` bleiben. Freigegebene Namen (nur diese fünf): Magic Eric, Christine Fee, Robin Hood, Doris, Simon.

## Tests (Stand beim Übergeben)
Siehe unten (vom Übergebenden eingetragen).

- `scripts/check.sh`: grün. `./run-tests.sh _site --skip-links vendor`: grün (Site-Checks, 23 Negativtests, Config).
- `tests/playwright/v2.test.js` (Desktop + iPhone 13 + Gottheiten): **93 OK, 0 FEHL** (im Software-Renderer; erster Lauf hatte 1 Fehler, ein zu strenger Test auf eine bestimmte Figur – auf „irgendeine Dorf-Figur“ geändert). Danach nur noch eine Textzeile im How-to-Panel geändert und neu gebaut (check.sh und run-tests erneut grün, Playwright nicht erneut).
- Messwerte (Software-Renderer, nicht auf echtem Handy): Handy-Leichtmodus ohne Gottheiten 275 992 Dreiecke / 136 Aufrufe / 14 fps; mit Gottheiten in der Nähe 277 224 / 119 / 12 fps. Frühere Einzelmessung: Waldrand mit einer Figur 12,8 fps statt 24,5–26.
- Screenshots: `/workspace/universal-v2-tech/shots/site-v22/` (u. a. `desktop-howto.png`, `iphone-howto.png`, `iphone-gottheiten-start.png`).
