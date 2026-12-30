import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const P = createRequire(import.meta.url)('../../mmo-protocol.js');

test('Server nutzt dasselbe Protokoll', () => {
  assert.equal(P.pruefe({ t: 'login', name: 'Doris Mayer' }), null);
  assert.equal(P.pruefe({ t: 'pos', x: 0, z: 18, h: 1 }), null);
});
