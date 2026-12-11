// Universal V11 · Regeln ohne DOM: Editionen, Planeten, Aufträge, Spielwährung (Gehaltskonto + Coins), Laden, Spielstand.
// Reine Spielwährung: kein echtes Geld, kein Währungszeichen.
export const SPEICHER_SCHLUESSEL = 'univ-v11-spielstand';
export const VERSION = 1;
export const START_GEHALT = 100000;

export const EDITIONEN = {
  standard: { id: 'standard', name: 'Standard', freierChat: false, kaeufe: true, waffenKaeufe: true, schaden: true, pauseMinuten: 0, uiFaktor: 1 },
  kids: { id: 'kids', name: 'Kids', freierChat: false, kaeufe: false, waffenKaeufe: false, schaden: false, pauseMinuten: 45, uiFaktor: 1.2 },
};
export const edition = (id) => EDITIONEN[id] || EDITIONEN.standard;

export const OUTFITS = {
  anzug: { id: 'anzug', name: 'Anzug', text: 'Hellbraune Haare zum Zopf, blaue Augen, Navy-Anzug, weißes Hemd, Bordeaux-Krawatte' },
  kleid: { id: 'kleid', name: 'Kleid', text: 'Blonde Locken, blaue Augen, weißes Kleid mit V-Ausschnitt und langen, durchscheinenden Ärmeln' },
};

// Figur als Parameter-Objekt (für einen späteren Figuren-Editor). Zwei Vorlagen, beide im Code gezeichnet.
// Figur-Datenformat wie im Figuren-Editor (window.UniCharakter): { id, name, koerper, haut, haare:{stil,farbe}, augen:{stil,farbe},
// outfit:{oben,unten,schuhe,accessoire}, farben:{oben,unten,schuhe,akzent}, version:1 }. Farben als Hex. Zwei Vorlagen, im Code gezeichnet.
export const FIGUR_VORLAGEN = {
  user_male: { id: 'user_male', name: '', koerper: 'maennlich', haut: '#f1c7a5', haare: { stil: 'zopf', farbe: '#a87a4f' }, augen: { stil: 'rund', farbe: '#2f7fd6' },
    outfit: { oben: 'sakko-hemd', unten: 'anzughose', schuhe: 'schnuerschuhe', accessoire: 'krawatte' },
    farben: { oben: '#1c2541', unten: '#1c2541', schuhe: '#111111', akzent: '#7a1f2b' }, version: 1 },
  girlfriend_female: { id: 'girlfriend_female', name: '', koerper: 'weiblich', haut: '#f3cfb3', haare: { stil: 'locken', farbe: '#f2d16b' }, augen: { stil: 'rund', farbe: '#2f7fd6' },
    outfit: { oben: 'kleid-v-ausschnitt', unten: 'kleid', schuhe: 'ballerinas', accessoire: 'transparente-aermel' },
    farben: { oben: '#f7f6f1', unten: '#f7f6f1', schuhe: '#e8e2d6', akzent: '#ffffff' }, version: 1 },
};
export const OUTFIT_VORLAGE = { anzug: 'user_male', kleid: 'girlfriend_female' };
const istFarbe = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const istText = (t) => typeof t === 'string' && t.length > 0 && t.length < 32;
/** Prüft ein Figur-Objekt (Editor-Format) und füllt Lücken aus der Vorlage. */
export function pruefeFigur(f, outfit = 'anzug') {
  const id = f && FIGUR_VORLAGEN[f.id] ? f.id : (f && f.koerper === 'weiblich' ? 'girlfriend_female' : f && f.koerper === 'maennlich' ? 'user_male' : OUTFIT_VORLAGE[outfit] || 'user_male');
  const n = JSON.parse(JSON.stringify(FIGUR_VORLAGEN[id])); if (!f || typeof f !== 'object') return n;
  if (istText(f.id)) n.id = f.id; if (typeof f.name === 'string') n.name = f.name.slice(0, 24);
  if (istText(f.koerper)) n.koerper = f.koerper; if (istFarbe(f.haut)) n.haut = f.haut;
  for (const g of ['haare', 'augen']) if (f[g]) { if (istText(f[g].stil)) n[g].stil = f[g].stil; if (istFarbe(f[g].farbe)) n[g].farbe = f[g].farbe; }
  if (f.outfit) for (const k of Object.keys(n.outfit)) if (istText(f.outfit[k])) n.outfit[k] = f.outfit[k];
  if (f.farben) for (const k of Object.keys(n.farben)) if (istFarbe(f.farben[k])) n.farben[k] = f.farben[k];
  return n;
}
export const istKleid = (f) => /kleid/.test(f.outfit.oben) || f.outfit.unten === 'kleid';

