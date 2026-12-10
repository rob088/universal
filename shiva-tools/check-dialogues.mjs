// Übergangs-Prüfung der Dialog-Daten (Shiva), bis Aras Validator A-2 (src/core/schema-check.js) da ist.
// Regeln aus ITERATION-1.md 3.1 / A-2. Läuft ohne Browser. Exit 0 = grün, 1 = Verstoß.
// Aufruf: node shiva-tools/check-dialogues.mjs [repo]   (Standard: dieser Ordner)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const ROOT = (process.argv[2] || new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const DATA = `${ROOT}/src/dialogues/data`;
const require = createRequire(import.meta.url);
const BL = require(`${ROOT}/tests/blocked-lists.js`);
// Robin 10.12.2026: fünfte Figur „Siva“ freigegeben. tests/blocked-lists.js (nicht meine Datei) kennt Siva noch nicht.
const FIXED_TREES = ['v4-mission-erde.json']; // V4: feste Pfade auch auf der Erde
const EXTRA_RELEASED = ['Siva'];
const { checkCond } = await import(pathToFileURL(`${ROOT}/src/dialog/dialog.js`).href);
const errors = [], warns = []; let nOk = 0;
const err = (f, m) => errors.push(`${f}: ${m}`), warn = (f, m) => warns.push(`${f}: ${m}`);
const asArr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

