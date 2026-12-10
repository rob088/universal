# Universal V8 · Release-Ablauf

Stand: 10.12.2026 · Branch `v8` (Basis: `v7` @ `b78f20c`, von Ara geprüft) · Diese Datei wird nicht ausgeliefert (CI kopiert keine `docs/`).

## Ziel

V8 ist die spielerische Version (Aufträge, Elementkampf, Stufen, Kolosse). Sie soll **später V7 im Wurzelpfad**
`https://rob088.github.io/universal/` ablösen. V7 (Kinderversion) zieht vorher in ein eigenes Repo **Universal Kids**
(`rob088/universal-kids`, wird an anderer Stelle erledigt).

Feste Regeln:
- Nichts geht live ohne **Robins ausdrückliches OK** (in seinen eigenen Worten, nicht über einen anderen Bot).
- Der Austausch im Wurzelpfad passiert **erst, wenn Universal Kids live ist** und der Link geprüft ist (HTTP 200).
- Vor dem Austausch wird der aktuelle `main` mit einem **Sicherungs-Tag** gesichert.
- Veröffentlicht wird nur ein **festgelegter Commit (SHA)**, nie ein beweglicher Branch-Kopf. **Kein Force-Push.**

## Release-Plan

| Schritt | Was | Wer / Freigabe |
|---|---|---|
| 1. Branch | Arbeit nur auf `v8`. `main` und `v7` bleiben unberührt. | Prime |
| 2. Lokale Vorschau | Bau, alle Prüfungen, Vorschau unter `/universal/` (wie Pages), Bildschirmfotos, Neulade-Test V7 → V8 | Prime, Prüfung Ara |
| 3. SHA festlegen | Geprüften Commit auf `v8` notieren, z. B. `V8_SHA=<sha>` | Ara |
| 4. Voraussetzung | Universal Kids ist live und erreichbar | Robin / zuständiger Bot |
| 5. OK von Robin | „Ja, V8 ersetzt V7 auf der Wurzel, Stand `<sha>`“ | **Robin** |
| 6. Sicherung | Tag auf den aktuellen `main` | Prime |
| 7. Veröffentlichen | Release-Commit auf `main` mit dem Baum von `V8_SHA`, normaler Push (Fast-Forward). CI prüft und stellt bereit. | Prime |
| 8. Live-Check | Checkliste unten, Ergebnis an Robin, Ara und den Raum | Prime |

Rückweg: `main` auf den Baum des Sicherungs-Tags zurücksetzen, ebenfalls als neuer Commit mit normalem Push (siehe unten).

## Bau- und Deploy-Schritte

### 1. Branch und Bau (lokal)

```bash
git clone https://github.com/rob088/universal.git v8-release && cd v8-release
git switch v8
./build.sh                  # esbuild bündelt src/ → main.js (eine Datei, ohne Fremdbibliothek)
git status --short          # muss leer sein: das eingecheckte main.js entspricht dem Quellstand
node --check main.js
./scripts/check.sh          # noindex, robots, Preis-/Zahlungs-Sperre, Sperrnamen, Manifest, Service Worker, relative Pfade
```

### 2. Paket wie in der CI bauen und prüfen

`ci.yml` kopiert genau diese Dateien nach `_site/`:

```bash
mkdir -p _site
for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do [ -e "$f" ] && cp "$f" _site/; done
for d in vendor icons models js assets; do [ -d "$d" ] && cp -r "$d" _site/; done
./run-tests.sh _site --skip-links vendor      # Site-Checks, Negativtests, V7-Tests, V8-Tests, Anmelde-Test
```

### 3. Lokale Vorschau unter `/universal/`

```bash
mkdir -p /tmp/vorschau && ln -sfn "$PWD/_site" /tmp/vorschau/universal
cd /tmp/vorschau && python3 -m http.server 8988 --bind 127.0.0.1
# Browser: http://127.0.0.1:8988/universal/
URL=http://127.0.0.1:8988/universal/ SHOTS=./shots node tests/v8/browser.test.cjs
V7_SITE=<ordner mit V7-Paket> V8_SITE=_site SHOTS=./shots node tests/v8/sw-reload.browser.cjs
```

