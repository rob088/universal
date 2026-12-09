#!/usr/bin/env bash
# Baut das Spiel: src/main.js (+ src/tech/, src/js/chars.js ...) -> main.js (minifiziert). Three.js bleibt extern (vendor/three.module.min.js).
# Aufruf: ./build.sh   (braucht esbuild, z. B. npx esbuild)
set -euo pipefail
cd "$(dirname "$0")"
ESB="${ESBUILD:-npx -y esbuild@0.20.2}"
rm -rf js main.js
$ESB src/main.js --bundle --format=esm --minify --target=es2020 --external:three --outfile=main.js --legal-comments=none
ls -l main.js
