// V6 · Worker-Einstieg „welt“: Nachrichten nach src/net/protokoll.js
import { createWelt } from './welt.js';
const handle = createWelt((m) => self.postMessage(m));
self.onmessage = (e) => { if (e.data && e.data.typ === 'kanal:start') { self.postMessage({ typ: 'kanal:bereit', tick: 0, absender: 'welt', daten: { worker: 'welt' } }); return; } handle(e.data); };
