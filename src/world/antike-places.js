// Iteration 1 · AP1.1 · T-1/T-2 (UniUSK · Toolbot): Orte der Antike als Daten + Trigger-Zonen, Wegesuche ohne Sackgassen.
// - Orte kommen aus den Plätzen (pois) des Stadtmoduls src/js/antike-city.js bzw. den Zonen aus src/tech/antike-terrain.js.
// - Betreten/Verlassen sendet `place:enter` / `place:leave` auf kit.events (Payload siehe PLACE_EVENT_DOC unten).
// - Besuchte Orte landen im vorhandenen Feld `visited` des Antike-Spielstands (kein neuer Speicher-Schlüssel).
// - Keine Geometrie, keine Draw-Calls: Trigger und Wegesuche sind reine Daten/Rechnung.
// Nur Deutsch in angezeigten Texten. Keine neuen Abhängigkeiten außer three (über die Importmap).

/**
 * Orte der Antike. `poi` = Platz-ID aus city.pois, `zone` = Zone aus terrain.zones (für Orte außerhalb der Stadt).
 * `radius` überschreibt den Radius aus dem Stadtmodul. `center: true` nimmt die Mitte (cx/cz) statt des Eingangs.
 * Reihenfolge = Reihenfolge der Ereignisse, wenn mehrere Orte im selben Bild betreten werden.
 */
export const ANTIKE_PLACES = [
  { id: 'tor', poi: 'gate', label: 'Stadttor', radius: 7 },
  { id: 'wohnviertel', poi: 'quarter', label: 'Wohnviertel', radius: 14 },
  { id: 'forum', poi: 'forum', label: 'Forum', radius: 16 },
  { id: 'brunnen', poi: 'fountain', label: 'Brunnen', radius: 4.5 },
  { id: 'saeulenhalle', poi: 'stoa', label: 'Säulenhalle', radius: 6 },
  { id: 'altar', poi: 'altar', label: 'Altar', radius: 4 },
  // Mitte des Tempels, Radius 16.5 ≥ dem alten Besuchs-Toast in antike.js (16 um die Mitte): unser Eintritt kommt nie zu spät
  { id: 'tempel', poi: 'temple', center: true, label: 'Tempel', radius: 16.5 },
  { id: 'rundtempel', poi: 'chakraTemple', center: true, label: 'Rundtempel', radius: 9 },
];

/** Nur Wegziele (KEINE Trigger, kein place:enter, kein visited): Landeplatz, Olivenhain, Marmorbruch (Zonen aus antike-terrain.js). */
export const ANTIKE_NAV_TARGETS = [
  { id: 'landeplatz', zone: 'landing', label: 'Landeplatz' },
  { id: 'olivenhain', zone: 'olives', label: 'Olivenhain' },
  { id: 'marmorbruch', zone: 'quarry', label: 'Marmorbruch' },
];

/** Hysterese gegen Rand-Flackern: Verlassen erst bei radius + HYSTERESIS (Lead-Paket T-1: 1.5 Einheiten). */
export const HYSTERESIS = 1.5;

export const PLACE_EVENT_DOC = {
  'place:enter': '{ id, name, world, first }  first = true genau beim ersten Betreten (danach false, auch nach Neuladen)',
  'place:leave': '{ id, name, world }',
};

/**
 * Orte + Trigger erzeugen.
 * @param {object} o
 * @param {object} o.kit            Kit aus createGameKit (events, controller, terrain, onUpdate)
 * @param {()=>object} [o.getCity]  liefert das aktuelle Stadtmodul (game.city); Stadt wird bei Leichtmodus neu gebaut
 * @param {object} [o.city]         alternativ: Stadtmodul direkt
 * @param {()=>{visited:object}} [o.state]  Antike-Spielstand (game.state); `visited[id]` wird gesetzt
 * @param {()=>void} [o.persist]    Spielstand speichern (sonst nur im Speicher)
 * @param {string} [o.world='antike']
 * @param {boolean} [o.autoUpdate=true]  update() selbst pro Bild über kit.onUpdate aufrufen
 */
