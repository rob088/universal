// Repo-weite Suche nach gesperrten Begriffen (Namen, Firmen, fremde Titel/Studios, gesperrte Formulierungen).
// Prüft alle versionierten Textdateien (git ls-files, auch neue unversionierte Dateien) und Dateinamen. Die Sperrliste selbst ist ausgenommen.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const L = require('../blocked-lists');
const wordRe = (w) => new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\p{L}\\p{N}])', 'giu');
const AUSNAHMEN = new Set(['tests/blocked-lists.js']);
const BINAER = /\.(png|jpe?g|gif|webp|ico|bin|glb|gltf|woff2?|ttf|mp3|ogg|wav)$/i;
function muster() {
  const m = [];
  for (const w of L.blockedRealNames) m.push({ art: 'Sperrname', w, re: wordRe(w) });
  for (const w of L.blockedBrands) m.push({ art: 'Firmenname', w, re: wordRe(w) });
  for (const w of L.blockedGames) m.push({ art: 'fremder Titel/Hersteller', w, re: wordRe(w) });
  for (const w of L.blockedWendungen || []) m.push({ art: 'gestrichene Wendung', w, re: wordRe(w) });
  for (const p of L.blockedPhrases) m.push({ art: p.name, w: p.re.source, re: new RegExp(p.re.source, p.re.flags.includes('g') ? p.re.flags : p.re.flags + 'g') });
  return m;
}
function scanText(txt, datei = '') {
  const treffer = [];
  for (const { art, w, re } of muster()) {
    re.lastIndex = 0; let x;
    while ((x = re.exec(txt))) { treffer.push({ datei, zeile: txt.slice(0, x.index).split('\n').length, art, text: x[0].trim().slice(0, 50) }); if (x[0] === '') re.lastIndex++; }
    if (datei && wordRe(w).test(datei) && art !== 'gesperrter Titel') treffer.push({ datei, zeile: 0, art: 'Dateiname: ' + art, text: datei });
  }
  return treffer;
}
function scanRepo(root, dateien) {
  const liste = dateien || execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const alle = [];
  for (const f of liste) {
    if (AUSNAHMEN.has(f)) continue; const p = path.join(root, f);
    let st; try { st = fs.lstatSync(p); } catch { continue; } if (!st.isFile()) continue;
    const txt = BINAER.test(f) ? '' : fs.readFileSync(p, 'utf8');
    alle.push(...scanText(txt, f));
  }
  return { anzahl: liste.length, treffer: alle };
}
module.exports = { scanText, scanRepo };
if (require.main === module) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
  const { anzahl, treffer } = scanRepo(root);
  for (const t of treffer) console.log(`  ✘ ${t.datei}:${t.zeile} ${t.art} „${t.text}“`);
  console.log(`SPERR-GREP: ${anzahl} Dateien, ${treffer.length} Treffer`);
  process.exit(treffer.length ? 1 : 0);
}
