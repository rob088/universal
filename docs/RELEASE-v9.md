# Universal V9 · Release-Ablauf

Stand: 10.12.2026 · Branch `v9` (Basis: `main` @ `05f8b2c` = V8 live) · Diese Datei wird nicht ausgeliefert (CI kopiert keine `docs/`).

## Was ist neu in V9

**Besseres Spielgefühl**
- Ausweichen/Rolle (Leertaste/Shift, Knopf „Ausweichen“): kurze Unverwundbarkeit, Abklingzeit 0,8 s, „VORBEI!“ bei Treffern in der Rolle.
- Element-Kombos: zwei verschiedene Elemente innerhalb von 1,5 s auf denselben Wildling → Dampf (betäubt), Schlamm (verlangsamt),
  Feuersturm/Sandsturm (Fläche), Nebel, Glut. Figuren mit nur einem Element bekommen stattdessen eine Serie.
- Neue Wildlinge: Schleuderling (wirft Steine), Funkler (wirft Funken), Pflegling (heilt andere). Würfe zeigen vorher eine Ziellinie,
  die Erdwand blockt sie.
- Gefahrenstufen je Region (●–●●●●), sanfter Anstieg: mehr Leben, etwas mehr Schaden, kürzeres Ausholen.
- Neue Aufgaben-Arten in der Aufbau-Kette (12 Schritte): erkunden, sammeln, bauen, Helfer holen, Händler begleiten, Epoche, Welle halten.

**Viel größere Welt**
- 224 × 132 Kacheln je Welt (4× V8). Die V8-Karte bleibt oben links unverändert, dazu vier neue Regionen:
  Moderne: Siedlungstal, Hochgebirge, Sumpfland, Steppe · Antike: Siedlungsebene, Bergland, Pinienwald, Dünenland.
- Karte mit Nebel (Felder zu 8 × 8 Kacheln, gespeichert), Regionsnamen mit Gefahrenstufe, fünf Reisesteine für die Schnellreise.
- Gelände in 8 × 8-Blöcken vorgerendert (LRU), Objekte über ein Raster ausgewählt, ferne Lager ruhen → Desktop 60 fps.

**Siedlung und Epochen (eigene Strategie-Ebene)**
- Rohstoffe Holz, Stein, Nahrung, Kristall; Quellen mit Vorrat, die nachwachsen.
- 16 Bauplätze um das Siedlungsherz: Haus, Lager, Werkstatt, Turm, Tempel (je bis Stufe 3, Reparatur).
- Epochen: Urzeit → Antike → Mittelalter → Moderne (Kosten + nötige Gebäude, Gebäude ändern ihr Aussehen).
- Helfer: Sammler, Wächter, Bogenschützen. Befehle Folgen, Sammeln, Verteidigen, Hierher (Auswahl Alle/Typ).
- Verteidigungswellen der Wildlinge mit 20 s Vorwarnung, nur solange man im Siedlungsland ist; Gebäude werden nur beschädigt, nie zerstört.

**Vorschau auf V10**
- Knopf „V10 Vorschau“ auf dem Startbildschirm und in der Siedlungs-Tafel. Spielt außerdem einmal von selbst nach dem ersten
  Epochen-Aufstieg oder dem ersten Koloss.
- Im Code gezeichnete Reise mit einem Sternengleiter zu vier erfundenen Planeten (Sonnenfels, Smaragda, Eisperle, Wolkenhain)
  auf verschiedenen Bahnen. Überspringbar, handytauglich, mit `?lite=1` sparsam.
- Schlusstafel (reiner Text, kein Link, kein Formular, kein Kauf), genau diese Zeile:

Universal V10 · Reise zu vielen Planeten · ab 01.01.2027 · 5,99 € · nur 200 Plätze

  Das ist die einzige erlaubte Preis-Zeile im Repo; `scripts/check.sh` und die Tests lassen genau diese Zeichenkette zu.

**Speichern**
- Neue Schlüssel `universal-v9-*` (spielstand, entdeckt, ton, tutorial, reich, nebel, teaser).
- V8-Fortschritt wird beim ersten Start einmalig übernommen; die `universal-v8-*`-Schlüssel bleiben stehen.
- Service Worker: Cache `universal-v9-1`. Beim Aktivieren werden nur `universal-v6-*`, `universal-v7-*`, `universal-v8-*` und alte
  `universal-v9-*` gelöscht. **`universal-kids-*` wird nie angefasst.**

