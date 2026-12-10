// V6 · Physik der Elemente (Worker „physik“): geworfene Steine und Element-Stöße fliegen, fallen, treffen Boden oder Ziele.
import { nachricht, pruefe } from '../net/protokoll.js';
import { faktor, FIGUREN } from '../v6/element-regeln.js';

const ELEM = ['erde', 'wasser', 'feuer', 'luft'];
// Flugwerte je Fähigkeit (neutraler Standard): Tempo, Steigung, Schwerkraft, Lebensdauer, Radius
const FLUG = {
  stein_werfen: { v: 17, auf: 3.5, g: 9.8, leben: 4, r: 0.35 },
  wasserstrahl: { v: 20, auf: 1.2, g: 3.0, leben: 1.6, r: 0.3 },
  feuerstoss: { v: 22, auf: 0.6, g: 0.0, leben: 1.3, r: 0.32 },
  windstoss: { v: 26, auf: 0.0, g: 0.0, leben: 0.9, r: 0.6 },
};
export const MAX_KOERPER = 8;

export function createPhysik(send) {
  const koerper = []; let nextId = 1;
  return function handle(m) {
    if (pruefe(m)) return false;
    const d = m.daten;
    if (m.typ === 'baendigen:effekt') {
      const F = FLUG[d.faehigkeit]; if (!F) return true; // Wand, Heben: keine Flugkörper
      if (koerper.length >= MAX_KOERPER) { const alt = koerper.shift(); send(nachricht('physik:entfernt', { id: alt.id, grund: 'grenze' }, 'physik', m.tick)); }
      const f = faktor(d.stufe), [dx, dy, dz] = d.richtung, l = Math.hypot(dx, dy, dz) || 1;
      koerper.push({ id: nextId++, el: d.element, stufe: d.stufe, e: Math.max(0, ELEM.indexOf(d.element)), art: d.faehigkeit === 'stein_werfen' ? 1 : 2, figur: d.figur,
        p: d.position.slice(0, 3), v: [dx / l * F.v * f, dy / l * F.v * f + F.auf, dz / l * F.v * f], g: F.g, leben: F.leben * f, r: F.r * (0.8 + 0.2 * f), boden: -1e9 });
      return true;
    }
    if (m.typ === 'physik:schritt') {
      const dt = Math.min(0.1, Math.max(0, d.dt));
      const boden = new Map(d.boden.map(([id, h]) => [id, h]));
      const out = [];
      for (let i = koerper.length - 1; i >= 0; i--) {
        const k = koerper[i]; if (boden.has(k.id)) k.boden = boden.get(k.id);
        k.v[1] -= k.g * dt; for (let a = 0; a < 3; a++) k.p[a] += k.v[a] * dt; k.leben -= dt;
        let grund = k.leben <= 0 ? 'zeit' : k.p[1] - k.r <= k.boden ? 'boden' : null;
        for (const z of d.ziele) { // [x, y, z, r, id, art]
          // Kein PvP / kein Freundtreffer: nur Ziele der Art aus figuren.json team.ziele (Monster); Verbündete fliegen durch
          if (!FIGUREN.team.ziele.includes(z[5] || 'verbuendet')) continue;
          if (Math.hypot(k.p[0] - z[0], k.p[1] - z[1], k.p[2] - z[2]) < k.r + z[3]) {
            send(nachricht('baendigen:kollision', { figur: k.figur, objekt: String(z[4]), position: k.p.slice(), element: k.el, stufe: k.stufe }, 'physik', m.tick)); grund = 'treffer'; break;
          }
        }
        if (grund) { koerper.splice(i, 1); send(nachricht('physik:entfernt', { id: k.id, grund }, 'physik', m.tick)); continue; }
        out.push([k.id, k.p[0], k.p[1], k.p[2], k.e, k.art]);
      }
      send(nachricht('physik:koerper', { liste: out }, 'physik', m.tick));
      return true;
    }
    return false;
  };
}
