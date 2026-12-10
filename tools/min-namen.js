// V5: esbuild vergibt Kurznamen wie $0. Die Site-Prüfung (tests/blocked-lists.js, „Preis ($-Betrag)“) hält
// „function $0(“ für einen Dollarpreis. Diese Bezeichner werden nach dem Bauen in $_0 … umbenannt.
// Nur Vorkommen ohne Buchstabe/Ziffer/$/Anführungszeichen davor, also keine Texte wie '$1' in replace().
const fs = require('fs');
const f = process.argv[2] || 'main.js';
let s = fs.readFileSync(f, 'utf8');
const re = /(?<![\w$'"`\\])\$([0-9])(?=[\w$]*[^\w$])/g;
const n = (s.match(re) || []).length;
if (n && /\$_[0-9]/.test(s)) { console.error('min-namen: $_<Ziffer> schon belegt, nichts umbenannt'); process.exit(1); }
s = s.replace(re, '$$_$1');
fs.writeFileSync(f, s);
if (n) console.log(`min-namen: ${n} Kurznamen umbenannt`);
