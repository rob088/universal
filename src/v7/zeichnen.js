// V7 · Figuren im Comic-Stil, selbst im Code gezeichnet (Canvas2D): geschichtete Grundformen mit Tusche-Kontur,
// flache Cel-Farben mit einer harten Schattenkante, Lauf-Zyklus mit 4 Bildern und eine Wirk-Pose.
// Keine fremden Grafiken, keine KI-Figuren. Aussehen nur aus den Quellen (character-select.json, Shivas Specs);
// wo die Quellen nichts sagen, sind es neutrale Platzhalter (siehe LOOKS._quelle).
export const INK = '#1b1410';
const HAUT = '#f1c69c', HAUT_S = '#d9a57a'; // neutraler Standard für alle Figuren (Aussehen offen)

/** Aussehen je Figur. _quelle sagt, was belegt ist und was Platzhalter ist. */
export const LOOKS = {
  doris: { _quelle: 'Rolle Späherin (Specs). Aussehen offen: Platzhalter in Element-Farben Erde/Wasser, Zopf und Schal nur zur Unterscheidung.',
    haar: '#a8502a', haarStil: 'zopf', oberteil: '#2f8fa8', unten: 'hose', unterFarbe: '#7a5230', schuhe: '#4a2e1a', schal: '#e0b070', stirnband: '#2f6f88' },
  robinhood: { _quelle: 'Kapuze und Bogen, Jäger (character-select.json, Specs). Farben Platzhalter.',
    haar: '#6b4a2a', haarStil: 'kurz', kapuze: '#3f7a3a', oberteil: '#4f8f45', unten: 'hose', unterFarbe: '#5a4630', schuhe: '#3a2a1a', bogen: true, koecher: true },
  simon: { _quelle: 'Aussehen offen: Platzhalter in Element-Farben Luft/Feuer, Stachelhaar und Schal nur zur Unterscheidung.',
    haar: '#2a2230', haarStil: 'stachel', oberteil: '#e0562a', unten: 'hose', unterFarbe: '#3a3a4a', schuhe: '#22222a', schal: '#bfeaea' },
  christine: { _quelle: 'Langes Haar, Flügel, Lichtstab, helle Fee (character-select.json), Heilerin (Specs). Farben Platzhalter.',
    haar: '#f2d27a', haarStil: 'lang', oberteil: '#f4ecff', unten: 'kleid', unterFarbe: '#e6d6ff', schuhe: '#b9a2e6', fluegel: true, stab: { farbe: '#c9a75a', spitze: 'stern', glanz: '#fff3a0' } },
  magiceric: { _quelle: 'Dunkle Kapuzen-Kutte und Eisstab, ruhig (character-select.json).',
    haar: '#3a3030', haarStil: 'kurz', kapuze: '#2a2438', oberteil: '#2a2438', unten: 'robe', unterFarbe: '#2a2438', schuhe: '#15121c', stab: { farbe: '#7a6a5a', spitze: 'kristall', glanz: '#bfeaff' }, gross: 1.06 },
  maya: { _quelle: 'Mädchen im Kleid mit Katze (Specs 2.1, character-select.json). Farben und Frisur Platzhalter; Gürtel mit den vier Element-Farben.',
    haar: '#5a3420', haarStil: 'dutt', oberteil: '#ffb84a', unten: 'kleid', unterFarbe: '#ff8a4a', schuhe: '#7a3a2a', guertel4: true, gross: 0.86 },
  siva: { _quelle: 'Schwarzes Business-Hemd, schwarze Hose (character-select.json). Frisur Platzhalter.',
    haar: '#1a1414', haarStil: 'kurz', oberteil: '#1e1e24', unten: 'hose', unterFarbe: '#141418', schuhe: '#0c0c0e', kragen: '#3a3a44' },
  // Nebenfiguren aus den Dialogen (nur Rolle bekannt; Aussehen Platzhalter)
  kapitaen: { haar: '#4a3a2a', haarStil: 'kurz', muetze: '#1f2f5a', oberteil: '#24386a', unten: 'hose', unterFarbe: '#1a2440', schuhe: '#111' },
  sokrates: { haar: '#e8e4dc', haarStil: 'glatze', bart: '#e8e4dc', oberteil: '#f4f1e8', unten: 'robe', unterFarbe: '#ece6d6', schuhe: '#8a6a4a' },
  haendler: { haar: '#3a2a1a', haarStil: 'kurz', oberteil: '#b0603a', unten: 'hose', unterFarbe: '#6a4a2a', schuhe: '#3a2a1a', schuerze: '#e8d8b0' },
  waechter: { haar: '#3a2a1a', haarStil: 'kurz', helm: '#c9a24a', oberteil: '#a0322a', unten: 'hose', unterFarbe: '#6a4a2a', schuhe: '#3a2a1a', speer: true },
  gelehrte: { haar: '#6a6a72', haarStil: 'lang', oberteil: '#5a7ab0', unten: 'robe', unterFarbe: '#4a6aa0', schuhe: '#3a3040', rolle: true },
  geist: { haar: '#cfefff', haarStil: 'glatze', oberteil: '#cfefff', unten: 'robe', unterFarbe: '#bfe4ff', schuhe: '#bfe4ff', geist: true },
};

