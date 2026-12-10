// Sperrlisten für das öffentliche Paket. Diese Datei gehört NICHT ins öffentliche Paket.
'use strict';
const j = (...p) => p.join(''); // zusammengesetzt, damit die Listen sich nicht selbst in Kopien melden

// Freigegebene Figurennamen (Robin, Stand 10.12.2026; Siva = Robins echter Partner, freigegeben 10.12.2026). Nur diese dürfen als Figurenname erscheinen, sonst keine Personennamen.
// "Magic Eric" wird mit c geschrieben.
const releasedNames = ['Magic Eric', j('Chris', 'tine Fee'), 'Robin Hood', 'Doris', 'Simon', 'Siva', 'Maya']; // V6: Maya final (Robin, 10.12.2026)
// Gesperrte Namen (Wortgrenzen, ohne Groß-/Kleinschreibung). Die Krähenhüterin darf nur unter dieser Rolle vorkommen, nie mit Eigennamen.
// Echte Personen: nur erlaubt, wenn ein Eintrag in ages.json (characters) mit passendem Namen realPersonConsent: true hat.
const blockedRealNames = [j('Kha', 'li'), j('Lev', 'ent'), j('La', 'ra'), j('Ste', 'lla'),
  // V6 (Pitch V6, harte Regeln): frühere Arbeitsnamen bleiben gesperrt
  j('Jo', 'rin'), j('Tes', 'sa'), j('Be', 'ro'), j('Mi', 'rel'), j('Salz', 'lerche'), j('Fa', 'ye'),
  // V7 (Robin, 10.12.2026): weitere gesperrte Namen; der Kapitän bleibt namenlos
  j('Rag', 'nar'), j('Barba', 'rossa'), j('\u00c4g\u00e4is-', 'Kapit\u00e4n')];

// Firmen-/Markennamen, die nicht öffentlich erscheinen sollen
const blockedBrands = [j('Brand ', 'Solutions'), j('R.Brandt ', 'Solutions'), j('Universal ', 'Solutions')];

// Fremde Spiele/Hersteller (keine fremden Namen/Assets)
const blockedGames = [j('Age of ', 'Empires'), j('Empire ', 'Earth'), j('Assas', 'sin'), j('Assas', "sin's ", 'Creed'), j('League ', 'of ', 'Legends'), j('Lo', 'L'), j('Ri', 'ot ', 'Games'), 'Ubisoft', j('Lower ', 'Decks'), j('Star ', 'Trek'), j('Ensemble ', 'Studios'), j('Microsoft ', 'Studios'),
  j('Ava', 'tar'), j('Seven ', 'Havens'), j('Pa', 'vi'), j('Ni', 'sha'), j('Kor', 'ra'),
  j('Air', 'bender'), j('Odys', 'sey'), j('Rick ', 'and ', 'Morty'), j('Rick ', 'und ', 'Morty'), j('Mor', 'ty'), j('Summer ', 'Smith')];

// V7: gesperrte Formulierungen (Beinamen/Titel, die an fremde Werke erinnern oder Robin gestrichen hat). Regex, ohne Groß-/Kleinschreibung.
const blockedPhrases = [
  { name: 'gesperrter Titel', re: new RegExp(j('(^|[^\\p{L}])Ava', 'tarin'), 'iu') },
  { name: 'gesperrter Titel', re: new RegExp(j('Meister', '(in)?\\s+(aller|der)\\s+vier\\s+Elemente'), 'iu') },
  { name: 'gesperrter Beiname', re: new RegExp(j('Freund\\s+des\\s+', 'Wassers'), 'iu') },
  { name: 'gesperrte Formulierung', re: new RegExp(j('(^|[^\\p{L}])den\\s+', 'Dreien(?![\\p{L}])'), 'iu') },
];

// Gestrichene Wendungen (Robin, 10.12.2026): Simons Beiname und die Dreier-Gruppe dürfen nie zurückkommen
const blockedWendungen = [j('Freund des ', 'Wassers'), j('den Dr', 'eien'), j('Wie geht es den Dr', 'eien')]; // V6 (Wortliste); V7-Regex oben in blockedPhrases