Unverändert: deutsche Oberfläche, Schrift Philosopher (lokal), keine externen Anfragen, `noindex, nofollow` + `robots.txt`,
Anmeldung aus (`src/save/supabase.json` Platzhalter, `enabled: false`), Chat lokal, sechs spielbare Karten, Siva als Begleiterin.
Keine Namen, Begriffe oder Grafiken fremder Spiele; alle Grafiken und Klänge im Code erzeugt.

## Prüfungen

```bash
./build.sh && node --check main.js && ./scripts/check.sh
./run-tests.sh _site --skip-links vendor          # inkl. V9: node --test tests/v9/regeln9.test.mjs tests/v9/inhalt.test.mjs
URL=http://127.0.0.1:8989/universal/ SHOTS=./shots node tests/v9/browser.test.cjs
V8_SITE=<V8-Paket> V9_SITE=_site node tests/v9/sw-reload.browser.cjs
# Regression: tests/v7/browser.test.cjs, tests/v7/ausbau.browser.cjs, tests/v8/browser.test.cjs
```

Anpassungen an alten Tests (nur wo V9 bewusst etwas ändert): Banner/Cache-Präfix V9 erlaubt, Welt mind. 112 × 66,
Bundle-Budget 340 KB (V8: 260 KB), Euro-Prüfung mit der einen Ausnahme, V8-Browsertest setzt die Vorschau als gesehen und
räumt beim Kampf-Test andere Wildlinge beiseite (dichtere Lager in V9), Schaden ≥ 4 (Kombo-Bonus möglich).

## Veröffentlichen im Wurzelpfad (nur nach Robins ausdrücklichem OK)

`ci.yml` bleibt unverändert. Die CI baut bei jedem Push auf `main` die Wurzel. Wie bei V8: Sicherungs-Tag, Release-Commit
mit dem Baum des geprüften V9-Stands, normaler Fast-Forward-Push, **kein Force**.

```bash
V9_SHA=<geprüfter sha auf v9>
git fetch origin
TAG=v8-live-backup-$(date +%Y%m%d-%H%M)
git tag "$TAG" origin/main && git push origin "$TAG"          # Sicherung des aktuellen main (V8)
git switch -C release-v9 origin/main
git read-tree -u --reset "$V9_SHA"                             # Dateibaum = V9_SHA
git diff --quiet origin/main -- .github/workflows/ci.yml       # ci.yml unverändert
git commit -m "V9 live: Stand von v9 @ ${V9_SHA:0:7} ersetzt V8 auf der Wurzel (Sicherung: Tag $TAG)."
test "$(git rev-parse HEAD^{tree})" = "$(git rev-parse $V9_SHA^{tree})"
git merge-base --is-ancestor origin/main HEAD                  # Fast-Forward-Prüfung
git push origin release-v9:main                                # normaler Push
gh run list -R rob088/universal --branch main --limit 3        # CI: Prüfungen → Deploy
```

Live-Check danach: Banner „Prototyp V9“, `sw.js` mit `universal-v9-1`, Startbildschirm mit „V10 Vorschau“, keine Konsolenfehler,
`noindex` vorhanden, `robots.txt` = `Disallow: /`, Universal Kids weiter erreichbar und mit eigenem Cache.

Rückweg (nur mit OK): derselbe Ablauf mit `git read-tree -u --reset "$TAG"`.

## Was V10 bräuchte (nicht gebaut)

- Planeten als eigene Karten (je Planet Gelände, Wildlinge, Aufgaben), Reise-System mit Routen und Ladezeiten.
- Eigene Speicher-Schlüssel `universal-v10-*` und Übernahme aus V9.
- Fluggerät als spielbares Element (ab V10 erlaubt), Steuerung auf Handy und Desktop.
- Für den Preis und „nur 200 Plätze“ auf der Tafel: Bezahl- und Platzvergabe außerhalb des Spiels, rechtliche Prüfung (Impressum, Widerruf,
  Preisangabe) und Robins Freigabe. Im Spiel selbst bleibt es bei der reinen Text-Tafel.
