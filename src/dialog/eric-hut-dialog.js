// Dialogbaum: Magic Eric in der schwarzen Hütte im Wald. Reiner Datensatz.
//
// Effekte in diesem Baum:
//   { setFlag: 'order_member' }   Beitritt zum Orden
//   { enterOverviewMode: true }   Spiel wechselt in die Vogelperspektive („Ordensansicht“) – nur Hook
//   { exitOverviewMode: true }    Spiel kehrt aus der Vogelperspektive ins normale Spiel zurück – nur Hook
//
// Rückkehr: Den Knoten 'overview_return' („Zurück zur Erde / ins Spiel“) kann das Spiel später
// direkt öffnen, z. B. dialog.open('overview_return'), wenn der Spieler die Ordensansicht verlässt.

export const ericHutTree = {
  id: 'eric-huette',
  speaker: 'Magic Eric',
  start: 'start',
  nodes: {
    start: {
      route: [
        { when: 'order_member', goto: 'greet_member' },
        { when: 'metEric', goto: 'greet_repeat' },
        { goto: 'greet_first' },
      ],
    },

    greet_first: {
      enter: [{ flag: 'metEric' }],
      text: [
        { when: { figure: 'magiceric' }, text: 'In der schwarzen Hütte brennt ein kleines Licht. Du bist hier zu Hause, Magic Eric. Der Orden wartet auf dich.' },
        { when: { figure: 'christinefee' }, text: 'In der schwarzen Hütte brennt ein kleines Licht. Magic Eric sieht auf. „Meisterin der vier Elemente. Schön, dass du den Weg gefunden hast.“' },
        { when: { figure: 'doris' }, text: 'In der schwarzen Hütte brennt ein kleines Licht. Magic Eric sieht auf. „Meisterin der vier Elemente. Setz dich ans Feuer.“' },
        { when: { figure: 'robinhood' }, text: 'In der schwarzen Hütte brennt ein kleines Licht. Magic Eric sieht auf. „Ein Schütze mit ruhiger Hand. Der Wolf hat dich geschickt, nicht wahr?“' },
        { when: { figure: 'simon' }, text: 'In der schwarzen Hütte brennt ein kleines Licht. Magic Eric sieht auf. „Du bringst die Ruhe des Wassers mit. Setz dich.“' },
        { when: { figure: 'wikinger' }, text: 'In der schwarzen Hütte brennt ein kleines Licht. Magic Eric sieht auf. „Stark wie ein Baum, und doch leise gekommen. Setz dich.“' },
        { text: 'In der schwarzen Hütte brennt ein kleines Licht. Magic Eric sieht auf. „Der Wolf hat dich geschickt, nicht wahr? Setz dich.“' },
      ],
      options: [
        { text: 'Wer bist du?', next: 'wer' },
        { text: 'Was ist dieser Orden?', next: 'orden' },
        { text: 'Wie dienen die Elemente dem Orden?', next: 'eric_elemente', when: { figure: ['magiceric', 'christinefee', 'doris'] } },
        { text: 'Warum eine schwarze Hütte?', next: 'huette' },
        { text: 'Ich gehe wieder.', next: 'bye', keep: true },
      ],
    },

    eric_elemente: {
      text: [
        { when: { figure: 'magiceric' }, text: '„Luft bringt die Botschaft, Feuer den Mut, Wasser die Geduld, Erde den Halt. Du vereinst sie. Deshalb führst du.“' },
        { when: { figure: 'christinefee' }, text: '„Die vier Elemente sind wie vier Geschwister. Du hältst sie zusammen. Der Orden lernt von dir.“' },
        { text: '„Jedes Element hat seinen Platz im Orden. Du kennst alle vier. Das ist selten.“' },
      ],
      options: [
        { text: 'Was ist dieser Orden?', next: 'orden' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    greet_repeat: {
      text: 'Magic Eric lächelt ruhig. „Wieder hier. Der Wald hat dich zurückgebracht.“',
      options: [
        { text: 'Erzähl mir vom Orden.', next: 'orden' },
        { text: 'Ich möchte dem Orden beitreten.', next: 'beitritt' },
        { text: 'Warum eine schwarze Hütte?', next: 'huette' },
        { text: 'Ich gehe wieder.', next: 'bye' },
      ],
    },

    greet_member: {
      text: '„Willkommen zurück, Bruder. Willkommen zurück, Schwester. Der Orden freut sich über dich.“',
      options: [
        { text: 'Zeig mir die Ordensansicht.', next: 'ansicht' },
        { text: 'Was ist meine Aufgabe?', next: 'aufgabe' },
        { text: 'Erzähl mir vom Orden.', next: 'orden' },
        { text: 'Ich gehe wieder.', next: 'bye' },
      ],
    },

    wer: {
      text: '„Ich bin Magic Eric. Ich hüte diesen Orden. Nicht als Herr, sondern als erster Diener.“',
      options: [
        { text: 'Was ist dieser Orden?', next: 'orden' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    huette: {
      text: '„Schwarz, damit man sie im Wald übersieht. Wer sie findet, hat gesucht. Und wer sucht, ist bereit.“',
      options: [
        { text: 'Was ist dieser Orden?', next: 'orden' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    orden: {
      text: '„Wir sind ein stiller Orden. Wir lernen, die Welt zu hüten: den Wald, die Tiere, die Menschen. Jeder bringt, was er kann.“',
      options: [
        { text: 'Was lernt man hier?', next: 'lernen' },
        { text: 'Was ist die Ordensansicht?', next: 'ansicht_erklaeren' },
        { text: 'Kann ich beitreten?', next: 'beitritt' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    lernen: {
      text: '„Geduld. Aufmerksamkeit. Und den Blick von oben, damit du siehst, wie alles zusammenhängt.“',
      options: [
        { text: 'Was ist die Ordensansicht?', next: 'ansicht_erklaeren' },
        { text: 'Kann ich beitreten?', next: 'beitritt' },
        { text: 'Zurück.', next: 'orden' },
      ],
    },

    ansicht_erklaeren: {
      text: '„Die Ordensansicht ist ein Blick aus der Vogelperspektive. Du siehst das Land wie ein Vogel und kannst planen und bauen. Du kannst jederzeit zurück ins Spiel.“',
      options: [
        { text: 'Kann ich beitreten?', next: 'beitritt' },
        { text: 'Zurück.', next: 'orden' },
      ],
    },

    beitritt: {
      text: [
        { when: 'order_member', text: '„Du gehörst schon zu uns. Der Orden ist dein Zuhause.“' },
        { text: '„Der Beitritt ist freiwillig. Du versprichst nur eines: zu hüten, was dir anvertraut wird. Willst du?“' },
      ],
      options: [
        { text: 'Ja, ich trete bei.', next: 'beitritt_ja', when: { not: 'order_member' },
          effects: [{ setFlag: 'order_member' }, { setFlag: 'order_known' }] },
          // PLATZHALTER Chakra: Hier könnte später { unlockChakra: '...' } ergänzt werden (noch offen, mit Robin klären).
        { text: 'Zeig mir die Ordensansicht.', next: 'ansicht', when: 'order_member' },
        { text: 'Ich brauche noch Zeit.', next: 'beitritt_nein', when: { not: 'order_member' } },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    beitritt_ja: {
      text: 'Magic Eric legt die Hand aufs Herz. „Dann sei willkommen. Von heute an bist du Teil des Ordens.“',
      options: [
        { text: 'Zeig mir die Ordensansicht.', next: 'ansicht' },
        { text: 'Was ist meine Aufgabe?', next: 'aufgabe' },
        { text: 'Danke. Ich gehe.', next: 'bye' },
      ],
    },

    beitritt_nein: {
      text: '„Nimm dir Zeit. Die Hütte läuft nicht weg.“',
      options: [
        { text: 'Erzähl mir mehr vom Orden.', next: 'orden' },
        { text: 'Ich gehe wieder.', next: 'bye' },
      ],
    },

    ansicht: {
      text: '„Schließ die Augen. Wenn du sie öffnest, siehst du das Land von oben.“',
      options: [
        { text: 'In die Vogelperspektive wechseln.', next: 'overview_return', effects: [{ enterOverviewMode: true }], tag: 'Ordensansicht' },
        { text: 'Später.', next: 'greet_member' },
      ],
    },

    overview_return: {
      text: 'Du blickst aus der Vogelperspektive auf das Land. Alles liegt ruhig unter dir.',
      options: [
        { text: 'Zurück zur Erde / ins Spiel.', next: 'zurueck_spiel', effects: [{ exitOverviewMode: true }] },
      ],
    },

    zurueck_spiel: {
      text: 'Du stehst wieder vor der schwarzen Hütte. Magic Eric nickt dir zu.',
      options: [
        { text: 'Wieder in die Vogelperspektive.', next: 'ansicht' },
        { text: 'Was ist meine Aufgabe?', next: 'aufgabe' },
        { text: 'Ich gehe wieder.', next: 'bye' },
      ],
    },

    aufgabe: {
      text: '„Deine Aufgabe ist einfach: Sammle, hüte, hilf. Und komm zurück, wenn du Fragen hast.“',
      options: [
        { text: 'Zeig mir die Ordensansicht.', next: 'ansicht' },
        { text: 'Zurück.', next: 'greet_member' },
      ],
    },

    bye: {
      text: '„Geh in Frieden. Das Licht in der Hütte bleibt an.“',
      options: [
        { text: 'Auf Wiedersehen.', close: true },
        { text: 'Noch eine Frage.', next: 'greet_repeat' },
      ],
    },
  },
};

export default ericHutTree;