// Meeting-Links
const meetingHosts = [j('zoom', '.us'), j('meet.google', '.com'), j('teams.microsoft', '.com')];

// Interne Pfade und private Links
const internalPatterns = [
  { name: 'interner Pfad', re: new RegExp(j('/work', 'space'), 'i') },
  { name: 'interner Pfad', re: new RegExp(j('/home', '/box'), 'i') },
  { name: 'interner Pfad', re: new RegExp(j('/cur', 'sor'), 'i') },
  { name: 'Google-Drive-Link', re: new RegExp(j('drive', '\\.google\\.'), 'i') },
  { name: 'Google-Docs-Link', re: new RegExp(j('docs', '\\.google\\.'), 'i') },
  { name: 'externes Font-CDN', re: new RegExp(j('fonts\\.google', 'apis'), 'i') },
  { name: 'externes Font-CDN', re: new RegExp(j('fonts\\.g', 'static'), 'i') },
];

// Preise und Zahlungsanbieter
const E = '\u20ac';
const pricePatterns = [
  { name: 'Preis (Euro-Betrag)', re: new RegExp(`[0-9]\\s*${E}|${E}\\s*[0-9]`) },
  { name: 'Preis (Währungskürzel)', re: new RegExp(`\\b${j('EU', 'R')}\\b\\s*[0-9]|[0-9]\\s*\\b${j('EU', 'R')}\\b`) },
  // $ zählt nur als Preis, wenn es nicht Teil eines Bezeichners ist (three.js-Bundler erzeugt Namen wie _quaternion$4, _v0$2).
  // $ zählt nur, wenn links kein Bezeichner/Anführungszeichen steht ('$1' = Regex-Rückverweis) und rechts kein '{' (Template ${x}).
  { name: 'Preis ($-Betrag)', re: /(?<![\w$'"\`])\$\s?[0-9]|[0-9]\s?\$(?![\w${])/ },
];
const paymentPatterns = [
  { name: 'Zahlungsanbieter', re: new RegExp(j('\\bstri', 'pe\\b'), 'i') },
  { name: 'Zahlungsanbieter', re: new RegExp(j('\\bpay', 'pal\\b'), 'i') },
  { name: 'Bezahlvorgang', re: new RegExp(j('\\bcheck', 'out\\b'), 'i') },
  { name: 'Zahlungsanbieter', re: new RegExp(j('\\bklar', 'na\\b'), 'i') },
  { name: 'Zahlungsanbieter', re: new RegExp(j('\\bmol', 'lie\\b'), 'i') },
  { name: 'Zahlungsskript', re: new RegExp(j('js\\.stri', 'pe\\.com'), 'i') },
];
// Technischer Begriff, kein Bezahlvorgang: die GitHub-Action "actions/checkout@v4" wird vor der Prüfung ausgeblendet.
const paymentAllow = new RegExp(j('actions/', 'check', 'out@[0-9a-zA-Z./_-]*'), 'g');

// API-Keys und Tokens (typische Präfixe/Zuweisungen)
const secretPatterns = [
  { name: 'API-Key/Token', re: new RegExp(j('\\bsk', '_(live|test)_[0-9a-zA-Z]{8,}')) },
  { name: 'API-Key/Token', re: new RegExp(j('\\bpk', '_(live|test)_[0-9a-zA-Z]{8,}')) },
  { name: 'API-Key/Token', re: /\bAIza[0-9A-Za-z_\-]{20,}/ },
  { name: 'API-Key/Token', re: /\bgh[pousr]_[0-9A-Za-z]{20,}/ },
  { name: 'API-Key/Token', re: /\bxox[abprs]-[0-9A-Za-z-]{10,}/ },
  { name: 'API-Key/Token', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'API-Key/Token', re: /\b(api[_-]?key|secret|access[_-]?token)\b\s*[:=]\s*["'][0-9A-Za-z_\-]{12,}["']/i },
];

module.exports = { releasedNames, blockedRealNames, blockedBrands, blockedGames, blockedPhrases, blockedWendungen, meetingHosts, internalPatterns, pricePatterns, paymentPatterns, paymentAllow, secretPatterns };
