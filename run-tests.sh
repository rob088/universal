#!/usr/bin/env bash
# Lokale Prüfungen für die Universal-Seite. Veröffentlicht nichts, ändert nichts im geprüften Verzeichnis.
# Aufruf: ./run-tests.sh <site-dir> [--skip ordner1,ordner2]
#   1. eigene erweiterte Config  ages.extended.json
#   2. Site-Checks im angegebenen Verzeichnis (Leak, Preis, Zahlung, Meeting-Links, Sperrnamen, fremde Spiele,
#      noindex, Größen, lokale Links, ages.json im Verzeichnis)
#   3. Negativtests (Fixtures müssen rot/grün wie erwartet sein)
#   4. V7-Tests (Regeln, Dialog, Inhalt, Schrift, Sperrsuche über das ganze Repo)
#   5. V8-Tests (Kampf- und Stufenregeln, Aufträge, Service Worker, Paket)
#   6. V9-Tests (Siedlung, Epochen, Helfer, Wellen, große Welt, Nebel, V10-Vorschau, Service Worker)
# Exit 0 = keine Fehler (Warnungen erlaubt), 1 = Fehler, 2 = Aufrufproblem
set -uo pipefail
cd "$(dirname "$0")"
SITE="${1:-}"
if [ -n "$SITE" ]; then SITE="$(cd "$SITE" 2>/dev/null && pwd || echo "$SITE")"; fi
if [ -z "$SITE" ] || [ ! -d "$SITE" ]; then echo "Aufruf: ./run-tests.sh <site-dir> [--skip a,b]"; exit 2; fi
shift
fail=0
step(){ echo; echo "== $1"; shift; if "$@"; then echo "-> OK"; else echo "-> FEHLER"; fail=1; fi; }
# Eigene erweiterte Config nur prüfen, wenn sie im Repo liegt (ages.extended.json wurde bewusst nicht übernommen).
if [ -f ages.extended.json ]; then
  step "Config: ages.extended.json" node tools/validate-config.js ages.extended.json
else
  echo; echo "== Config: ages.extended.json nicht im Repo – übersprungen"
fi
if [ -f "$SITE/ages.json" ]; then
  step "Config: $SITE/ages.json" node tools/validate-config.js "$SITE/ages.json"
else
  echo; echo "== Config: $SITE/ages.json nicht vorhanden (V1 hat keine Zeitalter-Liste) – übersprungen"
fi
step "Site-Checks: $SITE" node tests/site-checks.js "$SITE" "$@"
step "Negativtests (Fixtures)" node tests/negative.test.js
# V7: Regeln, Dialog-Ablauf, Inhalt/Paket, Schrift, repo-weite Sperrsuche, Erkunden und Chat (Node, ohne Browser)
step "V7-Tests (tests/v7)" node --test tests/v7/regeln.test.mjs tests/v7/dialog.test.mjs tests/v7/inhalt.test.mjs tests/v7/entdecken.test.mjs tests/v7/chat.test.mjs
step "V8-Tests (tests/v8: Kampf, Aufträge, Paket)" node --test tests/v8/regeln8.test.mjs tests/v8/fortschritt.test.mjs tests/v8/inhalt.test.mjs
step "V9-Tests (tests/v9: Siedlung, Epochen, große Welt, Vorschau, Paket)" node --test tests/v9/regeln9.test.mjs tests/v9/inhalt.test.mjs
step "MMO-Protokoll (tests/mmo)" node --test tests/mmo/protocol.test.mjs
step "Anmeldung und Cloud-Spielstand (tests/v6/login.test.mjs, aus v6)" node tests/v6/login.test.mjs
echo
if [ $fail = 0 ]; then echo "ALLE PRÜFUNGEN GRÜN"; else echo "PRÜFUNGEN MIT FEHLERN"; fi
exit $fail