export const WELT = { b: 6000, h: 4000 };
export const PLANETEN = [
  { id: 'sonnenfels', name: 'Sonnenfels', x: 1100, y: 900, r: 150, farbe: '#f2a33a', farbe2: '#c4622d', text: 'Warmer Felsplanet mit Werkstätten.' },
  { id: 'smaragda', name: 'Smaragda', x: 3100, y: 700, r: 180, farbe: '#3fbf7f', farbe2: '#1d7a52', text: 'Grüne Gärten und ruhige Seen.' },
  { id: 'eisperle', name: 'Eisperle', x: 4900, y: 1400, r: 130, farbe: '#9fe3f5', farbe2: '#4aa3c9', text: 'Glitzernde Eisfelder, kalte Nächte.' },
  { id: 'wolkenhain', name: 'Wolkenhain', x: 4200, y: 3200, r: 200, farbe: '#c9b6f2', farbe2: '#7d62c4', ring: true, text: 'Schwebende Wälder in den Wolken.' },
  { id: 'glutkern', name: 'Glutkern', x: 1500, y: 3000, r: 160, farbe: '#ef6a5a', farbe2: '#8f2a2a', text: 'Heißer Kern, leuchtende Lavaflüsse.' },
];
export const planet = (id) => PLANETEN.find((p) => p.id === id);
export const SCHIFF_START = { x: 2600, y: 2000 };

// Aufträge je Planet, der Reihe nach. Typen: liefern (zu Ziel landen), sammeln (Kristalle im Orbit, dann beim Auftraggeber landen),
// ringe (Ringe in Reihenfolge durchfliegen), scannen (im Orbit des Ziels bleiben)
export const AUFTRAEGE = [
  { id: 'sf1', geber: 'sonnenfels', typ: 'liefern', ziel: 'smaragda', titel: 'Ersatzteile', text: 'Bring Ersatzteile nach Smaragda.', coins: 25, gehalt: 500 },
  { id: 'sf2', geber: 'sonnenfels', typ: 'ringe', ziel: 'sonnenfels', anzahl: 4, titel: 'Testflug', text: 'Fliege durch die 4 Leuchtringe bei Sonnenfels.', coins: 30, gehalt: 500 },
  { id: 'sm1', geber: 'smaragda', typ: 'sammeln', ziel: 'smaragda', anzahl: 5, titel: 'Tau-Kristalle', text: 'Sammle 5 Kristalle im Orbit und lande wieder hier.', coins: 35, gehalt: 800 },
  { id: 'sm2', geber: 'smaragda', typ: 'liefern', ziel: 'eisperle', titel: 'Samenkiste', text: 'Bring eine Samenkiste nach Eisperle.', coins: 30, gehalt: 600 },
  { id: 'ep1', geber: 'eisperle', typ: 'scannen', ziel: 'wolkenhain', sekunden: 4, titel: 'Wolkenkarte', text: 'Scanne Wolkenhain: bleib 4 Sekunden in seinem Orbit.', coins: 35, gehalt: 700 },
  { id: 'ep2', geber: 'eisperle', typ: 'sammeln', ziel: 'eisperle', anzahl: 6, titel: 'Eissplitter', text: 'Sammle 6 Eissplitter im Orbit und lande wieder hier.', coins: 40, gehalt: 800 },
  { id: 'wh1', geber: 'wolkenhain', typ: 'liefern', ziel: 'glutkern', titel: 'Wolkenwasser', text: 'Bring Wolkenwasser nach Glutkern.', coins: 40, gehalt: 900 },
  { id: 'wh2', geber: 'wolkenhain', typ: 'ringe', ziel: 'wolkenhain', anzahl: 5, titel: 'Wolkenparcours', text: 'Fliege durch die 5 Ringe bei Wolkenhain.', coins: 45, gehalt: 900 },
  { id: 'gk1', geber: 'glutkern', typ: 'scannen', ziel: 'glutkern', sekunden: 5, titel: 'Lavamessung', text: 'Bleib 5 Sekunden im Orbit von Glutkern.', coins: 40, gehalt: 800 },
  { id: 'gk2', geber: 'glutkern', typ: 'liefern', ziel: 'sonnenfels', titel: 'Glutsteine', text: 'Bring Glutsteine nach Sonnenfels.', coins: 45, gehalt: 1000 },
];
export const auftrag = (id) => AUFTRAEGE.find((a) => a.id === id);
/** Nächster Auftrag eines Planeten; sind alle erledigt, wiederholt sich der letzte mit halber Belohnung. */
export function auftragFuer(stand, planetId) {
  const liste = AUFTRAEGE.filter((a) => a.geber === planetId);
  const offen = liste.find((a) => !stand.erledigt.includes(a.id));
  if (offen) return { ...offen, wiederholung: false };
  const a = liste[liste.length - 1];
  return a ? { ...a, wiederholung: true, coins: Math.round(a.coins / 2), gehalt: Math.round(a.gehalt / 2) } : null;
}
export function belohne(stand, a) {
  stand.coins += a.coins; stand.gehalt += a.gehalt;
  if (!stand.erledigt.includes(a.id)) stand.erledigt.push(a.id);
  stand.aktiv = null; return stand;
}

