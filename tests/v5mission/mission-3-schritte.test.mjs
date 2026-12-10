// V5 · Erde-Auftrag mit drei Schritten (Handel, Holz, Trainingspfeil) – reine Logikprüfung ohne Browser (Node).
// Aufruf: node tests/v5mission/mission-3-schritte.test.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const { wireMissionSteps, missionReady, missionProgress, ensureMission, STEP_EVENTS, HOLZ_EVENT } = await import(url('src/v4/mission-steps.js'));
const { checkCond } = await import(url('src/dialog/dialog.js'));
const { ERDE_SCHRITTE, v4Quests, MISSION } = await import(url('src/v4/mission-texts.js'));
const { questProgress, questDone } = await import(url('src/ui/quest-hud.js'));

let ok = 0; const fails = [];
const check = (c, m) => { console.log((c ? 'OK    ' : 'FEHL  ') + m); c ? ok++ : fails.push(m); };
function bus() { const m = new Map(); return { on(e, f) { (m.get(e) || m.set(e, []).get(e)).push(f); }, emit(e, d) { for (const f of (m.get(e) || []).slice()) f(d); } }; }
function setup(m = { trade: false, hit: false, choice: null }) {
  const kit = { events: bus() }; const s = { v: 1, m, trades: 0, total: {} }; const log = []; let saves = 0;
  wireMissionSteps(kit, { state: () => s, save: () => { saves++; }, onStep: (step) => { log.push(step); kit.events.emit('quest:update', { id: step }); } });
  return { kit, s, log, saves: () => saves };
}

// 1) Drei Schritte in beliebiger Reihenfolge, erst alle drei machen den Auftrag fertig
for (const order of [['trade', 'holz:gesammelt', 'bow'], ['bow', 'trade', 'holz:gesammelt'], ['holz:gesammelt', 'jagd:treffer', 'trade']]) {
  const t = setup();
  t.kit.events.emit(order[0]); t.kit.events.emit(order[1]);
  check(!missionReady(t.s.m) && missionProgress(t.s.m).done === 2, `2 von 3 Schritten (${order.slice(0, 2).join(', ')}): noch nicht fertig`);
  t.kit.events.emit(order[2]);
  check(missionReady(t.s.m) && missionProgress(t.s.m).done === 3, `3 von 3 Schritten (${order.join(', ')}): fertig`);
}

// 2) Holz: neues Ereignis holz:gesammelt
check(HOLZ_EVENT === 'holz:gesammelt' && STEP_EVENTS.holz.includes('holz:gesammelt'), 'Holz-Schritt hört auf holz:gesammelt');
{ const src = readFileSync(path.join(ROOT, 'src/tech/game.js'), 'utf8');
  check(/kit\.events\.emit\('wood', n\);\s*\n\s*\/\/[^\n]*\n\s*kit\.events\.emit\('holz:gesammelt'/.test(src), 'Holz sammeln / Baum fällen (Interaktion „Holz sammeln“, Axt) sendet holz:gesammelt'); }

// 3) Trainingspfeil: jeder Pfeilschuss (bow) zählt, Treffer nicht nötig; Schwert-Kill (animalHit) zählt nicht
{ const t = setup(); t.kit.events.emit('animalHit'); check(!t.s.m.hit, 'animalHit allein (z. B. Schwert) erfüllt den Pfeil-Schritt nicht');
  t.kit.events.emit('bow'); check(t.s.m.hit === true, 'Pfeilschuss (bow) ohne Treffer erfüllt den Pfeil-Schritt'); }
check(!STEP_EVENTS.arrow.includes('animalHit'), 'Pfeil-Schritt ohne animalHit');

// 4) Handel: bestehendes Ereignis trade
{ const t = setup(); t.kit.events.emit('handel:start'); check(!t.s.m.trade, 'handel:start (Gespräch geöffnet) zählt nicht als Handel');
  t.kit.events.emit('trade', 'sell'); check(t.s.m.trade === true, 'trade (Kauf/Verkauf beim Händler) erfüllt den Handel-Schritt'); }

// 5) Doppelte Ereignisse zählen nur einmal, kein neuer Speicherschlüssel
{ const t = setup(); t.kit.events.emit('bow'); t.kit.events.emit('jagd:treffer'); t.kit.events.emit('bow');
  check(t.log.filter((x) => x === 'arrow').length === 1 && t.saves() === 1, 'Mehrere Pfeilschüsse: Schritt nur einmal gemeldet und gespeichert');
  check(Object.keys(t.s.m).sort().join(',') === 'choice,hit,holz,trade', 'Zustand nur im vorhandenen Auftragsobjekt m: ' + Object.keys(t.s.m).join(',')); }

// 6) Alter Spielstand (V4: trade + hit, ohne holz): Holz fehlt noch
{ const m = ensureMission({ trade: true, hit: true, choice: null }); check(!missionReady(m) && m.holz === false, 'Alter V4-Stand (Handel + Treffer) braucht noch Holz'); }
{ const m = ensureMission({ trade: true, hit: true, holz: true, choice: 'antike' }); check(missionReady(m) && m.choice === 'antike', 'Stand mit allen drei Schritten und Wahl bleibt erhalten'); }

// 7) Auftragsliste der Erde: drei Schritte mit Fortschritt, Deutsch
{ const ids = v4Quests('erde').map((q) => q.id).join(',');
  check(ids.startsWith('v4_handel,v5_holz,v5_pfeil'), 'Erde-Auftragsliste: Handel, Holz, Trainingspfeil (' + ids + ')');
  check(!ids.includes('v4_jagd'), 'V4-Auftrag „Ein Tier erlegen“ nicht mehr in der Erde-Liste');
  { const a = v4Quests('antike').map((q) => q.id); check(a[0] === 'sammeln' && a.length > 1 && a.slice(1).every((x) => /^v5_/.test(x)), 'Antike-Liste: Oliven-Auftrag zuerst, danach nur V5-Aufträge (' + a.join(',') + ')'); }
  const s = { m: { trade: true, holz: false, hit: true } };
  const prog = ERDE_SCHRITTE.map((q) => (questDone(q, s) ? '✓' : questProgress(q.bedingung, s))).join(' | ');
  check(prog === '✓ | Holz 0/1 | ✓', 'Fortschritt je Schritt: ' + prog);
  const leer = ERDE_SCHRITTE.map((q) => questProgress(q.bedingung, { m: {} })).join(' | ');
  check(leer === 'Handel 0/1 | Holz 0/1 | Trainingspfeil 0/1', 'Fortschritt am Anfang: ' + leer);
  check(ERDE_SCHRITTE.every((q) => checkCond(q.bedingung, { m: { trade: 1, holz: 1, hit: 1 } })), 'Bedingungen der drei Schritte über path m.*'); }

// 8) Texte deutsch, keine Sperrnamen
{ const txt = [MISSION.done, MISSION.lead, MISSION.stepTrade, MISSION.stepHolz, MISSION.stepArrow, ...ERDE_SCHRITTE.flatMap((q) => [q.titel, q.text, q.erledigt])].join(' ');
  check(!/€|https?:/.test(txt) && /drei|Holz/.test(txt), 'Texte ohne Preis und ohne Link'); }

console.log(`\n${ok} OK, ${fails.length} FEHL`);
process.exit(fails.length ? 1 : 0);
