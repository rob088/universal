#!/usr/bin/env bash
# Baut das Spiel: src/ → main.js + js/ (minifiziert, Stufen als eigene Module). Three.js bleibt extern (vendor/three.module.min.js).
# Aufruf: ./build.sh   (braucht esbuild, z. B. npx esbuild)
set -euo pipefail
cd "$(dirname "$0")"
ESB="${ESBUILD:-npx -y esbuild@0.20.2}"
rm -rf js main.js
$ESB src/main.js src/js/stages/gegenwart.js src/js/stages/raumstation.js src/js/stages/zukunft1.js --bundle --splitting --format=esm \
  --minify --target=es2020 --external:three --outdir=. --outbase=src --chunk-names=js/chunk-[hash] --legal-comments=none
ls -l main.js js js/stages