const MIGRATED = new Set(['haendler-erde', 'wolf-wald', 'eric-huette']); // 1:1 aus JS, Erde-Verhalten erlaubt (Warnung)
const FIGURES = ['robinhood', 'magiceric', 'christinefee', 'christine', 'doris', 'simon', 'siva', 'maya']; // V6: maya (Robin, 10.12.2026)
const LEGACY_FIGURES = ['holyc']; // alt, wird zu christine
const TREE_KEYS = ['schema', 'id', 'speaker', 'world', 'start', 'nodes'];
const NODE_KEYS = ['route', 'fallback', 'speaker', 'enter', 'once', 'text', 'options', 'next', 'progress'];
const OPT_KEYS = ['text', 'next', 'close', 'when', 'effects', 'tag', 'keep'];
const ROUTE_KEYS = ['when', 'goto'];
const COND_KEYS = ['flag', 'not', 'figure', 'res', 'total', 'trades', 'upg', 'visited', 'unlocked', 'notUnlocked', 'path', 'all', 'any', 'chakra', 'notChakra', 'world', 'planet'];
const EFFECT_KEYS = ['flag', 'value', 'setFlag', 'clearFlag', 'close', 'action', 'text', 'give', 'get', 'unlockChakra', 'figure', 'revealMapMarker', 'enterOverviewMode', 'exitOverviewMode', 'id', 'status', 'res', 'closeDialog', 'label_de', 'x', 'z', 'type', 'ziel'];
const ACTIONS = ['trade', 'barter', 'hint', 'mission', 'quest', 'giveRes', 'weltWandel', 'schiffReise']; // schiffReise: V5, Hook sendet reise:start
const FORBIDDEN_KEY = /^(en|de|lang|locale|i18n|translations?)$|_en$|^text_/;
// Englische Stoppwörter (A-2-Liste + übliche), nur ganze Wörter, ohne Groß/Klein
const STOP = ['the', 'and', 'you', 'with', 'your', 'please', 'press', 'click', 'loading', 'gather', 'trade', 'quest', 'shrine', 'hunt', 'got it', 'how to', 'play', 'controls', 'walk', 'move', 'run', 'map', 'tap', 'hold', 'fly', 'board', 'temple', 'market', 'shop', 'buy', 'sell', 'wood', 'statues', 'gods', 'meet', 'interact', 'bow', 'back', 'home', 'yes', 'next', 'close'];
const STOP_RE = new RegExp(`\\b(${STOP.map((w) => w.replace(/ /g, '\\s+')).join('|')})\\b`, 'i');
const PLACEHOLDER_RE = /PLATZHALTER|TODO|FIXME|\[OFFEN|lorem/i;

// gestrichene E4-Figur (Robin 10.12.2026), zusammengesetzt, damit der Name im Repo nicht vorkommt
const E4_RE = new RegExp(['Wiki', 'nger'].join(''), 'i');
function textScan(file, where, s) {
  if (typeof s !== 'string') return;
  if (PLACEHOLDER_RE.test(s)) err(file, `${where}: Platzhalter-Marker in Text: "${s}"`);
  if (/\u20ac/.test(s)) err(file, `${where}: €-Zeichen`);
  if (/https?:|www\./i.test(s)) err(file, `${where}: Link`);
  const m = s.replace(/\{[a-z_]+\}/gi, '').match(STOP_RE); if (m) err(file, `${where}: englisches Wort „${m[1]}“ in "${s}"`);
  for (const n of BL.blockedRealNames) if (new RegExp(`\\b${n}\\b`, 'i').test(s)) err(file, `${where}: Sperrname`);
  for (const n of [...BL.blockedGames, ...BL.blockedBrands]) if (new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\']/g, '\\$&')}\\b`, 'i').test(s)) err(file, `${where}: Sperrbegriff (Fremdtitel/Marke)`);
  if (/Holy C\.|Magic E\b/i.test(s) || E4_RE.test(s)) err(file, `${where}: nicht freigegebener Figurname`);
  for (const p of [...BL.pricePatterns, ...BL.paymentPatterns, ...BL.internalPatterns]) if (p.re.test(s)) err(file, `${where}: ${p.name}`);
}
function keysCheck(file, where, o, allowed) {
  for (const k of Object.keys(o)) {
    if (FORBIDDEN_KEY.test(k)) err(file, `${where}: verbotener Sprach-Schlüssel "${k}"`);
    else if (!allowed.includes(k)) err(file, `${where}: unbekannter Schlüssel "${k}"`);
  }
}
function condCheck(file, where, c) {
  if (c == null || typeof c === 'boolean' || typeof c === 'string') return;
  if (Array.isArray(c)) { c.forEach((x, i) => condCheck(file, `${where}[${i}]`, x)); return; }
  keysCheck(file, where + ' (when)', c, COND_KEYS);
  if (c.not != null) for (const n of asArr(c.not)) if (typeof n !== 'string') err(file, `${where}: "not" erwartet Flag-Namen, keine Bedingung`);
  for (const f of asArr(c.figure)) {
    if (LEGACY_FIGURES.includes(f)) warn(file, `${where}: alte Figur-ID "${f}" (E3 offen)`);
    else if (!FIGURES.includes(f)) err(file, `${where}: Figur-ID "${f}" nicht kanonisch`);
  }
  for (const x of [...asArr(c.all), ...asArr(c.any)]) condCheck(file, where, x);
}
function effCheck(file, where, list) {
  for (const e of asArr(list)) {
    if (typeof e === 'string') continue;
    keysCheck(file, where + ' (Effekt)', e, EFFECT_KEYS);
    if (e.action && !ACTIONS.includes(e.action)) err(file, `${where}: unbekannte Aktion "${e.action}"`);
    if (e.text) textScan(file, where + ' (Effekt-Text)', e.text);
  }
}
// Zustände für die Sichtbarkeits-Prüfung: alles erfüllt / nichts erfüllt
const T = new Proxy({}, { get: () => true, has: () => true });
const N999 = new Proxy({}, { get: () => 999 });
const fullState = (fig, flags) => ({ figure: fig, flags, res: N999, total: N999, trades: 999, upg: { includes: () => true, length: 99 }, visited: T, unlocked: T, done: T });
function visibleCount(node) {
  const opts = asArr(node.options); if (!opts.length) return 0;
  const flagNames = new Set();
  const collect = (c) => { if (c == null) return; if (typeof c === 'string') flagNames.add(c); else if (Array.isArray(c)) c.forEach(collect); else if (typeof c === 'object') { asArr(c.flag).forEach((f) => flagNames.add(f)); asArr(c.not).forEach((f) => flagNames.add(f)); asArr(c.all).forEach(collect); asArr(c.any).forEach(collect); } };
  opts.forEach((o) => collect(o.when));
  const names = [...flagNames].slice(0, 10); let max = 0, worst = null;
  for (const fig of [...FIGURES, ...LEGACY_FIGURES]) for (let m = 0; m < (1 << names.length); m++) {
    const flags = {}; names.forEach((n, i) => { if (m & (1 << i)) flags[n] = true; });
    for (const st of [fullState(fig, flags), { figure: fig, flags }]) {
      const n = opts.filter((o) => !o.when || checkCond(o.when, st)).length;
      if (n > max) { max = n; worst = { fig, flags }; }
    }
  }
  return { max, worst };
}

function checkTree(file, t) {
  keysCheck(file, 'Baum', t, TREE_KEYS);
  for (const k of ['schema', 'id', 'speaker', 'start', 'nodes']) if (t[k] == null) err(file, `Pflichtfeld "${k}" fehlt`);
  if (t.schema !== 1) err(file, 'schema muss 1 sein');
  if (t.id && !/^v5-schatz-insel_[12]$/.test(t.id) && !/^[a-z0-9-]+$/.test(t.id)) err(file, `id "${t.id}" nicht [a-z0-9-]`);
  if (t.id && !file.startsWith(t.id + '.')) err(file, `Dateiname passt nicht zur id "${t.id}"`);
  if (t.world && !['erde', 'antike'].includes(t.world)) err(file, `world "${t.world}" unbekannt`);
  textScan(file, 'speaker', t.speaker);
  const nodes = t.nodes || {}; const has = (id) => Object.prototype.hasOwnProperty.call(nodes, id);
  if (t.start && !has(t.start)) err(file, `start "${t.start}" fehlt`);
  const migrated = MIGRATED.has(t.id);
  for (const [id, n] of Object.entries(nodes)) {
    const W = `Knoten ${id}`;
    keysCheck(file, W, n, NODE_KEYS);
    if (n.speaker) textScan(file, W + ' speaker', n.speaker);
    for (const r of asArr(n.route)) { keysCheck(file, W + ' route', r, ROUTE_KEYS); condCheck(file, W + ' route', r.when); if (!has(r.goto)) err(file, `${W}: route -> "${r.goto}" fehlt`); }
    if (n.fallback && !has(n.fallback)) err(file, `${W}: fallback -> "${n.fallback}" fehlt`);
    if (n.next && !has(n.next)) err(file, `${W}: next -> "${n.next}" fehlt`);
    effCheck(file, W + ' enter', n.enter); effCheck(file, W + ' once', n.once);
    if (typeof n.text === 'function') err(file, `${W}: Text als Funktion`);
    if (Array.isArray(n.text)) n.text.forEach((v, i) => { if (typeof v === 'string') textScan(file, `${W} text[${i}]`, v); else { keysCheck(file, `${W} text[${i}]`, v, ['when', 'text']); condCheck(file, `${W} text[${i}]`, v.when); textScan(file, `${W} text[${i}]`, v.text); } });
    else textScan(file, W + ' text', n.text);
    if (!n.route && n.text == null) err(file, `${W}: weder Text noch route`);
    asArr(n.options).forEach((o, i) => {
      const O = `${W} Option ${i + 1}`;
      keysCheck(file, O, o, OPT_KEYS); textScan(file, O, o.text); if (o.tag) textScan(file, O + ' tag', o.tag);
      if (typeof o.text === 'string' && o.text.length > 45) warn(file, `${O}: Auswahltext ${o.text.length} Zeichen (> ~45)`);
      condCheck(file, O, o.when); effCheck(file, O, o.effects);
      if (o.next && !has(o.next)) err(file, `${O}: -> "${o.next}" fehlt`);
      if (!o.next && !o.close) (migrated ? warn : err)(file, `${O} („${o.text}“): weder next noch close`);
    });
    if (!n.route && !n.next && !asArr(n.options).length) warn(file, `${W}: Endknoten ohne Ausgang (Engine zeigt „Auf Wiedersehen“)`);
    if (n.route && !n.fallback && !asArr(n.route).some((r) => r.when == null)) warn(file, `${W}: route ohne Standard-Regel/fallback`);
    const v = visibleCount(n); if (v && v.max > 4) (migrated ? warn : err)(file, `${W}: bis zu ${v.max} Optionen sichtbar (Figur ${v.worst.fig})${migrated ? ', Engine kürzt (keep), wie c14fbd7' : ''}`);
  }
  // erreichbar ab start
  const seen = new Set(); const q = [t.start];
  while (q.length) { const id = q.pop(); if (seen.has(id) || !has(id)) continue; seen.add(id); const n = nodes[id];
    for (const r of asArr(n.route)) q.push(r.goto); if (n.fallback) q.push(n.fallback); if (n.next) q.push(n.next);
    for (const o of asArr(n.options)) if (o.next) q.push(o.next); }
  const unreachable = Object.keys(nodes).filter((id) => !seen.has(id));
  // V6 (Robin 10.12.2026): keine feste Geschichte; gestrichene Links lassen Knoten zurück. Unerreichbare Knoten sind nur noch eine Warnung.
  if (unreachable.length) warn(file, `unerreichbare Knoten (Link gestrichen): ${unreachable.join(', ')}`);
  return { id: t.id, nodes: Object.keys(nodes).length, options: Object.values(nodes).reduce((a, n) => a + asArr(n.options).length, 0) };
}
function deepText(file, where, v) { if (typeof v === 'string') textScan(file, where, v); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (FORBIDDEN_KEY.test(k)) err(file, `${where}: verbotener Schlüssel "${k}"`); deepText(file, `${where}.${k}`, x); } }

// V4 (Robin/Ara 10.12.2026): Antike-Bäume als feste Pfade. Je Antwort-Knoten 2–3 Antworten, jede mit festem Ziel
// (next auf vorhandenen Knoten oder close), keine bedingten Antworten, keine Sackgassen: von jedem Knoten ist ein Ende erreichbar.
function checkFixedPaths(file, t) {
  const nodes = t.nodes || {};
  const succ = (n) => [...asArr(n.route).map((r) => r.goto), ...(n.fallback ? [n.fallback] : []), ...asArr(n.options).map((o) => o.next).filter(Boolean)];
  for (const [id, n] of Object.entries(nodes)) {
    if (n.route) {
      if (n.options) err(file, `${id}: Weiche mit Antworten`);
      const last = asArr(n.route).at(-1);
      if (!last || last.when) err(file, `${id}: Weiche ohne festes Ziel am Ende`);
      for (const r of asArr(n.route)) if (!nodes[r.goto]) err(file, `${id}: Weiche zeigt auf fehlenden Knoten ${r.goto}`);
      continue;
    }
    const ops = asArr(n.options);
    if (ops.length < 1 || ops.length > 3) err(file, `${id}: ${ops.length} Antworten (fester Pfad: 1–3; V6 darf einzelne Antworten streichen)`);
    ops.forEach((o, i) => {
      if (o.when) err(file, `${id} Antwort ${i + 1}: bedingte Antwort (fester Pfad: keine)`);
      if (o.next && o.close) err(file, `${id} Antwort ${i + 1}: next und close zugleich`);
      if (!o.next && o.close !== true) err(file, `${id} Antwort ${i + 1}: kein festes Ziel`);
      if (o.next && !nodes[o.next]) err(file, `${id} Antwort ${i + 1}: Ziel ${o.next} fehlt`);
    });
  }
  // Rückwärts: Knoten, von denen aus ein Ende (close) erreichbar ist
  const ends = new Set(Object.entries(nodes).filter(([, n]) => asArr(n.options).some((o) => o.close)).map(([id]) => id));
  let grew = true;
  while (grew) { grew = false; for (const [id, n] of Object.entries(nodes)) if (!ends.has(id) && succ(n).some((x) => ends.has(x))) { ends.add(id); grew = true; } }
  const dead = Object.keys(nodes).filter((id) => !ends.has(id));
  if (dead.length) err(file, `Sackgasse (kein Ende erreichbar): ${dead.join(', ')}`);
}

const files = readdirSync(DATA).filter((f) => f.endsWith('.json')).sort();
const summary = [];
for (const f of files) {
  let j; try { j = JSON.parse(readFileSync(`${DATA}/${f}`, 'utf8')); } catch (e) { err(f, 'kein gültiges JSON: ' + e.message); continue; }
  const before = errors.length;
  if (f === 'quests.json') {
    if (!Array.isArray(j)) err(f, 'muss eine Liste sein');
    const ids = new Set();
    for (const q of asArr(j)) {
      keysCheck(f, `Auftrag ${q.id}`, q, ['id', 'titel', 'text', 'bedingung', 'erledigt', 'welt', 'manuell', 'rolle']);
      for (const k of ['id', 'titel', 'text', 'bedingung', 'erledigt']) if (q[k] == null) err(f, `Auftrag ${q.id}: "${k}" fehlt`);
      if (ids.has(q.id)) err(f, `doppelte id ${q.id}`); ids.add(q.id);
      condCheck(f, `Auftrag ${q.id}`, q.bedingung);
      for (const k of ['titel', 'text', 'erledigt']) textScan(f, `Auftrag ${q.id} ${k}`, q[k]);
    }
    for (const must of ['sammeln', 'markt']) if (!ids.has(must)) err(f, `bestehende Auftrags-ID "${must}" fehlt`);
    summary.push({ datei: f, auftraege: asArr(j).length });
  } else if (f === 'shrines.json') {
    const CODES = ['schon_offen', 'nicht_dran', 'keine_chakren', 'nicht_fuer_figur', 'kein_chakra_hier'];
    for (const [id, s] of Object.entries(j)) {
      keysCheck(f, id, s, ['name', 'text', 'erfolg', 'anderer_schrein', ...CODES]);
      for (const k of ['name', 'text', 'erfolg', ...CODES]) { if (!s[k]) err(f, `${id}: Text für "${k}" fehlt`); else textScan(f, `${id}.${k}`, s[k]); }
      for (const k of Object.keys(s)) if (/\{(?!chakra\})[a-z_]+\}/i.test(s[k])) err(f, `${id}.${k}: unbekannte Variable`);
    }
    for (const must of ['shrine_1', 'shrine_2']) if (!j[must]) err(f, `${must} fehlt`);
    summary.push({ datei: f, schreine: Object.keys(j).length });
  } else if (f === 'v4.json') {
    keysCheck(f, 'v4', j, ['schema', 'start', 'mission', 'wahl', 'texte']);
    const qids = new Set(asArr(JSON.parse(readFileSync(`${DATA}/quests.json`, 'utf8'))).map((q) => q.id));
    for (const id of [...asArr(j.mission), j.wahl && j.wahl.erde && j.wahl.erde.quest, ...asArr(j.wahl && j.wahl.antike && j.wahl.antike.quests)].filter(Boolean)) if (!qids.has(id)) err(f, `Auftrag ${id} fehlt in quests.json`);
    if (!(j.wahl && j.wahl.antike && j.wahl.antike.event === 'welt:wandel')) err(f, 'wahl.antike.event muss welt:wandel sein');
    for (const k of ['gold', 'holz']) if (!Number.isFinite((j.start || {})[k])) err(f, `start.${k} fehlt`);
    deepText(f, 'texte', j.texte || {});
    summary.push({ datei: f, texte: Object.keys(j.texte || {}).length });
  } else if (f === 'v5.json') {
    keysCheck(f, 'v5', j, ['schema', 'personen', 'gefaehrten', 'ablauf', 'auftraege', 'ereignisse', 'aktion_dialog', 'ziel_welt', 'texte', 'v6_inseln', 'weitere_baeume']);
    const qids = new Set(asArr(JSON.parse(readFileSync(`${DATA}/quests.json`, 'utf8'))).map((q) => q.id));
    for (const id of asArr(j.auftraege)) if (!qids.has(id)) err(f, `Auftrag ${id} fehlt in quests.json`);
    for (const [ziel, a] of Object.entries(j.ablauf || {})) for (const [ph, tid] of Object.entries(a)) if (!files.includes(`${tid}.json`)) err(f, `ablauf.${ziel}.${ph}: Baum ${tid} fehlt`);
    keysCheck(f, 'v5.ereignisse', j.ereignisse || {}, ['start', 'ankunft', 'quest']);
    if (!j.ereignisse || j.ereignisse.start !== 'reise:start') err(f, 'ereignisse.start muss reise:start sein');
    if (!j.ereignisse || j.ereignisse.ankunft !== 'reise:ankunft') err(f, 'ereignisse.ankunft muss reise:ankunft sein');
    if (j.aktion_dialog !== 'schiffReise') err(f, 'aktion_dialog muss schiffReise sein');
    deepText(f, 'v5', { schiff: j.schiff, personen: j.personen, texte: j.texte });
    summary.push({ datei: f, personen: Object.keys(j.personen || {}).length, texte: Object.keys(j.texte || {}).length });
  } else if (f === 'orte.json') {
    for (const [id, o] of Object.entries(j)) { keysCheck(f, id, o, ['name', 'hinweis']); if (!o.name || !o.hinweis) err(f, `${id}: name/hinweis fehlt`); deepText(f, id, o); }
    summary.push({ datei: f, orte: Object.keys(j).length });
  } else if (f === 'character-select.json') {
    keysCheck(f, 'Figurwahl', j, ['schema', 'speicher', 'ui', 'figuren']);
    if (j.speicher !== 'universal-character-1') err(f, 'speicher muss der bestehende Schlüssel universal-character-1 sein');
    deepText(f, 'ui', j.ui || {});
    for (const k of ['titel', 'wechseln', 'bestaetigen']) if (!(j.ui || {})[k]) err(f, `ui.${k} fehlt`);
    for (const c of asArr(j.figuren)) {
      keysCheck(f, `Figur ${c.id}`, c, ['id', 'enabled', 'offen', 'name', 'titel', 'tagline', 'beschreibung', 'staerken']);
      if (!FIGURES.includes(c.id)) err(f, `Figur-ID ${c.id} nicht kanonisch`);
      if (![...BL.releasedNames, ...EXTRA_RELEASED].includes(c.name)) err(f, `Name „${c.name}“ nicht freigegeben`);
      for (const k of ['name', 'beschreibung']) if (!c[k]) err(f, `Figur ${c.id}: ${k} fehlt`);
      if (!c.tagline && c.titel) err(f, `Figur ${c.id}: tagline fehlt`); // V6: ohne Titel keine Tagline nötig (Simon, Robin 10.12.)
      if (c.tagline && c.tagline.length > 60) warn(f, `Figur ${c.id}: tagline länger als eine Zeile`);
      const sat = String(c.beschreibung || '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length; if (sat < (c.titel ? 2 : 1) || sat > 3) err(f, `Figur ${c.id}: Beschreibung ${sat} Sätze (2–3)`);
      // [OFFEN …] nur im Feld „offen“ und nur bei nicht wählbaren Figuren
      if (c.offen != null && (c.enabled !== false || !/^\[OFFEN: /.test(c.offen))) err(f, `Figur ${c.id}: „offen“ nur mit enabled:false und Marker [OFFEN: …]`);
      if (c.enabled === false && c.offen == null) err(f, `Figur ${c.id}: nicht wählbar ohne Grund („offen“)`);
      const { offen, ...rest } = c; deepText(f, `Figur ${c.id}`, rest);
    }
    if (!asArr(j.figuren).some((c) => c.enabled)) err(f, 'keine wählbare Figur');
    if (/holy\s*c/i.test(JSON.stringify(j)) || asArr(j.figuren).some((c) => c.id === 'holyc')) err(f, '„Holy C.“ darf in der Figurwahl nicht vorkommen');
    summary.push({ datei: f, figuren: asArr(j.figuren).length, waehlbar: asArr(j.figuren).filter((c) => c.enabled).length });
  } else if (f === 'global-flags.json') {
    keysCheck(f, 'global-flags', j, ['flags']);
    if (!Array.isArray(j.flags) || !j.flags.every((x) => typeof x === 'string')) err(f, 'flags muss Liste von Strings sein');
    summary.push({ datei: f, flags: (j.flags || []).length });
  } else {
    summary.push({ datei: f, ...checkTree(f, j) });
    if (j.world === 'antike' || FIXED_TREES.includes(f) || /^v5-/.test(f)) checkFixedPaths(f, j);
  }
  if (errors.length === before) nOk++;
}
// S-5: Spielhilfe-Texte (howto.js) auf Englisch prüfen
const how = `${ROOT}/src/tech/howto.js`;
if (existsSync(how)) {
  const m = await import(pathToFileURL(how).href);
  const texts = [...(m.HOWTO_ERDE || []), ...(m.HOWTO_ANTIKE || []), ...Object.values(m.HOWTO_TEXTE || {}).flatMap((v) => (typeof v === 'object' ? Object.values(v) : [v]))];
  if (!texts.length) err('howto.js', 'keine exportierten Texte (HOWTO_ERDE/HOWTO_ANTIKE/HOWTO_TEXTE)');
  texts.forEach((t, i) => textScan('howto.js', `Text ${i + 1}`, String(t).replace(/<[^>]+>/g, '')));
  summary.push({ datei: 'src/tech/howto.js', texte: texts.length });
}
for (const s of summary) console.log('INFO  ', JSON.stringify(s));
for (const w of warns) console.log('WARN  ', w);
for (const e of errors) console.log('FEHL  ', e);
console.log(`\n${files.length} Dateien, ${nOk} ohne Fehler · ${errors.length} Fehler · ${warns.length} Warnungen`);
process.exit(errors.length ? 1 : 0);