export const LADEN = [
  { id: 'schild', name: 'Schildverstärker', text: 'Halbiert Schaden durch Asteroiden.', coins: 30, waffe: false },
  { id: 'turbo', name: 'Turbo-Triebwerk', text: 'Höhere Höchstgeschwindigkeit.', coins: 40, waffe: false },
  { id: 'laser', name: 'Bordlaser (Schiff)', text: 'Zerlegt Asteroiden, je 2 Coins.', coins: 60, waffe: true },
  { id: 'blaster', name: 'Handblaster (Figur)', text: 'Holster am Outfit. Nur Ausrüstung, kein Kampf an Bord.', coins: 50, waffe: true },
];
export const TAUSCH = { gehalt: 1000, coins: 10 }; // 1.000 vom Gehaltskonto → 10 Coins (reine Spielwährung)
export function ladenSichtbar(ed) { return edition(ed).kaeufe; }
export function kaufErlaubt(ed, item) { const e = edition(ed); if (!e.kaeufe) return false; if (item.waffe && !e.waffenKaeufe) return false; return true; }
export function kaufe(stand, itemId) {
  const item = LADEN.find((i) => i.id === itemId);
  if (!item) return { ok: false, grund: 'Unbekannt' };
  if (!kaufErlaubt(stand.edition, item)) return { ok: false, grund: 'In dieser Edition nicht verfügbar' };
  if (stand.besitz.includes(itemId)) return { ok: false, grund: 'Schon an Bord' };
  if (stand.coins < item.coins) return { ok: false, grund: 'Zu wenig Coins' };
  stand.coins -= item.coins; stand.besitz.push(itemId); return { ok: true };
}
export function tausche(stand) {
  if (!edition(stand.edition).kaeufe) return { ok: false, grund: 'In dieser Edition nicht verfügbar' };
  if (stand.gehalt < TAUSCH.gehalt) return { ok: false, grund: 'Gehaltskonto zu niedrig' };
  stand.gehalt -= TAUSCH.gehalt; stand.coins += TAUSCH.coins; return { ok: true };
}

