#!/usr/bin/env bash
# Baut das Spiel: src/main.js (+ src/v7/, src/save/, src/net/voice/, Dialog-Daten) -> main.js (minifiziert, ein Bündel ohne Fremdbibliothek).
# CSS-Dateien (src/v7/stil.css) werden als Text eingebunden und zur Laufzeit als <style> gesetzt.
# Aufruf: ./build.sh   (braucht esbuild, z. B. npx esbuild)
set -euo pipefail
cd "$(dirname "$0")"
ESB="${ESBUILD:-npx -y esbuild@0.20.2}"
node tools/chat-sperre.mjs
rm -rf js main.js
$ESB src/main.js --bundle --format=esm --minify --target=es2020 --outfile=main.js --legal-comments=none --loader:.css=text
# Kurznamen wie $0 sehen für die Site-Prüfung wie ein Preis aus -> in $_0 umbenennen (nur Bezeichner, keine Texte in Anführungszeichen)
node tools/min-namen.js main.js
ls -l main.js
