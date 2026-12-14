#!/usr/bin/env bash
# Lokale Prüfungen für den Universal-Prototyp (spiegelt .github/workflows/ci.yml).
# Nur Prüfung: veröffentlicht nichts, legt kein Repo an.
set -u
cd "$(dirname "$0")/.." || exit 2
fail=0
ok()  { echo "OK    $*"; }
bad() { echo "FEHL  $*"; fail=1; }

# 1) index.html vorhanden
if [ -f index.html ]; then ok "index.html vorhanden"; else bad "index.html fehlt"; fi

# 2) noindex auf jeder .html
html_count=0
while IFS= read -r -d '' f; do
  html_count=$((html_count+1))
  if grep -qiE '<meta[^>]+name=["'"'"']robots["'"'"'][^>]*content=["'"'"'][^"'"'"']*noindex' "$f"; then
    ok "noindex in $f"
  else
    bad "kein <meta name=\"robots\" ... noindex> in $f"
  fi
done < <(find . -path ./.git -prune -o -path ./_site -prune -o -path ./tests -prune -o -type f -name '*.html' -print0)
[ "$html_count" -eq 0 ] && bad "keine .html-Datei gefunden"

# 3) robots.txt sperrt alles
if [ -f robots.txt ] && grep -qiE '^[[:space:]]*Disallow:[[:space:]]*/[[:space:]]*$' robots.txt; then
  ok "robots.txt: Disallow: /"
else
  bad "robots.txt fehlt oder enthält kein 'Disallow: /'"
fi

# 4) ages.json gültiges JSON, falls vorhanden
if [ -f ages.json ]; then
  if command -v python3 >/dev/null 2>&1; then
    python3 -c 'import json,sys; json.load(open(sys.argv[1]))' ages.json 2>/dev/null && ok "ages.json gültiges JSON" || bad "ages.json ist kein gültiges JSON"
  elif command -v node >/dev/null 2>&1; then
    node -e 'JSON.parse(require("fs").readFileSync("ages.json","utf8"))' 2>/dev/null && ok "ages.json gültiges JSON" || bad "ages.json ist kein gültiges JSON"
  else
    bad "kein python3/node zum Prüfen von ages.json"
  fi
else
  echo "INFO  ages.json nicht vorhanden (noch nicht übernommen) – übersprungen"
fi

# 5) Preis-/Zahlungs-Sperre: keine Preise, keine Zahlungsanbieter, kein Bezahlvorgang.
#    Muster werden zusammengesetzt, damit dieses Skript sich nicht selbst meldet.
E='€'
PAT_PRICE="[0-9][[:space:]]*${E}|${E}[[:space:]]*[0-9]|[0-9][[:space:]]*\\\\u20[aA][cC]"
PAT_WORDS='\b'"EU"'R\b|'"stri"'pe\b|'"pay"'pal\b|'"check"'out\b|js\.'"stri"'pe\.com'
# Technischer Begriff, kein Bezahlvorgang: die GitHub-Action "actions/checkout@v4" wird ausgeblendet.
ALLOW='s#actions/'"check"'out@[0-9a-zA-Z./_-]*##g'
# V9 (Robin, 10.12.2026): einzige erlaubte Preisangabe = genau die Zeile der V10-Vorschau-Tafel (auch in der \u-Schreibweise im Bündel main.js).
ALLOW="${ALLOW};s#Universal V10 · Reise zu vielen Planeten · ab 01[.]01[.]2027 · 5,99 ${E} · nur 200 Plätze##g;s#Universal V10 [\\]xB7 Reise zu vielen Planeten [\\]xB7 ab 01[.]01[.]2027 [\\]xB7 5,99 [\\]u20AC [\\]xB7 nur 200 Pl[\\]xE4tze##g"
# tests/ enthält absichtlich fehlerhafte Fixtures (Negativtests) → nicht Teil der Prüfung.
# Das Wort für einen leuchtenden Streifen (JS-Bezeichner in main.js) ist kein Zahlungsanbieter → nur Warnung.
all=$(find . -path ./.git -prune -o -path ./_site -prune -o -path ./tests -prune -o -type f -print0 \
  | while IFS= read -r -d '' f; do
      sed -E "$ALLOW" "$f" 2>/dev/null | grep -nIiE "${PAT_PRICE}|${PAT_WORDS}" | sed "s#^#${f}:#"
    done)
