// V7-Ausbau · Chat: nur feste neutrale Sätze für Figuren, Freitext gesäubert/gekürzt/gefiltert, kein Netz, kein Speichern.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createChat, PHRASEN, EMOTES, ANTWORTEN, filterText, MAX_ZEICHEN, SPERR_SET } from '../../src/v7/chat.js';
import { saeubern } from '../../src/v7/textfilter.js';
import { nameVon } from '../../src/v7/regeln.js';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const L = require('../blocked-lists.js');
const { scanText } = require('./sperr-scan.cjs');
const j = (...p) => p.join('');
const gruppeAttrappe = () => { const g = new Set(); return { hat: (a) => g.has(a), dazu: (a) => g.add(a), weg: (a) => g.delete(a), g }; };

test('Schnellsätze und Antworten: deutsch, kurz, neutral, ohne Sperrbegriffe', () => {
  assert.deepEqual(PHRASEN.map((p) => p.text), ['Hallo!', 'Wer bist du?', 'Lass uns zusammen erkunden!', 'Schau mal hier!', 'Warte hier auf mich.', 'Bis später!']);
  const alle = [...PHRASEN.map((p) => p.text), ...Object.values(ANTWORTEN).flat(), ...EMOTES.map((e) => e.name)];
  for (const t of alle) { assert.ok(t.length <= 40, t); assert.equal(scanText(t).length, 0, t); assert.ok(!/[€$]|https?:/.test(t), t); }
  assert.equal(EMOTES.length, 6);
});

test('Figur antwortet nur mit festen Sätzen; Gruppe: erkunden → dabei, warten → bleibt', () => {
  const g = gruppeAttrappe(); const c = createChat({ gruppe: g }); c.oeffnen('doris');
  const erlaubt = new Set(Object.values(ANTWORTEN).flat().map((t) => t.replace('{name}', nameVon('doris'))));
  const r1 = c.phrase('wer'); assert.equal(r1.spieler.text, 'Wer bist du?'); assert.match(r1.antwort.text, /Doris/); assert.ok(erlaubt.has(r1.antwort.text));
  const r2 = c.phrase('erkunden'); assert.equal(r2.aktion, 'dazu'); assert.ok(g.hat('doris'));
  assert.equal(c.phrase('erkunden').aktion, null, 'schon dabei');
  const r3 = c.phrase('warte'); assert.equal(r3.aktion, 'weg'); assert.ok(!g.hat('doris'));
  assert.equal(c.phrase('tschuess').aktion, 'zu');
  for (const t of ['Was machst du hier?', 'Erzähl mir eine Geschichte', 'x'.repeat(300)]) { const r = c.frei(t); assert.ok(erlaubt.has(r.antwort.text), r.antwort.text); }
  const e = c.emote('herz'); assert.equal(e.spieler.emote, 'herz'); assert.equal(e.antwort.emote, 'herz');
  assert.equal(c.emote('unbekannt'), null); assert.equal(c.phrase('unbekannt'), null);
  for (const v of c.verlauf) if (v.wer !== 'spieler' && v.text) assert.ok(erlaubt.has(v.text), v.text);
  c.schliessen(); assert.equal(c.frei('Hallo'), null, 'ohne Partner nichts');
});

test('Freitext: max. 120 Zeichen, Steuerzeichen raus, leer → nichts, HTML bleibt reiner Text', () => {
  const c = createChat({}); c.oeffnen('simon');
  const r = c.frei('a'.repeat(500)); assert.equal(Array.from(r.spieler.text).length, MAX_ZEICHEN);
  assert.equal(saeubern('  Hallo\n\twelt\u0000\u202e ! '), 'Hallo welt !');
  assert.equal(c.frei('   \n  '), null);
  const x = c.frei('<img src=x onerror=alert(1)>'); assert.equal(x.spieler.text, '<img src=x onerror=alert(1)>', 'unverändert als Text (Anzeige nur über textContent)');
  assert.equal(Array.from(saeubern('😀'.repeat(200))).length, MAX_ZEICHEN);
});

test('Freitext-Filter: alle Sperrnamen, Firmen, fremden Titel und Wendungen werden zu ***', () => {
  const liste = [...L.blockedRealNames, ...L.blockedBrands, ...L.blockedGames, ...L.blockedWendungen];
  for (const w of liste) {
    for (const v of [w, w.toUpperCase(), w.toLowerCase()]) { const r = filterText('Hallo ' + v + ' wie gehts'); assert.ok(r.treffer > 0 && r.text.includes('***'), v); assert.equal(scanText(r.text).length, 0, r.text); }
  }
  for (const t of [j('Ava', 'tarin'), j('Ava', 'tarinnen'), j('Meisterin aller ', 'vier Elemente'), j('Meister der ', 'vier Elemente'), j('Wie geht es den Dr', 'eien?'), j('freund des ', 'WASSERS')]) {
    const r = filterText('Du ' + t + ' hier'); assert.ok(r.text.includes('***'), t); assert.equal(scanText(r.text).length, 0, r.text);
  }
  // Schreibvarianten: buchstabiert, Satzzeichen, Akzente
  for (const t of [j('L e v ', 'e n t'), j('Lev', 'ent!'), j('Ä', 'g', 'äis-Kapitän'), j('Rag', 'nar,'), j('Bar', 'ba', 'rossa.')]) assert.ok(filterText(t).text.includes('***'), t);
  // Freie Wörter bleiben
  for (const t of ['Hallo Doris, lass uns zum Leuchtturm!', 'Simon und Maya', 'Herrin der vier Elemente', 'Ruhe des Wassers', 'Stell dich hierhin', 'Larven im Teich']) assert.equal(filterText(t).text, t, t);
});

test('Sperr-Prüfsummen: aktuell, keine Klartext-Sperrwörter im Spiel', () => {
  execFileSync('node', [path.join(root, 'tools/chat-sperre.mjs'), '--pruefen'], { stdio: 'pipe' });
  const roh = fs.readFileSync(path.join(root, 'src/v7/chat-sperre.json'), 'utf8'); assert.equal(scanText(roh).length, 0);
  assert.ok(SPERR_SET.size > 50); for (const h of SPERR_SET) assert.match(h, /^[0-9a-f]+$/);
});

test('Chat bleibt lokal: kein Netz, kein Speichern des Chat-Texts', () => {
  for (const f of ['src/v7/chat.js', 'src/v7/chat-ui.js', 'src/v7/textfilter.js']) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeerConnection|localStorage|sessionStorage|indexedDB|innerHTML\s*\+?=\s*(?!['`\s])/.test(s.replace(/^\s*\/\/.*$/gm, '')), f);
  }
  const ui = fs.readFileSync(path.join(root, 'src/v7/chat-ui.js'), 'utf8');
  assert.ok(/textContent = e\.emote/.test(ui) && /e\.preventDefault\(\)/.test(ui), 'Anzeige über textContent, Formular sendet nie');
  assert.ok(!/action=/.test(ui), 'Formular ohne Ziel-Adresse');
});
