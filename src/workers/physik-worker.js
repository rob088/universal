// V6 · Worker-Einstieg „physik“: Nachrichten nach src/net/protokoll.js
import { createPhysik } from './physik.js';
const handle = createPhysik((m) => self.postMessage(m));
self.onmessage = (e) => { if (e.data && e.data.typ === 'kanal:start') { self.postMessage({ typ: 'kanal:bereit', tick: 0, absender: 'physik', daten: { worker: 'physik' } }); return; } handle(e.data); };
