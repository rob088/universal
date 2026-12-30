import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const P = createRequire(import.meta.url)('../../mmo-protocol.js');

test('gültige Kernnachrichten join/pos/quest/state', () => {
  assert.equal(P.pruefe({ t: 'join', session: 's_1', create: true, game: 'welt' }), null);
  assert.equal(P.pruefe({ t: 'pos', x: 1, z: 2 }), null);
  assert.equal(P.pruefe({ t: 'quest', missionIdx: 1, missionCount: 0, quests: {} }), null);
  assert.equal(P.pruefe({ t: 'state', game: 'grabenwacht', data: { flags: [1, 0, 0] } }), null);
});

test('ungültige Nachrichten werden abgelehnt', () => {
  assert.ok(P.pruefe({ t: 'voice', sdp: {} }));
  assert.ok(P.pruefe({ t: 'pos', x: 'a', z: 1 }));
  assert.ok(P.pruefe({ t: 'join', session: '' }));
  assert.ok(P.pruefe({ t: 'state', game: 'fremd', data: {} }));
});

test('Name und Einladung werden bereinigt', () => {
  assert.equal(P.cleanName('  Maya  '), 'Maya');
  assert.equal(P.cleanInvite('k7-m2pq'), 'K7M2PQ');
});
