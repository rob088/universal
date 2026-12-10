// V6 · Worker-Einstieg „baendigen“: Nachrichten nach src/net/protokoll.js
import { createBaendigen } from './baendigen.js';
const handle = createBaendigen((m) => self.postMessage(m));
self.onmessage = (e) => { if (e.data && e.data.typ === 'kanal:start') { self.postMessage({ typ: 'kanal:bereit', tick: 0, absender: 'baendigen', daten: { worker: 'baendigen' } }); return; } handle(e.data); };