Die V7-Browsertests laufen unverändert weiter (`tests/v7/browser.test.cjs`, `tests/v7/ausbau.browser.cjs`).

### 4. Veröffentlichen im Wurzelpfad (erst nach Robins OK und wenn Universal Kids live ist)

Keine Änderung an `ci.yml` nötig: Die CI baut bei jedem Push auf `main` die Wurzel aus dem Repo-Stand.
`v8` ist kein Nachfahre von `main`, deshalb wird (wie beim V7-Austausch) ein **Release-Commit auf `main`** gebaut,
dessen Dateibaum genau `V8_SHA` entspricht. Das ist ein Fast-Forward von `main`, ohne Force.

```bash
V8_SHA=<geprüfter sha auf v8>
git fetch origin
git tag v7-live-backup-$(date +%Y%m%d-%H%M) origin/main      # Sicherung des aktuellen main
git push origin --tags
git switch -C release-v8 origin/main
git read-tree -u --reset "$V8_SHA"                           # Dateibaum = V8_SHA
git commit -m "V8 live: Stand von v8 @ ${V8_SHA:0:7} ersetzt V7 auf der Wurzel (Sicherung: Tag v7-live-backup-…). Baum identisch mit ${V8_SHA:0:7}."
test "$(git rev-parse HEAD^{tree})" = "$(git rev-parse $V8_SHA^{tree})"   # Baum wirklich gleich
git merge-base --is-ancestor origin/main HEAD                # Fast-Forward-Prüfung
git push origin release-v8:main                              # normaler Push, kein --force
gh run list -R rob088/universal --branch main --limit 3      # CI abwarten (Prüfungen → Deploy)
```

Rückweg (nur mit OK): gleicher Ablauf mit `git read-tree -u --reset v7-live-backup-…`.

### 5. MIME-Typen, Pfade, Service Worker

- GitHub Pages liefert passend aus: `.html` text/html, `.js` text/javascript, `.webmanifest` application/manifest+json,
  `.woff2` font/woff2, `.png` image/png. Der lokale Server (`python3 -m http.server`) liefert dieselben Typen.
- Alle Pfade sind relativ (`./main.js`, `./sw.js`, `./assets/…`), `manifest.webmanifest` hat `start_url`/`scope`/`id` = `./`.
  Damit läuft dieselbe Datei unter `/universal/` und in jeder lokalen Vorschau.
- Keine Importmap nötig: V8 ist ein einziges ES-Modul (`main.js`) ohne Fremdbibliothek, `vendor/` gibt es nicht.
  Falls je eine Bibliothek dazukommt: lokal in `vendor/`, Importmap im `<head>` **vor** `<link rel="modulepreload">`.
- Service Worker `sw.js`: Cache `universal-v8-N` (Präfix `universal-v8-`). Beim Aktivieren löscht er alte eigene V8-Caches
  und die abgelösten Präfixe `universal-v7-` und `universal-v6-` (gleicher Scope `/universal/`). Andere Caches bleiben.
  **Wichtig für Universal Kids:** Caches gehören zum Origin `rob088.github.io`, nicht zum Pfad. Universal Kids sollte darum ein
  eigenes Präfix nutzen (z. B. `universal-kids-`), sonst räumt V8 dessen Offline-Cache mit ab (online läuft es trotzdem, Netz zuerst).
- Bei jeder Dateiänderung die Nummer in `CACHE` erhöhen.

## Smoke-Test-Checkliste (vor dem OK lokal, nach dem Push live)