W="stri"'pe'
IDENT='(^|[^[:alnum:]_])(const|let|var|function)[[:space:]]+'"${W}"'[0-9]*([^[:alnum:]_]|$)|(^|[^[:alnum:]_])'"${W}"'[0-9]*[[:space:]]*[.]|(^|[^[:alnum:]_])[.]'"${W}"'[0-9]*([^[:alnum:]_]|$)'

warns=$(printf '%s\n' "$all" | grep -E "$IDENT" | grep -viE 'https?:|\.com' || true)
hits=$(printf '%s\n' "$all" | grep -v '^$' | grep -vxF -f <(printf '%s\n' "$warns" | grep -v '^$' || echo '__none__') || true)
if [ -n "$warns" ]; then
  echo "WARN  Zahlungsanbieter-Wort nur als JS-Bezeichner (nur Warnung):"
  echo "$warns" | sed 's/^/      /'
fi
if [ -n "$hits" ]; then
  bad "Preis-/Zahlungs-Muster gefunden:"
  echo "$hits" | sed 's/^/      /'
else
  ok "keine Preis-/Zahlungs-Muster"
fi

# 5b) Sperrnamen (Spiele, Marken, gesperrte Namen) in Seite, Quellcode, Kommentaren und Dateinamen.
#     Muster zusammengesetzt, damit dieses Skript sich nicht selbst meldet.
#     Freigegeben (Robin, 10.12.2026): Magic Eric, Christine Fee, Robin Hood, Doris, Simon, Siva, Maya; Stella als Figur freigegeben (14.12.2026). Alle anderen Personennamen bleiben gesperrt.
#     Einzelwörter nur mit Wortgrenzen (kein Treffer in fremden Wörtern); Mehrwort-Namen als Teilstring.
PAT_PHRASE='Rise of '"Na"'tions|Age of '"Myth"'ology|Civili'"za"'tion|Die '"Sied"'ler|The '"Sett"'lers|Stron'"ghold"'|War'"cr"'aft|Star'"cr"'aft|Sim'"Ci"'ty|Forge of '"Emp"'ires|Clash of '"Cl"'ans|Lower '"De"'cks|Star '"Tr"'ek|Empire '"Ea"'rth|Age of '"Emp"'ires|League of '"Leg"'ends|Assas'"sin"'|Ubi'"soft"'|Universal '"Solu"'tions|Brand '"Solu"'tions|Seven '"Hav"'ens|Rick '"and Mor"'ty|Rick '"und Mor"'ty|Summer '"Sm"'ith|Air'"ben"'der|Ava'"tar"'in|Meister(in)? (aller|der) vier '"Ele"'mente|Freund des '"Was"'sers|(^|[^[:alnum:]_])den '"Drei"'en($|[^[:alnum:]_])|Ägäis-'"Kapi"'tän'
PAT_WORD='Kha'"li"'|Lev'"ent"'|La'"ra"'|Ava'"tar"'|Pa'"vi"'|Ni'"sha"'|Kor'"ra"'|Mor'"ty"'|Jo'"rin"'|Tes'"sa"'|Be'"ro"'|Mi'"rel"'|Salz'"lerche"'|Fa'"ye"'|Rag'"nar"'|Barba'"rossa"
PAT_BLOCK="${PAT_PHRASE}|(^|[^[:alnum:]_])(${PAT_WORD})($|[^[:alnum:]_])"
bhits=$(find . -path ./.git -prune -o -path ./_site -prune -o -path ./tests -prune -o -path ./legacy -prune -o -path ./node_modules -prune -o -type f \( -name '*.html' -o -name '*.js' -o -name '*.json' -o -name '*.md' -o -name '*.txt' -o -name '*.sh' -o -name '*.webmanifest' \) -print0 \
  | while IFS= read -r -d '' f; do grep -nIiE "$PAT_BLOCK" "$f" 2>/dev/null | sed "s#^#${f}:#"; done | grep -v '^./scripts/check.sh' | grep -v 'THIRD-PARTY.txt.*Nur Stilvorbild' || true)
