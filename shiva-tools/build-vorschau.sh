#!/usr/bin/env bash
# Baut zwei lokale Vorschauen (nichts wird gepusht/deployt):
#   vorschau/nur-shiva/_site      = dieses Paket, src/main.js unverändert (so wie Ara es übernimmt, ohne Verdrahtung)
#   vorschau/mit-vorschlag/_site  = zusätzlich vorschlaege/*.patch (Verdrahtung, die Ara in main.js/antike.js übernehmen soll)
set -euo pipefail
cd "$(dirname "$0")/.."; ROOT=$(pwd)
ESB="${ESBUILD:-npx -y esbuild@0.20.2}"
for v in nur-shiva mit-vorschlag; do
  W=/tmp/shiva-it1/bau-$v; rm -rf "$W"; mkdir -p "$W"
  git ls-files -co --exclude-standard | grep -v '^vorschau/' | tar -cf - -T - | tar -xf - -C "$W"
  if [ $v = mit-vorschlag ]; then (cd "$W" && for p in "$ROOT"/vorschlaege/*.patch; do patch -s -p1 < "$p"; done); fi
  (cd "$W" && rm -f main.js && $ESB src/main.js --bundle --format=esm --minify --target=es2020 --external:three --outfile=main.js --legal-comments=none --loader:.css=text --log-level=warning)
  S="$ROOT/vorschau/$v/_site"; rm -rf "$S"; mkdir -p "$S"
  (cd "$W" && for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do if [ -e "$f" ]; then cp "$f" "$S/"; fi; done
   for d in vendor icons models js; do if [ -d "$d" ]; then cp -r "$d" "$S/"; fi; done)
  echo "$v: $(wc -c < "$S/main.js") Bytes main.js"
done
