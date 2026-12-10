// V5 · Simon in der Figurwahl – Prüfung ohne Browser (Node). Aufruf: node tests/v5simon/simon-figurwahl.test.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const ids = await import(url('src/v4/figure-ids.js'));
const { TEXTS } = await import(url('src/v4/character-texts.js'));
const src = readFileSync(path.join(ROOT, 'src/v4/character.js'), 'utf8');

let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };

check(ids.CANON.join(',') === 'doris,robinhood,magiceric,christine,siva,simon', 'CANON: fünf bisherige Figuren + Simon (' + ids.CANON.join(',') + ')');
check(ids.canonical('simon') === 'simon' && ids.displayName('simon') === 'Simon', 'Kennung simon bleibt simon, Anzeigename „Simon“');
check(ids.canonical('siva') === 'siva' && ids.canonical('magice') === 'magiceric', 'Bisherige Kennungen und Migration unverändert');
const c = TEXTS.cards.simon || {};
check(c.name === 'Simon' && c.role === 'Freund des Wassers', `Karte: „${c.name}“ · „${c.role}“`);
check(ids.CANON.every((id) => TEXTS.cards[id] && TEXTS.cards[id].name), 'Jede Figur in CANON hat Kartentexte');
const art = src.match(/\n  simon: `<svg[\s\S]*?<\/svg>`/);
check(!!art && !/https?:|<image|href=/.test(art[0]), 'Porträt Simon: eigene SVG-Zeichnung ohne externe Datei');
check(/simon: \{ style: 'simonblau'/.test(src) && /STYLES\.simonblau = \{ \.\.\.STYLES\.robe/.test(src), 'Spielfigur Simon nutzt vorhandene Kleidung (eingefärbt), keine neuen Assets');
const txt = [c.name, c.role, c.text, c.gear].join(' ');
check(!/€|https?:/.test(txt), 'Texte ohne Preis und ohne Link');
console.log(`\n${ok} OK, ${fails.length} FEHL`);
process.exit(fails.length ? 1 : 0);
