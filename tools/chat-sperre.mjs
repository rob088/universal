#!/usr/bin/env node
// Erzeugt src/v7/chat-sperre.json: Prüfsummen aller gesperrten Namen, Firmen, fremden Titel und gestrichenen Wendungen
// aus tests/blocked-lists.js (plus Schreibvarianten der Regex-Wendungen). Im Spiel stehen so keine Sperrwörter im Klartext.
// Aufruf: node tools/chat-sperre.mjs [--pruefen]   (--pruefen: nur vergleichen, Exit 1 wenn veraltet)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { schluessel, pruefsumme } from '../src/v7/textfilter.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const L = createRequire(import.meta.url)(path.join(root, 'tests/blocked-lists.js'));
const j = (...p) => p.join('');
// Varianten der Regex-Einträge in blockedPhrases (Wortformen), getrennt geschrieben wie in der Sperrliste
const VARIANTEN = [j('Ava', 'tarin'), j('Ava', 'tarinnen'), j('Meister aller ', 'vier Elemente'), j('Meisterin aller ', 'vier Elemente'), j('Meister der ', 'vier Elemente'),
  j('Meisterin der ', 'vier Elemente'), j('Freund des ', 'Wassers'), j('den Dr', 'eien')];
export function sperrEintraege() { return [...L.blockedRealNames, ...L.blockedBrands, ...L.blockedGames, ...(L.blockedWendungen || []), ...VARIANTEN]; }
const h = [...new Set(sperrEintraege().flatMap(schluessel).map(pruefsumme))].sort();
const json = JSON.stringify({ _hinweis: 'Erzeugt mit tools/chat-sperre.mjs aus tests/blocked-lists.js. Nur Prüfsummen, nicht von Hand ändern.', anzahl: h.length, h: h.join(' ') }, null, 1) + '\n';
const ziel = path.join(root, 'src/v7/chat-sperre.json');
if (process.argv.includes('--pruefen')) { const ok = fs.existsSync(ziel) && fs.readFileSync(ziel, 'utf8') === json; console.log(ok ? 'chat-sperre.json aktuell' : 'chat-sperre.json veraltet: node tools/chat-sperre.mjs'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(ziel, json); console.log(`chat-sperre.json: ${h.length} Prüfsummen`);
