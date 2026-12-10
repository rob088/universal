// Dialogbaum: Händler am Forum in „Antike“.
//
//  *** PLATZHALTER ***  Alle Zeilen hier sind Platzhalter und werden durch die endgültigen Inhalte ersetzt.
//  Der Aufbau (Knoten, Optionen, Bedingungen) kann bleiben, nur die Texte austauschen.
//
// Gleiches Datenformat wie trader-dialog.js. Eigene Kennung (id), damit Flags und Besuche
// getrennt vom Händler auf der Erde gemerkt werden.

export const forumTree = {
  id: 'haendler-forum-antike',
  speaker: 'Händler am Forum',
  start: 'start',
  nodes: {
    start: {
      route: [
        { when: 'metForum', goto: 'greet_repeat' },
        { goto: 'greet_first' },
      ],
    },

    greet_first: {
      enter: [{ flag: 'metForum' }],
      text: '[PLATZHALTER] Willkommen am Forum, Fremder. Hier wird gehandelt, seit die Säulen stehen. Was suchst du?',
      options: [
        { text: 'Was bietest du an?', next: 'trade_menu' },
        { text: 'Erzähl mir vom Forum.', next: 'forum_info' },
        { text: 'Ich bringe Grüße vom Händler auf der Erde.', next: 'gruss_erde', when: 'heardAntike' },
        { text: 'Auf Wiedersehen.', next: 'bye' },
      ],
    },

    greet_repeat: {
      text: '[PLATZHALTER] Du schon wieder. Schön. Was darf es heute sein?',
      options: [
        { text: 'Was bietest du an?', next: 'trade_menu' },
        { text: 'Erzähl mir vom Forum.', next: 'forum_info' },
        { text: 'Wie komme ich zurück zur Erde?', next: 'rueckweg' },
        { text: 'Auf Wiedersehen.', next: 'bye' },
      ],
    },

    trade_menu: {
      text: '[PLATZHALTER] Oliven, Öl, Marmor und Tonwaren. Alles frisch vom Land. Was interessiert dich?',
      options: [
        { text: 'Oliven und Öl.', next: 'ware_oliven' },
        { text: 'Marmor.', next: 'ware_marmor' },
        { text: 'Lass uns handeln.', effects: [{ action: 'trade' }], tag: 'Handel' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    ware_oliven: {
      text: '[PLATZHALTER] Oliven wachsen in den Hainen hinter dem Tempel. Sammle sie und bring sie mir.',
      options: [
        { text: 'Und Marmor?', next: 'ware_marmor' },
        { text: 'Zurück.', next: 'trade_menu' },
      ],
    },

    ware_marmor: {
      text: '[PLATZHALTER] Marmor findest du beim Steinbruch an der Küste. Schwer, aber wertvoll.',
      options: [
        { text: 'Und Oliven?', next: 'ware_oliven' },
        { text: 'Zurück.', next: 'trade_menu' },
      ],
    },

    forum_info: {
      text: '[PLATZHALTER] Das Forum ist der Mittelpunkt der Stadt. Hier treffen sich Händler, Reisende und Gelehrte.',
      options: [
        { text: 'Gibt es besondere Orte?', next: 'schreine' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    schreine: {
      text: '[PLATZHALTER] Außerhalb der Stadt liegen alte Schreine. Man sagt, dort erwacht in manchen etwas Neues.',
      options: [
        { text: 'Zurück.', next: 'forum_info' },
      ],
    },

    gruss_erde: {
      text: '[PLATZHALTER] Der Händler von der Erde? Ein alter Freund. Richte ihm aus, dass am Forum alles gut steht.',
      options: [
        { text: 'Das mache ich.', next: 'greet_repeat', effects: [{ flag: 'grussAusgerichtet' }] },
      ],
    },

    rueckweg: {
      text: '[PLATZHALTER] Zurück zur Erde geht es über die Raumstation. Der Weg ist derselbe wie her.',
      options: [
        { text: 'Danke.', next: 'greet_repeat' },
      ],
    },

    bye: {
      text: '[PLATZHALTER] Geh in Frieden. Das Forum bleibt dir offen.',
      options: [
        { text: 'Auf Wiedersehen.', close: true },
        { text: 'Noch eine Frage.', next: 'greet_repeat' },
      ],
    },
  },
};

export default forumTree;
