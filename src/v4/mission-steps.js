// V5 · Erde-Auftrag mit drei Schritten vor dem Wandel: (1) 1 Handel mit dem Händler, (2) 1 Baum gefällt bzw. Holz gesammelt,
// (3) 1 Trainingspfeil geschossen (jeder Pfeilschuss zählt, ein Treffer ist nicht nötig). Reine Logik ohne DOM, damit sie in Node prüfbar ist.
// Zustand liegt im vorhandenen Auftragsobjekt des Spielstands (m): { trade, hit, holz, choice }. Kein neuer Speicherschlüssel.
// m.hit bleibt der Name für den Pfeil-Schritt (V4: Bogentreffer), damit alte Spielstände und Tests weiter passen.

export const STEPS = ['trade', 'holz', 'arrow'];
export const STEP_QUEST = { trade: 'v4_handel', holz: 'v5_holz', arrow: 'v5_pfeil' };

/** Ereignisse, die einen Schritt erfüllen. */
export const STEP_EVENTS = {
  trade: ['trade'],
  holz: ['holz:gesammelt'],
  arrow: ['bow', 'jagd:treffer'],
};
export const HOLZ_EVENT = 'holz:gesammelt';

const on = (v) => v === true || v === 1;

export function ensureMission(m) {
  const x = m && typeof m === 'object' ? m : {};
  x.trade = on(x.trade); x.hit = on(x.hit); x.holz = on(x.holz);
  if (x.choice === undefined) x.choice = null;
  return x;
}

export function stepDone(m, step) {
  if (!m) return false;
  if (step === 'trade') return on(m.trade);
  if (step === 'holz') return on(m.holz);
  if (step === 'arrow') return on(m.hit);
  return false;
}

export function missionProgress(m) {
  const done = STEPS.filter((s) => stepDone(m, s)).length;
  return { done, total: STEPS.length, steps: Object.fromEntries(STEPS.map((s) => [s, stepDone(m, s)])) };
}

export function missionReady(m) { return STEPS.every((s) => stepDone(m, s)); }

/**
 * Hört auf die Schritt-Ereignisse und trägt sie in m ein.
 * @param {{ events: { on(n:string, f:Function):void, emit?(n:string, p?:object):void } }} kit
 * @param {{ state: () => object, save?: () => void, onStep?: (step:string, m:object) => void }} o
 */
export function wireMissionSteps(kit, o) {
  const mark = (step) => {
    const s = o.state(); if (!s) return;
    const m = ensureMission(s.m); s.m = m;
    const key = step === 'arrow' ? 'hit' : step;
    if (m[key]) return;
    m[key] = true; o.save && o.save();
    o.onStep && o.onStep(step, m);
  };
  for (const step of STEPS) for (const ev of STEP_EVENTS[step]) {
    kit.events.on(ev, () => mark(step));
  }
  return { mark };
}
