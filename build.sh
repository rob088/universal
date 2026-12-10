#!/usr/bin/env bash
# Baut das Spiel: src/main.js (+ src/tech/, src/js/chars.js ...) -> main.js (minifiziert). Three.js bleibt extern (vendor/three.module.min.js).
# CSS-Dateien (src/dialog/dialog.css) werden als Text eingebunden und zur Laufzeit als <style> gesetzt.
# Aufruf: ./build.sh   (braucht esbuild, z. B. npx esbuild)
set -euo pipefail
cd "$(dirname "$0")"
ESB="${ESBUILD:-npx -y esbuild@0.20.2}"
rm -rf js main.js
$ESB src/main.js --bundle --format=esm --minify --target=es2020 --external:three --outfile=main.js --legal-comments=none --loader:.css=text
# V5: Kurznamen wie $0 sehen für die Site-Prüfung wie ein Preis aus -> in $_0 umbenennen (nur Bezeichner, keine Texte in Anführungszeichen)
node tools/min-namen.js main.js
# V6: Worker (Netcode-Grenze src/net): Desktop welt/baendigen/physik, Leichtmodus kombi -> js/*.js (CI kopiert js/)
mkdir -p js
for w in welt baendigen physik kombi; do $ESB src/workers/$w-worker.js --bundle --format=iife --minify --target=es2020 --outfile=js/$w-worker.js --legal-comments=none --log-level=warning; done
ls -l main.js
