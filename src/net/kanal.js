// V6 · Kanal zwischen Hauptprozess und Workern. Der Hauptprozess nimmt alle Eingaben an und verteilt Nachrichten (Stern, kein Worker spricht direkt mit einem anderen).
// Desktop: drei Worker (welt, baendigen, physik). Leichtmodus: ein Worker (kombi). Ohne Worker-Unterstützung oder ?worker=0: gleiche Logik im Hauptprozess (lokal).
// Alle Nachrichten werden mit src/net/protokoll.js geprüft (beim Senden und beim Empfang).
import { nachricht, pruefe } from './protokoll.js';
import { createWelt } from '../workers/welt.js';
import { createBaendigen } from '../workers/baendigen.js';
import { createPhysik } from '../workers/physik.js';

const ZIEL = (typ) => (typ.startsWith('welt:') ? 'welt' : typ.startsWith('physik:') ? 'physik' : typ.startsWith('team:') || typ.startsWith('voice:') ? 'netz' : 'baendigen');

export function createKanal(o = {}) {
  const hoerer = new Map(); let tick = 0;
  const stats = { gesendet: 0, empfangen: 0, verworfen: 0 };
  const api = { modus: 'lokal', worker: [], stats, bereit: 0,
    on(typ, f) { if (!hoerer.has(typ)) hoerer.set(typ, []); hoerer.get(typ).push(f); return () => { const l = hoerer.get(typ); l.splice(l.indexOf(f), 1); }; },
    send(typ, daten) { const m = nachricht(typ, daten, 'hauptprozess', tick); stats.gesendet++; route(m); return m; },
    tick() { tick++; return tick; },
    dispose() { for (const w of Object.values(W)) w.terminate && w.terminate(); },
  };
  function liefern(m) {
    if (pruefe(m)) { stats.verworfen++; return; }
    stats.empfangen++;
    for (const f of hoerer.get(m.typ) || []) { try { f(m.daten, m); } catch (e) { console.error('Kanal-Hörer', m.typ, e); } }
  }
  const W = {};
  const params = new URLSearchParams(location.search);
  const mitWorkern = typeof Worker !== 'undefined' && params.get('worker') !== '0' && o.workerUrl;
  if (mitWorkern) {
    try {
      const namen = o.lite ? ['kombi'] : ['welt', 'baendigen', 'physik'];
      for (const n of namen) {
        const w = new Worker(o.workerUrl(n));
        w.onmessage = (e) => {
          const m = e.data; if (!m) return;
          if (m.typ === 'kanal:bereit') { api.bereit++; return; }
          // Stern: Wirkung -> Physik, Treffer -> Bändigen (bei kombi erledigt das der Worker selbst)
          if (n !== 'kombi' && m.typ === 'baendigen:effekt' && W.physik) W.physik.postMessage(m);
          if (n !== 'kombi' && m.typ === 'baendigen:kollision' && W.baendigen) W.baendigen.postMessage(m);
          liefern(m);
        };
        w.onerror = (e) => { console.warn('Worker-Fehler', n, e.message); };
        w.postMessage({ typ: 'kanal:start', tick: 0, absender: 'hauptprozess', daten: { lite: !!o.lite } });
        W[n] = w;
      }
      api.modus = o.lite ? 'kombi' : 'getrennt'; api.worker = namen;
    } catch (e) { console.warn('Worker nicht verfügbar, lokal', e); for (const k of Object.keys(W)) delete W[k]; }
  }
  // Lokal: gleiche Logik ohne Thread (Fallback)
  let L = null;
  if (!Object.keys(W).length) {
    L = {};
    L.welt = createWelt(liefern);
    L.physik = createPhysik((m) => { liefern(m); if (m.typ === 'baendigen:kollision') L.baendigen(m); });
    L.baendigen = createBaendigen((m) => { liefern(m); if (m.typ === 'baendigen:effekt') L.physik(m); });
    api.modus = 'lokal'; api.worker = [];
  }
  function route(m) {
    const z = ZIEL(m.typ);
    // Team/Voice: gehört zur Instanz-Verbindung (Mehrspieler, noch nicht gebaut); bis dahin nur lokal an die Hörer
    if (z === 'netz') { queueMicrotask(() => liefern(m)); return; }
    if (L) { queueMicrotask(() => L[z](m)); return; }
    (W.kombi || W[z]).postMessage(m);
  }
  return api;
}