function pfad(ctx, fill, bauen, lw = 2.2) {
  ctx.beginPath(); bauen(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
}
/** Fläche mit harter Cel-Schattenkante rechts (Licht von links oben). */
function cel(ctx, fill, schatten, bauen, kante, lw = 2.2) {
  ctx.beginPath(); bauen(ctx); ctx.fillStyle = fill; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = schatten; ctx.fillRect(kante, -80, 60, 120); ctx.restore();
  ctx.beginPath(); bauen(ctx); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
}
const dunkler = (hex, f = 0.72) => {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
};
const rrect = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

/**
 * Zeichnet eine Figur mit Fußpunkt (0,0), Blick nach rechts (für links spiegeln).
 * pose: { bild: 0..3 (Lauf), laeuft: bool, wirkt: bool, hinten: bool }
 */
export function zeichneFigur(ctx, L, pose = {}) {
  const b = pose.bild || 0, laeuft = !!pose.laeuft, wirkt = !!pose.wirkt, hinten = !!pose.hinten;
  const g = L.gross || 1;
  ctx.save(); ctx.scale(g, g);
  if (L.geist) ctx.globalAlpha = 0.82;
  // Lauf-Zyklus: 0 = linkes Bein vor, 1 = Mitte (hoch), 2 = rechtes Bein vor, 3 = Mitte (hoch)
  // Weicher Lauf (V7-Ausbau): Phase über n Bilder (Standard 4, im Spiel 8); Bild 0 = linkes Bein vor
  const ph = (b / (pose.n || 4)) * Math.PI * 2;
  const hub = laeuft ? -1.8 * Math.abs(Math.sin(ph)) : 0;
  const schritt = laeuft ? Math.cos(ph) : 0;
  const armL = wirkt ? 'hoch' : laeuft ? -schritt : 0, armR = wirkt ? 'hoch' : laeuft ? schritt : 0;
  const unterFarbe = L.unterFarbe, oben = L.oberteil;
  ctx.translate(0, hub);

  // 1) hinten liegende Teile
  if (L.fluegel && !hinten) fluegel(ctx);
  if (L.haarStil === 'lang' && !hinten) pfad(ctx, L.haar, (c) => { c.moveTo(-10, -40); c.quadraticCurveTo(-14, -22, -9, -16); c.lineTo(9, -16); c.quadraticCurveTo(14, -22, 10, -40); c.closePath(); });
  if (L.haarStil === 'zopf' && !hinten) pfad(ctx, L.haar, (c) => { c.moveTo(-8, -40); c.quadraticCurveTo(-18, -34, -15 - schritt, -22); c.quadraticCurveTo(-11, -30, -6, -34); c.closePath(); });
  if (L.bogen && !hinten && !wirkt) pfad(ctx, null, (c) => { c.moveTo(-9, -36); c.quadraticCurveTo(-19, -24, -9, -10); }, 2.6);
  if (L.koecher && !hinten) { pfad(ctx, '#7a4a2a', (c) => rrect(c, 4, -34, 6, 14, 2)); }

  // 2) Beine / Füße
  if (L.unten === 'hose') {
    const bein = (x, vor) => pfad(ctx, unterFarbe, (c) => rrect(c, x - 3.2, -12 - (vor > 0 ? 2.5 : 0), 6.4, 11 + (vor > 0 ? 0 : 0), 2.5));
    const fuss = (x, vor) => pfad(ctx, L.schuhe, (c) => c.ellipse(x + 1, -1.6 - (vor > 0 ? 2.5 : 0), 4.4, 2.6, 0, 0, Math.PI * 2));
    bein(-4, schritt); bein(4, -schritt); fuss(-4, schritt); fuss(4, -schritt);
  } else {
    pfad(ctx, L.schuhe, (c) => c.ellipse(-4 + schritt, -1.6, 4, 2.4, 0, 0, Math.PI * 2));
    pfad(ctx, L.schuhe, (c) => c.ellipse(4 - schritt, -1.6, 4, 2.4, 0, 0, Math.PI * 2));
  }

  // 3) Körper
  if (L.unten === 'robe') {
    cel(ctx, unterFarbe, dunkler(unterFarbe), (c) => { c.moveTo(-8, -28); c.lineTo(8, -28); c.lineTo(12, -3); c.quadraticCurveTo(0, 0, -12, -3); c.closePath(); }, 3);
  } else if (L.unten === 'kleid') {
    cel(ctx, unterFarbe, dunkler(unterFarbe), (c) => { c.moveTo(-7, -20); c.lineTo(7, -20); c.quadraticCurveTo(14, -10, 13 + schritt, -5); c.quadraticCurveTo(0, -2, -13 + schritt, -5); c.quadraticCurveTo(-14, -10, -7, -20); c.closePath(); }, 3);
  }
  cel(ctx, oben, dunkler(oben), (c) => rrect(c, -8, -29, 16, L.unten === 'kleid' ? 11 : 17, 5), 3);
  if (L.schuerze) pfad(ctx, L.schuerze, (c) => rrect(c, -5.5, -22, 11, 12, 2));
  if (L.kragen && !hinten) pfad(ctx, L.kragen, (c) => { c.moveTo(-5, -29); c.lineTo(0, -24); c.lineTo(5, -29); c.closePath(); }, 1.6);
  if (L.guertel4) { const fs = ['#b0793a', '#2f8fd8', '#f0602a', '#7fc8c8']; pfad(ctx, '#4a2a1a', (c) => rrect(c, -8, -21.5, 16, 3.2, 1.2), 1.6); fs.forEach((f, i) => pfad(ctx, f, (c) => c.arc(-5.4 + i * 3.6, -19.9, 1.4, 0, Math.PI * 2), 1)); }
  if (L.fluegel && hinten) fluegel(ctx);

  // 4) Arme (Wirk-Pose: beide Hände nach vorn oben)
  const arm = (seite, a) => {
    const x0 = seite * 8.5;
    if (a === 'hoch') { pfad(ctx, oben, (c) => { c.moveTo(x0, -27); c.lineTo(x0 + 9, -31); c.lineTo(x0 + 9.5, -27); c.lineTo(x0 + 1, -23); c.closePath(); }); pfad(ctx, HAUT, (c) => c.arc(x0 + 10.5, -29.5, 2.8, 0, Math.PI * 2)); return; }
    const sw = a * 2.4;
    pfad(ctx, oben, (c) => rrect(c, x0 - 2.6 + sw * 0.4, -28, 5.2, 13, 2.6));
    pfad(ctx, HAUT, (c) => c.arc(x0 + sw * 0.6, -14, 2.8, 0, Math.PI * 2));
  };
  arm(-1, armL); arm(1, armR);

  // 5) Kopf
  if (L.schal) pfad(ctx, L.schal, (c) => { c.moveTo(-8, -30); c.quadraticCurveTo(0, -26, 8, -30); c.lineTo(8, -27); c.quadraticCurveTo(0, -23, -8, -27); c.closePath(); c.moveTo(-6, -28); c.lineTo(-13 - schritt * 2, -22); c.lineTo(-9, -21); c.closePath(); }, 1.8);
  cel(ctx, HAUT, HAUT_S, (c) => c.arc(0, -38, 9.5, 0, Math.PI * 2), 4.5);
  if (L.bart && !hinten) pfad(ctx, L.bart, (c) => { c.moveTo(-6, -36); c.quadraticCurveTo(0, -24, 6, -36); c.quadraticCurveTo(0, -32, -6, -36); c.closePath(); }, 1.6);
  // Haare / Kopfbedeckung
  const H = L.haar;
  if (hinten && !L.kapuze && L.haarStil !== 'glatze') pfad(ctx, H, (c) => c.arc(0, -38.5, 9.8, 0, Math.PI * 2));
  else if (L.haarStil === 'stachel') pfad(ctx, H, (c) => { c.moveTo(-10, -37); c.lineTo(-12, -46); c.lineTo(-6, -44); c.lineTo(-4, -51); c.lineTo(1, -46); c.lineTo(5, -51); c.lineTo(7, -45); c.lineTo(12, -47); c.lineTo(10, -38); c.quadraticCurveTo(0, -43, -10, -37); c.closePath(); });
  else if (L.haarStil === 'dutt') { pfad(ctx, H, (c) => c.arc(-8.5, -46, 4, 0, Math.PI * 2)); pfad(ctx, H, (c) => c.arc(8.5, -46, 4, 0, Math.PI * 2)); pfad(ctx, H, (c) => { c.arc(0, -38, 9.8, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(2, -41, -9.5, -39); c.closePath(); }); }
  else if (L.haarStil === 'lang' || L.haarStil === 'zopf' || L.haarStil === 'kurz') pfad(ctx, H, (c) => { c.arc(0, -38, 9.9, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(4, -42, -2, -41); c.quadraticCurveTo(-6, -40, -9.8, -37); c.closePath(); });
  if (L.stirnband && !hinten) pfad(ctx, L.stirnband, (c) => rrect(c, -9.6, -43, 19.2, 3, 1.2), 1.6);
  if (L.kapuze) pfad(ctx, L.kapuze, (c) => { c.moveTo(-11, -34); c.quadraticCurveTo(-12, -50, -2, -52); c.quadraticCurveTo(L.bogen ? -14 : 4, -56, L.bogen ? -16 : 6, -54); c.quadraticCurveTo(12, -50, 11, -34); if (!hinten) { c.lineTo(7, -35); c.quadraticCurveTo(7, -45, 0, -45); c.quadraticCurveTo(-7, -45, -7, -35); } c.closePath(); });
  if (L.muetze) { pfad(ctx, L.muetze, (c) => { c.moveTo(-10, -42); c.quadraticCurveTo(0, -52, 10, -42); c.closePath(); }); pfad(ctx, INK, (c) => rrect(c, -2, -42.5, 15, 2.6, 1.2), 0); }
  if (L.helm) pfad(ctx, L.helm, (c) => { c.moveTo(-10.5, -37); c.quadraticCurveTo(-11, -50, 0, -50); c.quadraticCurveTo(11, -50, 10.5, -37); c.lineTo(6, -38); c.quadraticCurveTo(0, -42, -6, -38); c.closePath(); c.moveTo(-2, -50); c.lineTo(0, -57); c.lineTo(2, -50); });
  // Gesicht (Blick nach rechts)
  if (!hinten) {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(1.8, -37.5, 1.3, 2.1, 0, 0, Math.PI * 2); ctx.ellipse(6.4, -37.5, 1.3, 2.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(4.4, -33.6, 2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (!L.geist) { ctx.fillStyle = 'rgba(240,110,110,.35)'; ctx.beginPath(); ctx.arc(8.6, -34.4, 1.6, 0, Math.PI * 2); ctx.fill(); }
  }

  // 6) Dinge in der Hand
  const handX = wirkt ? 19 : 8.5 + (laeuft ? schritt * 1.4 : 0), handY = wirkt ? -29.5 : -14;
  if (L.stab) {
    const top = wirkt ? -52 : -46;
    pfad(ctx, L.stab.farbe, (c) => { c.moveTo(handX - 1.2, handY + 10); c.lineTo(handX - 1.2, top); c.lineTo(handX + 1.2, top); c.lineTo(handX + 1.2, handY + 10); c.closePath(); }, 1.6);
    if (L.stab.spitze === 'stern') pfad(ctx, L.stab.glanz, (c) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.4 : 5.4; const a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(handX + Math.cos(a) * r, top - 3 + Math.sin(a) * r); } c.closePath(); }, 1.6);
    else pfad(ctx, L.stab.glanz, (c) => { c.moveTo(handX, top - 9); c.lineTo(handX + 3.6, top - 2); c.lineTo(handX, top + 2); c.lineTo(handX - 3.6, top - 2); c.closePath(); }, 1.6);
  }
  if (L.bogen && wirkt) pfad(ctx, null, (c) => { c.moveTo(handX - 3, handY - 12); c.quadraticCurveTo(handX + 7, handY, handX - 3, handY + 12); }, 2.6);
  if (L.speer) pfad(ctx, '#7a5a3a', (c) => { c.moveTo(handX - 1, handY + 12); c.lineTo(handX - 1, -58); c.lineTo(handX - 3.5, -58); c.lineTo(handX, -65); c.lineTo(handX + 3.5, -58); c.lineTo(handX + 1, -58); c.lineTo(handX + 1, handY + 12); c.closePath(); }, 1.6);
  if (L.rolle) pfad(ctx, '#f4ead0', (c) => rrect(c, handX - 2, handY - 6, 5, 10, 1.6), 1.6);
  ctx.restore();
}
function fluegel(ctx) {
  ctx.save(); ctx.globalAlpha *= 0.85;
  pfad(ctx, '#dff4ff', (c) => { c.moveTo(-3, -28); c.quadraticCurveTo(-22, -46, -21, -26); c.quadraticCurveTo(-18, -16, -3, -22); c.closePath(); c.moveTo(3, -28); c.quadraticCurveTo(22, -46, 21, -26); c.quadraticCurveTo(18, -16, 3, -22); c.closePath(); }, 1.8);
  ctx.restore();
}

/** Mayas Katze (ohne Namen, bändigt nicht). Fußpunkt (0,0), Blick nach rechts. */
export function zeichneKatze(ctx, bild = 0, laeuft = false) {
  const s = laeuft ? (bild % 2 ? 1.5 : -1.5) : 0; const F = '#8a7a6a';
  pfad(ctx, null, (c) => { c.moveTo(-8, -7); c.quadraticCurveTo(-15, -12, -13, -19 + s); }, 2.6);
  pfad(ctx, F, (c) => { c.moveTo(-8, -7); c.quadraticCurveTo(-15, -12, -13, -19 + s); }, 0);
  for (const [x, o] of [[-6, s], [-2, -s], [3, s], [6, -s]]) pfad(ctx, F, (c) => rrect(c, x - 1.4 + o * 0.4, -6, 2.8, 6, 1.2), 1.4);
  cel(ctx, F, dunkler(F), (c) => c.ellipse(0, -7.5, 9, 4.6, 0, 0, Math.PI * 2), 2, 1.8);
  pfad(ctx, F, (c) => { c.arc(8, -12, 4.6, 0, Math.PI * 2); }, 1.8);
  pfad(ctx, F, (c) => { c.moveTo(5, -15); c.lineTo(5.6, -20); c.lineTo(8, -16.4); c.closePath(); c.moveTo(9, -16.4); c.lineTo(11.4, -20); c.lineTo(12, -14.6); c.closePath(); }, 1.4);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(9.6, -12.4, 0.9, 0, Math.PI * 2); ctx.arc(11.6, -12.4, 0.9, 0, Math.PI * 2); ctx.fill();
}

/** Weißer Wolf (aus dem Wald-Dialog). */
export function zeichneWolf(ctx, bild = 0, laeuft = false) {
  const s = laeuft ? (bild % 2 ? 2 : -2) : 0; const F = '#f2f4f6', S = '#c8d0d8';
  pfad(ctx, F, (c) => { c.moveTo(-14, -14); c.quadraticCurveTo(-24, -16, -24, -8 + s * 0.5); c.quadraticCurveTo(-18, -12, -13, -10); c.closePath(); }, 2);
  for (const [x, o] of [[-10, s], [-5, -s], [6, s], [11, -s]]) pfad(ctx, S, (c) => rrect(c, x - 1.8 + o * 0.5, -10, 3.6, 10, 1.6), 1.6);
  cel(ctx, F, S, (c) => c.ellipse(0, -14, 15, 7, 0, 0, Math.PI * 2), 5);
  pfad(ctx, F, (c) => { c.moveTo(10, -18); c.lineTo(14, -28); c.lineTo(17, -21); c.lineTo(21, -27); c.lineTo(22, -18); c.lineTo(28, -15); c.lineTo(22, -11); c.lineTo(12, -12); c.closePath(); });
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(20, -17.5, 1.2, 0, Math.PI * 2); ctx.arc(28, -15, 1.3, 0, Math.PI * 2); ctx.fill();
}

/** Monster (Platzhalter aus Grundformen, kein Blut): dunkler Klecks mit gelben Augen. */
export function zeichneMonster(ctx, t = 0, treffer = 0) {
  const w = 1 + Math.sin(t * 5) * 0.05, h = 1 - Math.sin(t * 5) * 0.05;
  ctx.save(); ctx.scale(w, h);
  cel(ctx, treffer > 0 ? '#ffffff' : '#4a3266', treffer > 0 ? '#e8e0f0' : '#33224a', (c) => {
    c.moveTo(-15, 0); for (let i = 0; i <= 8; i++) { const a = Math.PI + (i * Math.PI) / 8; const r = i % 2 ? 15 : 17; c.lineTo(Math.cos(a) * r, -10 + Math.sin(a) * r * 1.1); }
    c.lineTo(15, 0); c.quadraticCurveTo(0, 4, -15, 0); c.closePath(); }, 5, 2.4);
  ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  for (const x of [-5, 5]) { ctx.beginPath(); ctx.ellipse(x, -14, 3.2, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-4, -13.5, 1.4, 0, Math.PI * 2); ctx.arc(6, -13.5, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/**
 * Vorgerenderte Bilder einer Figur für eine Pixel-Skala: { vorn:[stehen,lauf0..3,wirken], hinten:[…] }.
 * Jedes Bild: { c: Canvas, ox, oy } (Fußpunkt-Versatz in Pixeln).
 */
export function bilderFuer(art, skala) {
  const W = 72, H = 84, OX = 36, OY = 74; // Rahmen in Figur-Einheiten
  const mk = (zeich) => {
    const c = document.createElement('canvas'); c.width = Math.ceil(W * skala); c.height = Math.ceil(H * skala);
    const x = c.getContext('2d'); x.scale(skala, skala); x.translate(OX, OY); x.lineJoin = 'round'; x.lineCap = 'round'; zeich(x);
    return { c, ox: OX * skala, oy: OY * skala };
  };
  if (art === 'katze' || art === 'wolf') {
    const f = art === 'katze' ? zeichneKatze : zeichneWolf;
    const w4 = [0, 1, 2, 3].map((i) => mk((x) => f(x, i, true))); const l = [mk((x) => f(x, 0, false)), ...w4, ...w4]; l.push(l[0]);
    return { vorn: l, hinten: l };
  }
  const L = LOOKS[art];
  const satz = (hinten) => [mk((x) => zeichneFigur(x, L, { hinten })), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => mk((x) => zeichneFigur(x, L, { bild: i, n: 8, laeuft: true, hinten }))), mk((x) => zeichneFigur(x, L, { wirkt: true, hinten }))];
  return { vorn: satz(false), hinten: satz(true) };
}
