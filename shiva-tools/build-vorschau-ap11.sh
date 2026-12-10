#!/usr/bin/env bash
# Lokaler Integrationsbau: mit-vorschlag + AP1.1 (Toolbot, nur gelesen aus /workspace/universal-iter1-ap11 @ 8ceb822) + wireBewohner.
# Nichts davon landet in src/world/ dieses Pakets; nur in /tmp gebaut. Kein Push/Deploy.
set -euo pipefail
cd "$(dirname "$0")/.."; ROOT=$(pwd); AP11=${AP11:-/workspace/universal-iter1-ap11}
ESB="${ESBUILD:-npx -y esbuild@0.20.2}"
W=/tmp/shiva-it1/bau-mit-ap11; rm -rf "$W"; mkdir -p "$W"
git ls-files -co --exclude-standard | grep -v '^vorschau/' | tar -cf - -T - | tar -xf - -C "$W"
(cd "$W" && for p in "$ROOT"/vorschlaege/*.patch; do patch -s -p1 < "$p"; done)
mkdir -p "$W/src/world"; git -C "$AP11" show 8ceb822:src/world/antike-places.js > "$W/src/world/antike-places.js"; git -C "$AP11" show 8ceb822:src/world/antike-npcs.js > "$W/src/world/antike-npcs.js"
python3 - "$W/src/main.js" <<'PY'
import sys; p=sys.argv[1]; s=open(p).read()
s=s.replace("import { startAntike } from './tech/antike.js';","import { startAntike, ANTIKE_SAVE } from './tech/antike.js';\nimport { createAntikePlaces } from './world/antike-places.js';\nimport { createAntikeNpcs } from './world/antike-npcs.js';\nimport { wireBewohner } from './dialogues/index.js';",1)
a="    getChakraBonus: (stat) => chakras.getChakraBonus(chakraFigure(), stat),\n  });\n"
assert a in s
s=s.replace(a,a+"  const places = createAntikePlaces({ kit, getCity: () => game.city, state: game.state, persist: () => { try { localStorage.setItem(ANTIKE_SAVE, JSON.stringify(game.state())); } catch (_) { /* privat */ } } });\n  const bewohner = createAntikeNpcs({ kit, getCity: () => game.city });\n  wireBewohner(bewohner, dialog);\n  if (params.has('test')) window.__uap11 = { places, bewohner };\n",1)
open(p,'w').write(s)
PY
(cd "$W" && rm -f main.js && $ESB src/main.js --bundle --format=esm --minify --target=es2020 --external:three --outfile=main.js --legal-comments=none --loader:.css=text --log-level=warning)
S="$ROOT/vorschau/mit-ap11/_site"; rm -rf "$S"; mkdir -p "$S"
(cd "$W" && for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt CREDITS.md; do if [ -e "$f" ]; then cp "$f" "$S/"; fi; done
 for d in vendor icons models js; do if [ -d "$d" ]; then cp -r "$d" "$S/"; fi; done)
echo "mit-ap11: $(wc -c < "$S/main.js") Bytes main.js"
