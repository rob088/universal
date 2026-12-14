#!/usr/bin/env node
// Negativtests: Jede Fixture muss das erwartete Ergebnis liefern (rot = Exit 1, grün = Exit 0, Warnung = Exit 0 mit ⚠).
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
const root = path.join(__dirname, '..'), F = path.join(__dirname, 'fixtures');
const fs = require('fs'), os = require('os');
// V7: Fixtures enthalten keine gesperrten Wörter mehr im Klartext (Repo-weite Sperrsuche). Platzhalter werden zur Laufzeit
// in einer Kopie im Temp-Ordner durch die (zusammengesetzten) Sperrwörter ersetzt.
const jj = (...p) => p.join('');
const ERSATZ = { '{{SPERR_ECHT}}': jj('Kha', 'li'), '{{SPERR_FIGUR}}': jj('Lev', 'ent'), '{{SPERR_SPIEL}}': jj('Age of ', 'Emp', 'ires'), '{{SPERR_SERIE}}': jj('Rick and ', 'Mor', 'ty'), '{{SPERR_FIRMA}}': jj('Universal ', 'Solu', 'tions'), '{{SPERR_TITEL}}': jj('Ava', 'tarin'), '{{SPERR_BEINAME}}': jj('Freund des ', 'Was', 'sers') };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'universal-fixtures-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {} });
function kopie(d) {
  const ziel = path.join(TMP, d);
  (function cp(von, nach) {
    fs.mkdirSync(nach, { recursive: true });
    for (const f of fs.readdirSync(von)) {
      const a = path.join(von, f), b = path.join(nach, f);
      if (fs.statSync(a).isDirectory()) { cp(a, b); continue; }
      if (/\.(html|json|yml|txt)$/.test(f)) { let t = fs.readFileSync(a, 'utf8'); for (const [k, v] of Object.entries(ERSATZ)) t = t.split(k).join(v); fs.writeFileSync(b, t); }
      else fs.copyFileSync(a, b);
    }
  })(path.join(F, d), ziel);
  return ziel;
}
const site = (d) => [path.join(__dirname, 'site-checks.js'), kopie(d)];
const cfg = (f) => [path.join(root, 'tools', 'validate-config.js'), path.join(F, 'config', f)];
const cases = [
  // Site-Checks
  { name: 'Basis ohne Verstöße → grün', cmd: site('basis'), exit: 0, want: [] },
  { name: 'Preis (25 €) → rot', cmd: site('preis'), exit: 1, want: ['✘ preis'] },
  { name: 'Stripe-Link → rot', cmd: site('stripe-link'), exit: 1, want: ['✘ zahlung'] },
  { name: 'Meeting-Link (zoom.us) → rot', cmd: site('meeting'), exit: 1, want: ['✘ meeting'] },
  { name: 'echter Name ohne Einwilligung → rot', cmd: site('sperrname'), exit: 1, want: ['✘ sperrname'] },
  { name: 'echter Name mit realPersonConsent true → Warnung, grün', cmd: site('consent-ok'), exit: 0, want: ['erlaubt: realPersonConsent true'] },
  { name: 'fremder Spielname → rot', cmd: site('fremdspiel'), exit: 1, want: ['✘ fremdspiel'] },
  { name: 'gesperrter Figurenname (nicht freigegeben) → rot', cmd: site('sperrname-figur'), exit: 1, want: ['✘ sperrname'] },
  { name: 'fremde Serie (Rick-Name) → rot', cmd: site('fremdspiel-serie'), exit: 1, want: ['✘ fremdspiel'] },
  { name: 'freigegebene Namen und ähnliche Wörter (Wortgrenzen) → grün', cmd: site('freigegeben-ok'), exit: 0, want: [] },
  { name: 'Firmenname → rot', cmd: site('firmenname'), exit: 1, want: ['✘ sperrname'] },
  { name: 'V7: gesperrter Titel → rot', cmd: site('sperrtitel'), exit: 1, want: ['✘ sperrname', 'gesperrter Titel'] },
  { name: 'V7: gesperrter Beiname → rot', cmd: site('sperrbeiname'), exit: 1, want: ['✘ sperrname', 'gesperrter Beiname'] },
  { name: 'HTML ohne noindex → rot', cmd: site('noindex'), exit: 1, want: ['✘ noindex'] },
  { name: 'fehlender lokaler Link → rot', cmd: site('link-fehlt'), exit: 1, want: ['✘ linkcheck'] },
  { name: 'Datei 6 MB → Warnung, grün', cmd: site('groesse-warn'), exit: 0, want: ['Warnung ab 5 MB'] },
  { name: 'actions/checkout (auch außerhalb .github) → grün', cmd: site('zahlung-actions-checkout'), exit: 0, want: [] },
  // Config-Validator
  { name: 'Config: Shivas ages.json → gültig', cmd: cfg('gueltig-shiva.json'), exit: 0, want: [] },
  { name: 'Config: ages.extended.json → gültig', cmd: cfg('gueltig-extended.json'), exit: 0, want: [] },
  { name: 'Config: doppelte id → rot', cmd: cfg('doppelte-id.json'), exit: 1, want: ['doppelt'] },
  { name: 'Config: Lücke in Reihenfolge → rot', cmd: cfg('luecke-reihenfolge.json'), exit: 1, want: ['nicht lückenlos'] },
  { name: 'Config: nur 2 Stationen → rot', cmd: cfg('zwei-stationen.json'), exit: 1, want: ['genau 3 erwartet'] },
  { name: 'Config: Aufstiegsziel fehlt → rot', cmd: cfg('aufstiegsziel-fehlt.json'), exit: 1, want: ['existiert nicht'] },
  { name: 'Config: keine spielbare Fortbewegung → rot', cmd: cfg('keine-spielbare-fortbewegung.json'), exit: 1, want: ['keine spielbare Fortbewegung'] },
  { name: 'Config: Modell mit source ohne license → rot', cmd: cfg('modell-ohne-lizenz.json'), exit: 1, want: ['license fehlt'] },
  { name: 'Config: meetingLink ohne Freigabe → rot', cmd: cfg('meetinglink-ohne-freigabe.json'), exit: 1, want: ['meetingLinkApproved'] },
  { name: 'Config: bezahlte Storyline mit Zusatzfeld → rot', cmd: cfg('bezahl-storyline-extra.json'), exit: 1, want: ['paidStoryline'] },
  { name: 'Config: spielbar außerhalb firstTestScope → Warnung, grün', cmd: cfg('scope-warnung.json'), exit: 0, want: ['WARNUNG', 'firstTestScope'] },
];
let bad = 0;
// Listen-Prüfung: genau diese sieben Namen (V6: mit Maya, final laut Robin) sind freigegeben; die gesperrten Namen bleiben gesperrt.
{
  const L = require('./blocked-lists'); const j = (...p) => p.join('');
  const want = ['Magic Eric', j('Chris', 'tine Fee'), 'Robin Hood', 'Doris', 'Simon', 'Siva', 'Maya', 'Stella']; // Stella als Figur freigegeben (14.12.2026)
  const okR = JSON.stringify([...L.releasedNames].sort()) === JSON.stringify([...want].sort());
  const blocked = [...L.blockedRealNames, ...L.blockedGames, ...L.blockedBrands].map((x) => x.toLowerCase());
  const mustBlock = [j('Lev', 'ent'), j('La', 'ra'), j('Ava', 'tar'), j('Seven ', 'Havens'), j('Mor', 'ty'), j('Rick ', 'and ', 'Mor', 'ty'), j('Rick ', 'und ', 'Mor', 'ty'), j('Summer ', 'Smith'), j('Star ', 'Trek'), j('Empire ', 'Earth'), j('ubi', 'soft'),
    j('Rag', 'nar'), j('Barba', 'rossa'), j('Air', 'bender'), j('Jo', 'rin'), j('Fa', 'ye')];
  const missing = mustBlock.filter((m) => !blocked.includes(m.toLowerCase()));
  const overlap = want.filter((w) => blocked.includes(w.toLowerCase()));
  const phr = (L.blockedPhrases || []).map((p) => p.re);
  const mussSatz = [j('Ava', 'tarin'), j('Meisterin aller ', 'vier Elemente'), j('Meister der ', 'vier Elemente'), j('Freund des ', 'Wassers'), j('Wie geht es den ', 'Dreien?')];
  const erlaubtSatz = ['Herrin der vier Elemente', 'Sie dreien sich', 'Ruhe des Wassers'];
  const fehltSatz = mussSatz.filter((t) => !phr.some((r) => new RegExp(r.source, r.flags).test(t)));
  const falschSatz = erlaubtSatz.filter((t) => phr.some((r) => new RegExp(r.source, r.flags).test(t)));
  if (fehltSatz.length || falschSatz.length) missing.push({ fehltSatz, falschSatz });
  const ok = okR && !missing.length && !overlap.length; if (!ok) bad++;
  console.log(`  ${ok ? '✔' : '✘'} Namenslisten: genau 8 freigegeben, Pflicht-Sperren vorhanden, keine Überschneidung${ok ? '' : ' ' + JSON.stringify({ okR, missing, overlap })}`);
}
for (const c of cases) {
  const r = spawnSync(process.execPath, c.cmd, { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const okExit = r.status === c.exit;
  const okWant = c.want.every((w) => out.includes(w));
  const ok = okExit && okWant;
  if (!ok) bad++;
  console.log(`  ${ok ? '✔' : '✘'} ${c.name} (Exit ${r.status}, erwartet ${c.exit})`);
  if (!ok) console.log(out.split('\n').map((l) => '        ' + l).join('\n'));
}
console.log(bad ? `NEGATIVTESTS: ${bad} von ${cases.length} fehlgeschlagen` : `NEGATIVTESTS: alle ${cases.length} (+ Namenslisten) wie erwartet`);
process.exit(bad ? 1 : 0);