### Desktop (1280×720)
- [ ] Seite lädt ohne Fehler in der Konsole, Banner „Prototyp V8“, Schrift Philosopher
- [ ] `noindex, nofollow` im Kopf, `robots.txt` mit `Disallow: /`
- [ ] Keine Anfrage an fremde Server (Netzwerk-Tab: nur `rob088.github.io/universal/…`)
- [ ] Weltwahl → Figurwahl (sechs Karten wie in V7) → Spiel; Einführung „So spielst du“ erscheint beim ersten Mal
- [ ] Siva gibt den ersten Auftrag, Zielzeile oben, gelber Pfeil zeigt zum Ziel
- [ ] Tasten 1–4 wirken, Abklingen sichtbar; Gegner zeigen ihr Element, Schwäche-Treffer zeigen „STARK!“ und doppelte Zahl
- [ ] Gegner jagen, holen mit rotem „!“ aus, treffen erst danach; Herzen sinken, roter Rand
- [ ] Erschöpft → „Zurück zum Rastplatz“, volle Herzen
- [ ] Stufe steigt (Meldung „Stufe N!“), Q öffnet das Auftragsbuch
- [ ] Koloss erscheint am Ende der Kette, Boss-Balken, Sieg → Bilanz (Zeit, Gegner, Funde, EP, Stufe)
- [ ] Bildrate ≥ 30 fps (mit `?lite=0` messen: `?test&lite=0`, Wert in `__v7.zustand().fps`)
- [ ] Anmeldung bleibt aus (Platzhalter in `src/save/supabase.json`, `enabled: false`), kein Anmeldeknopf sichtbar

### Handy (iPhone 390×844, `?lite=1`)
- [ ] Reduzierte Auflösung (Leinwand in CSS-Pixeln, DPR 1)
- [ ] Joystick links: Figur läuft; Element-Knöpfe rechts wirken per Tippen
- [ ] Anmeldeknopf-Bereich (nur Vorschau `?test&login-vorschau`) liegt oben rechts, nie im Joystick-Bereich
- [ ] Zielzeile, Mini-Karte, Figurkarte und Knöpfe überlappen nicht; Zielzeile antippen öffnet das Auftragsbuch
- [ ] Schrift und Grafik laden (WebGL/Medien gibt es in V8 nicht: Canvas2D, alle Bilder im Code gezeichnet)
- [ ] Ton erst nach dem ersten Tippen (Browser-Regel), im Auftragsbuch abschaltbar

### Neulade-Test (Besucher mit altem V7)
- [ ] V7 öffnen (Service Worker aktiv, Cache `universal-v7-*`), dann V8 ausliefern und neu laden
- [ ] Erstes Neuladen zeigt V8 (Netz zuerst), danach nur noch Cache `universal-v8-*`, keine `universal-v7-*`
- [ ] Ein Service Worker mit Scope `/universal/`, fremde Caches bleiben
- [ ] Universal Kids im eigenen Pfad danach noch erreichbar (eigener Scope)

Automatisch: `tests/v8/browser.test.cjs` (Desktop und iPhone) und `tests/v8/sw-reload.browser.cjs`.

## Was V8 enthält (kurz)

- **Aufträge:** je Welt eine Kette mit sechs Schritten von Siva (Begleiterin): Moderne „Ärger rund ums Dorf“ (endet mit dem
  Sturmkoloss bei der Windmühle), Antike „Unruhe an der Küste“ (Glutkoloss beim Theater). Zielzeile, Zielpfeil, Auftragsbuch (Q).
- **Elementkampf:** vier Gegnerarten mit Element (Glutling/Feuer, Pfützling/Wasser, Böling/Luft, Brocken/Erde).
  Kreis: Wasser > Feuer > Luft > Erde > Wasser. Schwäche ×2, gleiches Element „zäh“ (halb). Gegner streifen, jagen, holen aus,
  treffen; Treffer unterbrechen das Ausholen. Erdwand blockiert Gegner. Kein PvP, kein Treffer auf Verbündete, kein Blut.
- **Spielfigur:** Herzen, kurze Schutzzeit nach Treffern, Rückstoß, Erholung außerhalb des Kampfes, Funde heilen,
  Erschöpfung → Rastplatz (zuletzt besuchter Ort).
- **Fortschritt:** EP für Gegner, Funde, Orte, Hindernisse und Auftragsschritte; Stufen bringen mehr Schaden, mehr Herzen
  und Elementkraft II/III (kürzere Abklingzeit).
- **Speichern:** lokal unter `universal-v8-spielstand`, `universal-v8-entdeckt`, `universal-v8-ton`, `universal-v8-tutorial`.
  Die alten Schlüssel und Ereignisnamen (`element:gebaendigt`, `monster:besiegt`, `welt:wandel` …) bleiben unverändert.