export function createAntikePlaces(o = {}) {
  const kit = o.kit, world = o.world || 'antike';
  const getCity = o.getCity || (() => o.city || null);
  const zones = (kit && kit.terrain && kit.terrain.zones) || o.zones || {};
  const state = o.state || null;
  const visited = () => { const s = state && state(); return s ? (s.visited ||= {}) : null; };
  // „Schon bekannt“ einmal beim Start aus dem Spielstand: so meldet first nur dieses Modul (siehe Hinweis Tempel oben)
  const known = Object.create(null);
  { const v = visited(); if (v) for (const k of Object.keys(v)) if (v[k]) known[k] = true; }

  const places = [];
  // flache Zahlen-Arrays für update() ohne Allokationen
  let n = 0, PX = new Float64Array(0), PZ = new Float64Array(0), R2in = new Float64Array(0), R2out = new Float64Array(0), inside = new Uint8Array(0);
  function resolve() {
    const city = getCity(); const pois = (city && city.pois) || [];
    places.length = 0;
    for (const d of ANTIKE_PLACES) {
      let x, z, r = d.radius;
      if (d.poi) { const p = pois.find((q) => q.id === d.poi); if (!p) continue; x = d.center ? (p.cx ?? p.x) : p.x; z = d.center ? (p.cz ?? p.z) : p.z; if (r == null) r = p.radius || p.r || 6; }
      else if (d.zone) { const zz = zones[d.zone]; if (!zz) continue; x = zz.x; z = zz.z; if (r == null) r = zz.r; }
      else { x = d.x; z = d.z; }
      places.push({ id: d.id, label: d.label, x, z, radius: r });
    }
    const was = inside; n = places.length;
    PX = new Float64Array(n); PZ = new Float64Array(n); R2in = new Float64Array(n); R2out = new Float64Array(n); inside = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const p = places[i]; PX[i] = p.x; PZ[i] = p.z; R2in[i] = p.radius * p.radius; const ro = p.radius + HYSTERESIS; R2out[i] = ro * ro; if (i < was.length) inside[i] = was[i]; }
  }
  resolve();
  let lastCity = getCity();

  const emit = (name, payload) => { if (kit && kit.events) kit.events.emit(name, payload); };
  function enter(i) {
    const p = places[i], first = !known[p.id];
    if (first) { known[p.id] = true; const v = visited(); if (v && !v[p.id]) { v[p.id] = true; if (o.persist) try { o.persist(); } catch (_) { /* privat */ } } }
    emit('place:enter', { id: p.id, name: p.label, world, first });
  }
  /** Pro Bild: Spielerposition prüfen. Keine Allokationen im Normalfall. */
  function update(pos) {
    const c = getCity(); if (c !== lastCity) { lastCity = c; resolve(); }
    const x = pos.x, z = pos.z;
    // erst alle Austritte, dann alle Eintritte (Reihenfolge stabil bei Teleport)
    for (let i = 0; i < n; i++) {
      if (!inside[i]) continue; const dx = x - PX[i], dz = z - PZ[i];
      if (dx * dx + dz * dz > R2out[i]) { inside[i] = 0; const p = places[i]; emit('place:leave', { id: p.id, name: p.label, world }); }
    }
    for (let i = 0; i < n; i++) {
      if (inside[i]) continue; const dx = x - PX[i], dz = z - PZ[i];
      if (dx * dx + dz * dz <= R2in[i]) { inside[i] = 1; enter(i); }
    }
  }
  const off = [];
  if (kit && o.autoUpdate !== false && kit.onUpdate) {
    let alive = true; kit.onUpdate(() => { if (alive) update(kit.player.position); }); off.push(() => { alive = false; });
  }

  const nav = createNav({ kit, getCity });
  const api = {
    world, places, update,
    /** Orte, in denen der Spieler gerade steht (IDs). */
    current: () => places.filter((_, i) => inside[i]).map((p) => p.id),
    get: (id) => places.find((p) => p.id === id) || null,
    /** Ort als erreichbares Ziel (Mitte, sonst nächster freier Punkt). */
    target: (id) => {
      const p = api.get(id); if (p) return nav.nearestFree(p.x, p.z, Math.min(6, p.radius));
      const t = ANTIKE_NAV_TARGETS.find((q) => q.id === id), zz = t && zones[t.zone]; return zz ? nav.nearestFree(zz.x, zz.z, 8) : null;
    },
    nav,
    dispose() { for (const f of off) f(); },
  };
  return api;
}