export function zahl(n) { const s = String(Math.round(Math.abs(n))); return (n < 0 ? '-' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

export function neuerStand(ed = 'standard', outfit = 'anzug') {
  return { v: VERSION, edition: EDITIONEN[ed] ? ed : 'standard', outfit: OUTFITS[outfit] ? outfit : 'anzug', gehalt: START_GEHALT, coins: 0,
    figur: pruefeFigur(null, OUTFITS[outfit] ? outfit : 'anzug'), erledigt: [], aktiv: null, besitz: [], tag: true, huelle: 100, schiff: { ...SCHIFF_START, w: -Math.PI / 2 }, ort: 'deck', tutorial: false, spielzeit: 0 };
}
export function pruefeStand(s) {
  if (!s || typeof s !== 'object' || s.v !== VERSION) return null;
  const n = neuerStand(s.edition, s.outfit);
  for (const k of ['gehalt', 'coins', 'huelle', 'spielzeit']) if (Number.isFinite(s[k])) n[k] = s[k];
  n.figur = pruefeFigur(s.figur, n.outfit);
  if (Array.isArray(s.erledigt)) n.erledigt = s.erledigt.filter((id) => auftrag(id));
  if (Array.isArray(s.besitz)) n.besitz = s.besitz.filter((id) => LADEN.some((i) => i.id === id) && kaufErlaubt(n.edition, LADEN.find((i) => i.id === id)));
  if (s.aktiv && auftrag(s.aktiv.id)) n.aktiv = { id: s.aktiv.id, wiederholung: !!s.aktiv.wiederholung, fortschritt: 0 };
  n.tag = s.tag !== false; n.tutorial = !!s.tutorial; n.ort = s.ort === 'raum' ? 'raum' : 'deck';
  if (s.schiff && Number.isFinite(s.schiff.x) && Number.isFinite(s.schiff.y)) n.schiff = { x: s.schiff.x, y: s.schiff.y, w: Number(s.schiff.w) || 0 };
  return n;
}
export function ladeStand(sp) { try { return pruefeStand(JSON.parse(sp.getItem(SPEICHER_SCHLUESSEL))); } catch { return null; } }
export function speichereStand(sp, s) { try { sp.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(s)); return true; } catch { return false; } }

export function schlafen(stand) { stand.tag = !stand.tag; stand.huelle = 100; return stand.tag; }
/** Kids: alle pauseMinuten Spielzeit eine Erinnerung. */
export function pauseFaellig(ed, sekunden, letzte) { const m = edition(ed).pauseMinuten; return m > 0 && sekunden - letzte >= m * 60; }

// Bar: nur vorgegebene Sätze (kein freier Textchat, in keiner Edition)
export const BAR = {
  start: { wer: 'Barroboter', text: (t) => t ? 'Willkommen an der Bar! Was darf es sein?' : 'Spätschicht an der Bar. Leise bitte, die Crew schläft.',
    wahl: [['Einen Sternentee, bitte.', 'tee'], ['Gibt es Neuigkeiten?', 'neu'], ['Siva, wie geht es dir?', 'siva'], ['Tschüss!', null]] },
  tee: { wer: 'Barroboter', text: (t) => t ? 'Kommt sofort: heiß, mit einem Hauch Zimt.' : 'Ein Nachttee mit Honig. Gute Träume!', wahl: [['Danke!', 'start']] },
  neu: { wer: 'Barroboter', text: () => 'Auf jedem Planeten wartet ein Auftrag. Lande und frag nach!', wahl: [['Gut zu wissen.', 'start']] },
  siva: { wer: 'Siva', text: (t) => t ? 'Mir geht es gut! Ich fliege mit dir, wohin du willst. Wollen wir los?' : 'Ich schaue noch ein bisschen in die Sterne. Schlaf gut!',
    wahl: [['Ja, ab zur Brücke!', 'siva2'], ['Später.', 'start']] },
  siva2: { wer: 'Siva', text: () => 'Ich warte an der Brücke. Dort startest du den Flug.', wahl: [['Bis gleich!', null]] },
};
