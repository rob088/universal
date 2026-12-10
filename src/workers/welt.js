// V6 · Welt-Rechnung (Worker „welt“): welche Figuren/Tiere sind nah genug für volle Animation (LOD). Im Angriff wird der Kreis enger.
import { nachricht, pruefe } from '../net/protokoll.js';

export const LOD = { voll: 90, kampf: 35 };
export function createWelt(send) {
  return function handle(m) {
    if (pruefe(m) || m.typ !== 'welt:schritt') return false;
    const [px, , pz] = m.daten.spieler, kampf = !!m.daten.kampf, R = kampf ? LOD.kampf : LOD.voll;
    const nah = [];
    for (const o of m.daten.objekte) { const d = Math.hypot(o[1] - px, o[2] - pz); if (d < R) nah.push(o[0]); } // [id, x, z]
    send(nachricht('welt:lod', { nah, kampf }, 'welt', m.tick));
    return true;
  };
}
