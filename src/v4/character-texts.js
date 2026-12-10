// V4 · Texte der Figurwahl (nur Deutsch), übernommen aus dem Dialog-Paket (src/dialogues/data/character-select.json, Felder ui.* und figuren[]).
// Auswahltexte bleiben kurz. Neue Figuren: hier eintragen.
export const TEXTS = {
  kicker: 'Universal',
  title: 'Figur wählen',
  lead: 'Wähle deine Figur für die Reise. Du kannst sie später jederzeit mit C wechseln.',
  leadTouch: 'Wähle deine Figur für die Reise. Du kannst sie später jederzeit mit dem Knopf „Figur“ wechseln.',
  hint: 'Pfeiltasten wählen · Enter bestätigen · Esc schließen',
  go: 'Los geht’s',
  close: 'Schließen',
  companions: 'Begleiter',
  horse: 'Pferd (Taste R)',
  eagle: 'Adler (Taste T)',
  cards: {
    doris: { name: 'Doris', role: 'Späherin', text: 'Warm und klar, im fließenden Gewand.', gear: 'Wandergewand' },
    robinhood: { name: 'Robin Hood', role: 'Jäger', text: 'Jäger mit Kapuze und Bogen.', gear: 'Bogen · Köcher' },
    magiceric: { name: 'Magic Eric', role: '', text: 'Ruhiger Magier mit Eisstab und dunkler Kutte.', gear: 'Eisstab · Kutte' },
    christine: { name: 'Christine Fee', role: '', text: 'Helle Fee mit Flügeln und Lichtstab.', gear: 'Lichtstab · Flügel' },
    siva: { name: 'Siva', role: 'Geschäftsmann', text: 'Modern und sicher, im schwarzen Businesslook.', gear: 'Schwarzes Hemd · schwarze Hose' },
    simon: { name: 'Simon', role: 'Freund des Wassers', text: 'Simon ist der Freund des Wassers.', gear: 'Luft · Feuer' },
    maya: { name: 'Maya', role: 'Herrin der vier Elemente', text: 'Fröhliches Mädchen im Kleid. Sie lernt alle vier Elemente über ihre Chakren.', gear: 'Reist mit ihrer Katze' },
  },
};