/**
 * Wegesuche auf einem Raster (A*), gebaut aus den echten Hindernissen des Spiels (controller.colliders + blocked),
 * Wasser (terrain.isWater) und Weltgrenze (terrain.half - controller.margin). Für T-2: Erreichbarkeit nachweisen
 * und eine Folge von Wegpunkten für controller.goTo liefern (Laufen ohne Hängenbleiben).
 * Wird erst beim ersten Aufruf gebaut und neu gebaut, wenn sich die Hindernisliste ändert.
 */
export function createNav(o = {}) {
  const kit = o.kit, CELL = o.cell ?? 1, CLEAR = o.clearance ?? 0.55;
  let grid = null, sig = '';
  const T = () => kit.terrain, C = () => kit.controller;
  function signature() { const c = C(); return c.colliders.length + ':' + c.blocked.length + ':' + (o.getCity && o.getCity() ? o.getCity().stats.lite : ''); }
  function build() {
    const t = T(), c = C(), lim = t.half - (c.margin ?? 14) - 0.5;
    const N = Math.floor((2 * lim) / CELL) + 1, x0 = -lim, z0 = -lim;
    const block = new Uint8Array(N * N); // 0 frei, 1 Hindernis, 2 Wasser
    const cost = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = x0 + i * CELL, z = z0 + j * CELL, k = j * N + i;
      if (t.isWater(x, z)) { block[k] = 2; continue; }
      const h = t.getHeightAt(x, z), g = Math.max(Math.abs(t.getHeightAt(x + CELL, z) - h), Math.abs(t.getHeightAt(x, z + CELL) - h)) / CELL;
      cost[k] = 1 + Math.max(0, g - 0.3) * 4; // steile Stellen meiden, aber nicht sperren (Spieler bremst nur)
    }
    const mark = (cx, cz, r) => {
      const rr = r + CLEAR, i0 = Math.max(0, Math.floor((cx - rr - x0) / CELL)), i1 = Math.min(N - 1, Math.ceil((cx + rr - x0) / CELL));
      const j0 = Math.max(0, Math.floor((cz - rr - z0) / CELL)), j1 = Math.min(N - 1, Math.ceil((cz + rr - z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + i * CELL - cx, dz = z0 + j * CELL - cz; if (dx * dx + dz * dz < rr * rr && !block[j * N + i]) block[j * N + i] = 1; }
    };
    for (const k of c.colliders) mark(k.x, k.z, k.r);
    for (const b of c.blocked) mark(b.x, b.z, b.r);
    grid = { N, x0, z0, block, cost }; sig = signature();
    return grid;
  }
  const G = () => (grid && sig === signature() ? grid : build());
  const toCell = (g, x, z) => [Math.round((x - g.x0) / CELL), Math.round((z - g.z0) / CELL)];
  const free = (g, i, j) => i >= 0 && j >= 0 && i < g.N && j < g.N && !g.block[j * g.N + i];
  function nearestFree(x, z, maxR = 6) {
    const g = G(); const [ci, cj] = toCell(g, x, z);
    for (let r = 0; r <= Math.ceil(maxR / CELL); r++) {
      let best = null, bd = Infinity;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !free(g, i, j)) continue;
        const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = { x: g.x0 + i * CELL, z: g.z0 + j * CELL }; }
      }
      if (best) return best;
    }
    return null;
  }
  /** Von jedem freien Feld aus erreichbare Felder (8er-Nachbarschaft) – für den Erreichbarkeits-Test. */
  function floodFrom(x, z) {
    const g = G(), s = nearestFree(x, z); if (!s) return null;
    const [si, sj] = toCell(g, s.x, s.z), seen = new Uint8Array(g.N * g.N), q = new Int32Array(g.N * g.N); let h = 0, t = 0;
    seen[sj * g.N + si] = 1; q[t++] = sj * g.N + si;
    while (h < t) {
      const k = q[h++], i = k % g.N, j = (k / g.N) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (!free(g, ni, nj)) continue;
        if (di && dj && (!free(g, i + di, j) || !free(g, i, j + dj))) continue; // keine Ecken schneiden
        const nk = nj * g.N + ni; if (!seen[nk]) { seen[nk] = 1; q[t++] = nk; }
      }
    }
    return { reached: (x2, z2) => { const [i, j] = toCell(g, x2, z2); return i >= 0 && j >= 0 && i < g.N && j < g.N && !!seen[j * g.N + i]; }, count: t };
  }
  /** Gerade Linie frei? (für das Glätten der Wegpunkte) */
  function lineFree(g, ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / (CELL * 0.35)));
    for (let s = 0; s <= n; s++) { const x = ax + ((bx - ax) * s) / n, z = az + ((bz - az) * s) / n; const [i, j] = toCell(g, x, z); if (!free(g, i, j)) return false; }
    return true;
  }
  /** A*-Weg als Wegpunkte [{x,z}, …] (geglättet) oder null, wenn kein Weg. */
  function findPath(ax, az, bx, bz) {
    const g = G(), s = nearestFree(ax, az, 3), e = nearestFree(bx, bz, 6); if (!s || !e) return null;
    const [si, sj] = toCell(g, s.x, s.z), [ei, ej] = toCell(g, e.x, e.z), N = g.N, NN = N * N;
    const gS = new Float32Array(NN).fill(Infinity), from = new Int32Array(NN).fill(-1), closed = new Uint8Array(NN);
    // einfacher Binär-Heap
    const hk = [], hf = [];
    const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [hk[p], hk[i]] = [hk[i], hk[p]]; [hf[p], hf[i]] = [hf[i], hf[p]]; i = p; } };
    const pop = () => { const k = hk[0], lk = hk.pop(), lf = hf.pop(); if (hk.length) { hk[0] = lk; hf[0] = lf; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hk.length && hf[l] < hf[m]) m = l; if (r < hk.length && hf[r] < hf[m]) m = r; if (m === i) break; [hk[m], hk[i]] = [hk[i], hk[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } } return k; };
    const hEst = (i, j) => Math.hypot(i - ei, j - ej);
    const sk = sj * N + si, ek = ej * N + ei; gS[sk] = 0; push(sk, hEst(si, sj));
    while (hk.length) {
      const k = pop(); if (closed[k]) continue; closed[k] = 1; if (k === ek) break;
      const i = k % N, j = (k / N) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (!free(g, ni, nj)) continue;
        if (di && dj && (!free(g, i + di, j) || !free(g, i, j + dj))) continue;
        const nk = nj * N + ni; if (closed[nk]) continue;
        const ng = gS[k] + (di && dj ? 1.4142 : 1) * g.cost[nk];
        if (ng < gS[nk]) { gS[nk] = ng; from[nk] = k; push(nk, ng + hEst(ni, nj)); }
      }
    }
    if (!closed[ek]) return null;
    const raw = []; for (let k = ek; k !== -1; k = from[k]) raw.push({ x: g.x0 + (k % N) * CELL, z: g.z0 + ((k / N) | 0) * CELL });
    raw.reverse();
    // Glätten: so weit wie möglich geradeaus
    const out = [raw[0]]; let a = 0;
    while (a < raw.length - 1) { let b = raw.length - 1; while (b > a + 1 && !lineFree(g, raw[a].x, raw[a].z, raw[b].x, raw[b].z)) b--; out.push(raw[b]); a = b; }
    return out;
  }
  /**
   * Spieler über Wegpunkte laufen lassen (controller.goTo je Abschnitt). Rückgabe: Abbruch-Funktion.
   * @param {{x:number,z:number}} to @param {{run?:boolean, onArrive?:Function, onStuck?:Function, stop?:number}} [opt]
   */
  function walkTo(to, opt = {}) {
    const c = C(), p = kit.player.position, path = findPath(p.x, p.z, to.x, to.z);
    if (!path) { opt.onStuck && opt.onStuck({ reason: 'kein_weg' }); return () => {}; }
    let i = 1, live = true;
    const next = () => {
      if (!live) return;
      if (i >= path.length) { opt.onArrive && opt.onArrive(); return; }
      const w = path[i++], last = i >= path.length;
      c.goTo(w.x, w.z, { run: opt.run !== false, stop: last ? (opt.stop ?? 0.6) : 0.9, onArrive: next, onStuck: () => { live = false; opt.onStuck && opt.onStuck({ reason: 'haengt', at: { x: p.x, z: p.z }, waypoint: w }); } });
    };
    next();
    return () => { live = false; c.stop(); };
  }
  return { grid: G, nearestFree, floodFrom, findPath, walkTo, rebuild: build };
}