if [ -n "$bhits" ]; then bad "Sperrnamen gefunden:"; echo "$bhits" | sed 's/^/      /'; else ok "keine Sperrnamen (Spiele, Marken, gesperrte Namen)"; fi
# 5c) V7: repo-weite Suche über alle versionierten Dateien (auch tests/ und Doku) mit der vollständigen Sperrliste
if command -v node >/dev/null 2>&1 && [ -d .git ]; then
  if sout=$(node tests/v7/sperr-scan.cjs . 2>&1); then ok "$(printf '%s\n' "$sout" | tail -1)"; else bad "Sperrbegriffe im Repo:"; printf '%s\n' "$sout" | sed 's/^/      /'; fi
fi
if find . -path ./.git -prune -o -path ./_site -prune -o -path ./tests -prune -o -path ./legacy -prune -o -type f -print | grep -iE "$PAT_BLOCK" >/dev/null; then bad "Sperrname im Dateinamen"; else ok "keine Sperrnamen in Dateinamen"; fi
# Der Name "Erik" ist falsch geschrieben (richtig: Eric).
if grep -rnIiE "(^|[^[:alnum:]_])Er"'ik($|[^[:alnum:]_])' --exclude-dir=.git --exclude-dir=_site --exclude-dir=vendor --exclude-dir=node_modules --exclude-dir=legacy --exclude-dir=tests --exclude=check.sh . | grep -q .; then bad 'falsche Schreibweise des Namens "Eric" gefunden'; else ok 'Schreibweise "Eric" (keine Altform)'; fi

# 6) PWA: Manifest, Service Worker, Icons; keine absoluten Pfade (Seite läuft unter /universal/)
for f in manifest.webmanifest sw.js; do
  if [ -f "$f" ]; then ok "$f vorhanden"; else bad "$f fehlt"; fi
done
if [ -f manifest.webmanifest ]; then
  python3 - <<'PY' || fail=1
import json
m = json.load(open('manifest.webmanifest'))
bad = False
for k in ('start_url', 'scope'):
    if m.get(k) == './': print(f'OK    manifest {k} = "./"')
    else: print(f'FEHL  manifest {k} = {m.get(k)!r} (erwartet "./")'); bad = True
import os
for ic in m.get('icons', []):
    if not os.path.isfile(ic['src']): print(f"FEHL  Manifest-Icon fehlt: {ic['src']}"); bad = True
raise SystemExit(1 if bad else 0)
PY
fi
if [ -f sw.js ]; then
  if grep -qE "const[[:space:]]+CACHE[[:space:]]*=[[:space:]]*['\"]universal-v[0-9]+(-[0-9]+)?['\"]" sw.js; then ok "sw.js Cache-Name versioniert ($(grep -oE "CACHE = .universal-v[0-9]+-[0-9]+" sw.js | grep -oE "universal-v[0-9]+-[0-9]+"))"
  else bad "sw.js: kein versionierter Cache-Name (universal-vN-M)"; fi
  if grep -q "addEventListener('activate'" sw.js && grep -q "caches.delete" sw.js; then ok "sw.js löscht alte Caches beim Aktivieren"
  else bad "sw.js: keine Aufräumlogik für alte Caches beim Aktivieren"; fi
fi
abs=$(grep -nE "(href|src|poster)[[:space:]]*=[[:space:]]*[\"'](/[^/]|/)[\"']?|url\([[:space:]]*[\"']?/[^/]|\b(from|import)[[:space:]]*\(?[[:space:]]*[\"'](/[^/]|/)[\"']|fetch\([[:space:]]*[\"'](/[^/]|/)[\"']|register\([[:space:]]*[\"'](/[^/]|/)[\"']" index.html main.js sw.js manifest.webmanifest 2>/dev/null || true)
if [ -n "$abs" ]; then bad "absolute Pfade gefunden (brechen unter /universal/):"; echo "$abs" | sed 's/^/      /'
else ok "keine absoluten Pfade in index.html, main.js, sw.js, manifest.webmanifest"; fi

echo
if [ "$fail" -eq 0 ]; then echo "ERGEBNIS: alle Prüfungen bestanden"; else echo "ERGEBNIS: Prüfung fehlgeschlagen"; fi
exit "$fail"
