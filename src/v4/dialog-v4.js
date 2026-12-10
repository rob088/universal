// V4 · Händler-Gespräch (feste Auswahlpfade, keine KI). PLATZHALTER-Texte: werden durch die Texte des Dialog-Pakets (Shiva) ersetzt.
// Format wie src/dialog/*.js (Knoten mit text/options/effects). Aktion „trade“ öffnet den Tausch-Bildschirm.
export const haendlerV4 = {
  id: 'haendler-v4',
  speaker: 'Händler',
  start: 'start',
  nodes: {
    start: { route: [{ when: 'metTrader', goto: 'wieder' }, { goto: 'erst' }] },
    erst: {
      enter: [{ flag: 'metTrader' }],
      text: 'Willkommen an meinem Stand! Du hast Gold und Holz dabei, das sehe ich. Ich tausche Pfeile, Bögen und Schwerter.',
      options: [
        { text: 'Lass uns tauschen.', next: 'tausch', tag: 'Handel' },
        { text: 'Wo finde ich Wild?', next: 'wild' },
        { text: 'Was soll ich tun?', next: 'aufgabe' },
        { text: 'Später.', close: true },
      ],
    },
    wieder: {
      text: 'Da bist du wieder. Brauchst du Pfeile oder Besseres?',
      options: [
        { text: 'Lass uns tauschen.', next: 'tausch', tag: 'Handel' },
        { text: 'Wo finde ich Wild?', next: 'wild' },
        { text: 'Was soll ich tun?', next: 'aufgabe' },
        { text: 'Auf Wiedersehen.', close: true },
      ],
    },
    tausch: {
      text: 'Sieh dir alles in Ruhe an. Du kannst mit Gold oder mit Holz bezahlen.',
      options: [
        { text: 'Ware ansehen.', effects: [{ action: 'trade' }], tag: 'Handel' },
        { text: 'Zurück.', next: 'wieder' },
      ],
    },
    wild: {
      text: 'Im Osten, im Jagdgebiet, laufen Rehe und Hasen. Nimm den Bogen in die Hand, zieh die Sehne mit gehaltener Maustaste und lass los.',
      options: [
        { text: 'Und wenn ich keine Pfeile habe?', next: 'pfeile' },
        { text: 'Danke.', next: 'wieder' },
      ],
    },
    pfeile: {
      text: 'Zehn Pfeile kosten zwanzig Gold oder vierzig Holz. Ein guter Schuss braucht Ruhe.',
      options: [
        { text: 'Dann tausche ich.', next: 'tausch', tag: 'Handel' },
        { text: 'Zurück.', next: 'wieder' },
      ],
    },
    aufgabe: {
      text: 'Tausche einmal mit mir und triff ein Tier mit dem Bogen. Dann zeigt sich dir ein neuer Weg.',
      options: [
        { text: 'Verstanden.', next: 'wieder' },
      ],
    },
  },
};
