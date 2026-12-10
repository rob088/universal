// V6: Wenn der Browser den Speicher sperrt (Privatmodus, „alle Cookies blockieren“, manche Apps mit eingebautem Browser), wirft schon der Zugriff auf
// localStorage/sessionStorage einen Fehler und das Spiel bliebe leer. Dann springt hier ein Speicher im Arbeitsspeicher ein (nur für diese Sitzung).
// Muss als ERSTES in main.js importiert werden. Bei normalem Browser passiert nichts.
function ersatz() {
  const m = new Map();
  return { getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
}
for (const name of ['localStorage', 'sessionStorage']) {
  let ok = true;
  try { const s = window[name]; s.getItem('universal-test'); } catch (_) { ok = false; }
  if (!ok) { try { Object.defineProperty(window, name, { value: ersatz(), configurable: true }); } catch (_) { /* nicht ersetzbar */ } }
}
export {};
