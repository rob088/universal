// V6 · Prüfung ohne Browser (Node): Weltwahl, Figurenliste (6 + Sokrates), Sokrates-Haken, Ereignisvertrag, Regeln im Bündel.
// Aufruf (Repo-Root): node tests/v6/v6.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const rd = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const j = (...p) => p.join('');
let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };

// Weltwahl (Daten ohne DOM)
globalThis.location = { search: '' };
const ww = await import(url('src/v6/weltwahl.js'));
check(ww.WELTEN_WAHL.map((w) => w.titel).join('|') === 'Moderne|Antike', 'Weltwahl: zwei Karten „Moderne“ und „Antike“');
check(ww.WELTEN_WAHL.find((w) => w.id === 'moderne').welt === 'erde' && ww.WELTEN_WAHL.find((w) => w.id === 'antike').welt === 'antike', 'Weltwahl: Moderne → Erde, Antike → alte Antike-Welt');
const main = rd('src/main.js');
check(/v5welten\.reise\('antike', \{ sofort: true, quelle: 'start' \}\)/.test(main), 'Weltwahl Antike: Wechsel über die V5-Welten-Mechanik (sofort, quelle start)');
check(/reise:start', \(p = \{\}\) => \{ if \(p\.quelle === 'start'\) return;/.test(main) && /if \(p\.quelle === 'start'\) return;\n  const a = V5\.ankunft/.test(main), 'Start in der Antike öffnet kein Bord- und kein Ankunftsgespräch');

// Figuren: genau sechs Karten, Sokrates nur Nebenfigur
const ids = await import(url('src/v4/figure-ids.js'));
const { TEXTS } = await import(url('src/v4/character-texts.js'));
check(ids.CANON.join(',') === 'doris,robinhood,magiceric,christine,siva,simon', 'Figurwahl: sechs Figuren (' + ids.CANON.join(', ') + ')');
check(Object.values(ids.NAMES).sort().join('|') === ['Christine Fee', 'Doris', 'Magic Eric', 'Robin Hood', 'Simon', 'Siva'].sort().join('|'), 'Anzeigenamen: Magic Eric, Christine Fee, Robin Hood, Doris, Simon, Siva');
check(ids.CANON.every((id) => TEXTS.cards[id] && TEXTS.cards[id].name), 'Jede Figur hat eine Karte');
check(!ids.CANON.includes('sokrates') && !ids.canonical('sokrates'), 'Sokrates ist keine Spielfigur');
const dlg = await import(url('src/dialogues/index.js'));
const sok = dlg.getTree('sokrates');
check(!!sok && sok.speaker === 'Sokrates' && sok.world === 'antike' && sok.anzeige === 'frei', 'Sokrates: Baum „sokrates“ (Antike, freie Darstellung)');
check(dlg.V5_STADT_BAEUME.sokrates === 'sokrates' && !!dlg.getTree('v5-sokrates'), 'Sokrates-Interaktion öffnet den V6-Haken, V5-Baum bleibt registriert');
const texte = Object.values(sok.nodes).map((n) => n.text);
check(new Set(texte).size === 1 && texte[0] === 'Sei gegrüßt, Fremder.', 'Sokrates-Haken: jeder Knoten zeigt nur die neutrale Zeile aus V5');
check(['themen', 'thema_1', 'thema_2', 'thema_3'].every((k) => sok.nodes[k] && sok.nodes[k].platzhalter), 'Sokrates-Haken: Themen-Knoten vorbereitet (Platzhalter)');
check(!sok.nodes.start.options.some((o) => o.next), 'Sokrates-Haken: Themen im Spiel noch nicht erreichbar (Wortlaut offen)');
const v5s = JSON.parse(rd('src/dialogues/data/v5-sokrates.json'));
check(JSON.stringify(v5s).includes('Sei gegrüßt, Fremder.'), 'Neutrale Zeile stammt aus dem V5-Sokrates-Text');
const ago = rd('src/world/agora-v5.js');
check(/sokrates: \{ x: -76, z: 5\.9 \}/.test(ago) && /offen\('sokrates'\)/.test(ago), 'Sokrates steht oben auf dem Tempelhügel (Akropolis)');
const qs = rd('src/dialogues/data/quests.json');
check(/Sprich auf der Akropolis mit Sokrates/.test(qs) && !/Sokrates an der Agora|an der Agora mit Sokrates/.test(qs + rd('src/dialogues/data/v5-rolle-agora.json') + rd('src/dialogues/data/v5-ankunft-antike.json')), 'Sokrates-Texte: Akropolis statt Agora');

// Ereignisvertrag
const p = dlg.V5.reiseStart({ ziel: 'antike' });
check(p && p.nach === 'antike' && p.von === 'erde' && p.quelle === 'dialog', 'reise:start { nach, von, quelle:"dialog" } aus der Dialog-Aktion schiffReise');
const a = dlg.V5.ankunft({ welt: 'antike' });
check(a && a.welt === 'antike' && !!a.baum, 'reise:ankunft { welt } liefert den Ankunftsbaum');
const w5 = rd('src/world/welten-v5.js');
check(/'schiff:reise'/.test(w5) && /emit\('reise:ankunft', \{ welt:/.test(w5), 'Alias schiff:reise und reise:ankunft { welt } in welten-v5.js');
const ag = rd('src/world/agora-v5.js');
check(/emit\('tempel:oben', \{ ort: 'hephaistos' \}\)/.test(ag) && /emit\('geist:begegnet', \{ id \}\)/.test(ag), 'tempel:oben { ort } und geist:begegnet { id }');
for (const ev of ['gold:gesammelt', 'rolle:gewaehlt', 'ross:aufgesessen', 'ross:abgesessen', 'schatz:gefunden']) {
  const hit = ['src/world/welten-v5.js', 'src/v4/ross.js', 'src/main.js', 'src/dialogues/index.js', 'src/world/schatz-v6.js'].filter((f) => existsSync(path.join(ROOT, f))).some((f) => rd(f).includes(`'${ev}'`));
  check(hit, `Ereignis ${ev} im Code vorhanden`);
}

// Regeln: Banner, Kopf, Bündel
const idx = rd('index.html');
check(/<div id="banner">Prototyp V6<\/div>/.test(idx), 'Banner „Prototyp V6“');
check(idx.indexOf('type="importmap"') > 0 && idx.indexOf('type="importmap"') < idx.indexOf('<link rel="modulepreload"'), 'Importmap vor modulepreload');
check(/name="robots" content="noindex/.test(idx) && /^\s*Disallow:\s*\/\s*$/m.test(rd('robots.txt')), 'noindex und robots.txt Disallow: /');
check(!existsSync(path.join(ROOT, 'feedback.html')), 'keine feedback.html');
const bundle = rd('main.js') + idx;
const req = createRequire(import.meta.url); const BL = req(path.join(ROOT, 'tests/blocked-lists.js'));
const sperr = [...BL.blockedRealNames, ...BL.blockedBrands, ...BL.blockedGames].filter((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\']/g, '\\$&')}\\b`, n === n.toUpperCase() ? '' : 'i').test(bundle));
check(sperr.length === 0, 'Bündel: keine gesperrten Namen, Firmen oder fremden Titel' + (sperr.length ? ' – ' + sperr.join(', ') : ''));
check(!new RegExp(j('rag', 'nar') + '|' + j('wiki', 'nger'), 'i').test(bundle), 'Bündel: gestrichene Figur kommt nicht vor');
check(!/\u20ac/.test(bundle), 'Bündel: kein Euro-Zeichen');
check(!/insel:ankunft/.test(bundle), 'Bündel: kein insel:ankunft');
check(/deine Welt/.test(bundle) && /Moderne/.test(bundle), 'Bündel enthält die Weltwahl');
check(/uToonLicht/.test(bundle) && /v6-kontur/.test(bundle), 'Bündel enthält Cel-Shading und Konturen');

console.log(`\n${ok} OK, ${fails.length} FEHL`);
process.exit(fails.length ? 1 : 0);
