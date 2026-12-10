// V6 · Leichtmodus: EIN Worker rechnet Welt, Bändigen und Physik (weniger Threads). Gleiche Nachrichten wie die getrennten Worker.
import { createWelt } from './welt.js';
import { createBaendigen } from './baendigen.js';
import { createPhysik } from './physik.js';
const send = (m) => self.postMessage(m);
let baendigen = null;
const welt = createWelt(send);
const physik = createPhysik((m) => { send(m); if (m.typ === 'baendigen:kollision') baendigen(m); });
baendigen = createBaendigen((m) => { send(m); if (m.typ === 'baendigen:effekt') physik(m); });
self.onmessage = (e) => {
  const m = e.data; if (!m || typeof m.typ !== 'string') return;
  if (m.typ === 'kanal:start') { send({ typ: 'kanal:bereit', tick: 0, absender: 'welt', daten: { worker: 'kombi' } }); return; }
  if (m.typ.startsWith('welt:')) welt(m); else if (m.typ.startsWith('physik:')) physik(m); else baendigen(m);
};
