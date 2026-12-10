// Eigene, einfache Kartensymbole (24x24 SVG-Pfade, selbst gezeichnet). Keine fremden Grafiken.
export const ICONS = {
  haendler: 'M7 8h10l1 12H6L7 8zm2 0a3 3 0 0 1 6 0',                              // Beutel
  holz: 'M4 15h16v4H4zM6 10h12v4H6zM12 3l3 6H9z',                                 // Holzstapel + Baum
  jagd: 'M6 3c6 3 6 15 0 18M6 3v18M5 12h15M17 9l3 3-3 3',                          // Bogen + Pfeil
  auftrag: 'M12 2l10 10-10 10L2 12zM12 7v6M12 16v1.5',                             // Raute mit Ausrufezeichen
  station: 'M12 2v6M8 8h8l2 14H6zM4 12h4M16 12h4M10 14h4',                          // Turm/Antenne
  zukunft: 'M12 2l2.6 6.9L22 9.3l-5.7 4.6L18.2 21 12 17l-6.2 4 1.9-7.1L2 9.3l7.4-.4z', // Stern
  aussicht: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', // Auge
  gottheit: 'M12 3c2 3 2 6 0 9-2-3-2-6 0-9zM5 9c3 0 5 1.5 7 4-3 .5-5.500-.5-7-4zM19 9c-3 0-5 1.500-7 4 3 .5 5.500-.5 7-4zM4 19h16M8 16h8',  // Lotus
  oliven: 'M12 3c-2 3-5 4-8 4M12 3c2 2 5 2 8 1M9 9a4 5.5 0 1 0 .01 0zM16 8a3.5 5 0 1 0 .01 0',     // Oliven am Zweig
  marmor: 'M4 9l8-4 8 4v8l-8 4-8-4zM4 9l8 4 8-4M12 13v8',                           // Marmorblock
  tempel: 'M3 9l9-6 9 6zM5 10v9M9.5 10v9M14.5 10v9M19 10v9M3 21h18',                 // Säulen + Giebel
  raumschiff: 'M12 2c4 4 5 9 4.5 14h-9C7 11 8 6 12 2zM7.5 12l-3 5v3l3-2M16.5 12l3 5v3l-3-2M10 19l2 3 2-3', // Raumschiff
  wegpunkt: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  schloss: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
  spieler: 'M12 2l7 19-7-4-7 4z',
};
export const COLORS = { haendler: '#e8c25a', holz: '#8fcf6a', jagd: '#e08a5a', auftrag: '#ffd84d', station: '#7fc4ff', zukunft: '#c79bff', aussicht: '#ffffff', gottheit: '#f0c8ff', oliven: '#b5c46a', marmor: '#f2efe6', tempel: '#f3d98b', raumschiff: '#9fd4ff', wegpunkt: '#ffd24a' };
export const TYPE_LABEL = { haendler: 'Händler', holz: 'Holz', jagd: 'Jagd', auftrag: 'Aufträge', station: 'Raumstation', zukunft: 'Zukunft 1', aussicht: 'Aussichtspunkt', gottheit: 'Gottheiten', oliven: 'Oliven', marmor: 'Marmor', tempel: 'Tempel', raumschiff: 'Raumschiff' };
export function svg(type, cls = '') {
  const d = ICONS[type] || ICONS.auftrag;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
}
const p2d = {};
export function path2d(type) { return (p2d[type] ||= new Path2D(ICONS[type] || ICONS.auftrag)); }
