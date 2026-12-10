// Dialogbaum: weißer Wolf im Wald (beim Jagen gefunden). Reiner Datensatz.
//
// Für den Einbau wichtig: tree.nonHostile === true -> der Wolf kann NICHT angegriffen werden.
// Das Spiel muss ihn von der Bogen-Zielhilfe und vom Treffer ausschließen (siehe INTEGRATION.md).
//
// Effekte in diesem Baum:
//   { setFlag: 'order_known' }            der geheime Orden ist bekannt
//   { revealMapMarker: 'eric_hut' }       Kartenmarker für die schwarze Hütte von Magic Eric zeigen
//
// Funktioniert für jede Spielfigur (keine Bedingung auf figure).

export const wolfTree = {
  id: 'wolf-wald',
  speaker: 'Weißer Wolf',
  nonHostile: true,
  start: 'start',
  nodes: {
    start: {
      route: [
        { when: 'order_member', goto: 'greet_member' },
        { when: 'order_known', goto: 'greet_known' },
        { when: 'metWolf', goto: 'greet_repeat' },
        { goto: 'greet_first' },
      ],
    },

    greet_first: {
      enter: [{ flag: 'metWolf' }],
      text: [
        { when: { figure: 'robinhood' }, text: 'Der weiße Wolf hebt den Kopf. „Senk deinen Bogen, Schütze. Ich bin nicht deine Beute.“' },
        { when: { figure: 'magiceric' }, text: 'Der weiße Wolf verneigt sich tief. „Meister der vier Elemente. Du kennst den Weg zur schwarzen Hütte besser als ich.“' },
        { when: { figure: 'christinefee' }, text: 'Der weiße Wolf hebt den Kopf, ruhig und klar. „Meisterin der vier Elemente. Der Wald hat dich schon lange erwartet.“' },
        { when: { figure: 'doris' }, text: 'Der weiße Wolf legt sich hin, ganz entspannt. „Meisterin der vier Elemente. Setz dich zu mir.“' },
        { when: { figure: 'simon' }, text: 'Der weiße Wolf hebt den Kopf. „Du gehst leise wie Wasser, das über Steine fließt. Senk deine Waffe.“' },
        { when: { figure: 'wikinger' }, text: 'Der weiße Wolf hebt den Kopf. „Starke Arme, aber kein böses Herz. Senk deine Axt. Ich bin nicht deine Beute.“' },
        { text: 'Der weiße Wolf hebt den Kopf. Seine Augen sind ruhig, fast menschlich. „Senk deine Waffe. Ich bin nicht deine Beute.“' },
      ],
      options: [
        { text: 'Wer bist du?', next: 'wer' },
        { text: 'Du kannst sprechen?', next: 'sprechen' },
        { text: 'Ich tue dir nichts.', next: 'frieden' },
        { text: 'Was weißt du über die Elemente?', next: 'wolf_elemente', when: { figure: ['magiceric', 'christinefee', 'doris'] } },
        { text: 'Ich gehe.', next: 'bye', keep: true },
      ],
    },

    wolf_elemente: {
      text: [
        { when: { figure: 'magiceric' }, text: '„Luft trägt meine Spur, Feuer wärmt die Hütte, Wasser zeigt den Weg, Erde hält alles. Du führst sie. Der Orden folgt dir.“' },
        { when: { figure: 'christinefee' }, text: '„In dir sind alle vier Elemente ruhig. Der Orden braucht solche Ruhe. Die schwarze Hütte steht dir offen.“' },
        { text: '„Die vier Elemente sprechen durch dich. Hör auf sie, und der Orden hört auf dich.“' },
      ],
      options: [
        { text: 'Erzähl mir von dem Orden.', next: 'orden' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    greet_repeat: {
      text: 'Der weiße Wolf sitzt zwischen den Bäumen, als hätte er auf dich gewartet. „Du bist zurückgekehrt.“',
      options: [
        { text: 'Erzähl mir von dem Orden.', next: 'orden' },
        { text: 'Wer führt den Orden?', next: 'fuehrer' },
        { text: 'Warum bist du hier?', next: 'warum_hier' },
        { text: 'Ich gehe.', next: 'bye' },
      ],
    },

    greet_known: {
      text: 'Der weiße Wolf neigt leicht den Kopf. „Du kennst den Orden nun. Die schwarze Hütte ist auf deiner Karte.“',
      options: [
        { text: 'Wo genau ist die Hütte?', next: 'huette' },
        { text: 'Erzähl mir mehr über den Orden.', next: 'orden' },
        { text: 'Ich gehe.', next: 'bye' },
      ],
    },

    greet_member: {
      text: 'Der weiße Wolf wedelt kaum sichtbar mit dem Schweif. „Bruder. Schwester. Der Wald erkennt dich.“',
      options: [
        { text: 'Was erwartet mich im Orden?', next: 'orden_leben' },
        { text: 'Wo ist die Hütte?', next: 'huette' },
        { text: 'Ich gehe.', next: 'bye' },
      ],
    },

    sprechen: {
      text: '„Nicht mit Worten, wie ihr sie kennt. Du hörst mich, weil du still geworden bist. Der Wald hört mit.“',
      options: [
        { text: 'Wer bist du?', next: 'wer' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    frieden: {
      text: '„Ich weiß. Wer mich jagen wollte, hätte schon geschossen. Setz dich, wenn du magst.“',
      options: [
        { text: 'Wer bist du?', next: 'wer' },
        { text: 'Warum bist du hier?', next: 'warum_hier' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    wer: {
      text: '„Ich bin ein Wächter. Ich laufe zwischen den Bäumen und sehe, wer den Wald betritt. Manche nennen mich Bote.“',
      options: [
        { text: 'Wessen Bote?', next: 'bote' },
        { text: 'Warum bist du hier?', next: 'warum_hier' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    bote: {
      text: '„Der Bote eines Ordens, der im Verborgenen wirkt. Kein Wappen, keine Fahne. Nur ein Versprechen.“',
      options: [
        { text: 'Erzähl mir von dem Orden.', next: 'orden' },
        { text: 'Zurück.', next: 'wer' },
      ],
    },

    warum_hier: {
      text: '„Ich warte auf jene, die nicht schießen, wenn sie mich sehen. Du hast nicht geschossen. Deshalb spreche ich mit dir.“',
      options: [
        { text: 'Erzähl mir von dem Orden.', next: 'orden' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    orden: {
      text: '„Der Orden sucht Menschen, die geben, bevor sie nehmen. Sie lernen, hüten und bauen. Im Wald, fern vom Lärm.“',
      options: [
        { text: 'Wer führt den Orden?', next: 'fuehrer' },
        { text: 'Was lernen sie?', next: 'orden_leben' },
        { text: 'Wo finde ich sie?', next: 'huette' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    orden_leben: {
      text: '„Sie lernen die Stille, den Blick von oben und die Geduld der Bäume. Wer eintritt, sieht die Welt mit anderen Augen.“',
      options: [
        { text: 'Wer führt den Orden?', next: 'fuehrer' },
        { text: 'Wo finde ich sie?', next: 'huette' },
        { text: 'Zurück.', next: 'orden' },
      ],
    },

    fuehrer: {
      text: '„Der Orden wird von Magic Eric geführt. Er lebt in einer schwarzen Hütte, tief im Wald. Er empfängt nur, wer den Weg findet.“',
      options: [
        { text: 'Zeig mir den Weg.', next: 'weg_zeigen' },
        { text: 'Warum sollte er mich empfangen?', next: 'empfang' },
        { text: 'Zurück.', next: 'orden' },
      ],
    },

    empfang: {
      text: '„Weil du mich nicht gejagt hast. Das reicht ihm. Geh zur Hütte und sprich selbst mit ihm.“',
      options: [
        { text: 'Zeig mir den Weg.', next: 'weg_zeigen' },
        { text: 'Zurück.', next: 'fuehrer' },
      ],
    },

    weg_zeigen: {
      text: 'Der Wolf steht auf und blickt nach Westen, zwischen zwei alte Eichen. „Folge dem Pfad aus hellem Moos. Dort steht die schwarze Hütte.“',
      options: [
        { text: 'Ich werde hingehen.', next: 'geheimnis', effects: [{ setFlag: 'order_known' }, { revealMapMarker: 'eric_hut' }] },
        { text: 'Vielleicht später.', next: 'bye' },
      ],
    },

    geheimnis: {
      text: '„Gut. Auf deiner Karte leuchtet nun ein Zeichen: die Hütte. Bewahre, was du gehört hast.“',
      options: [
        { text: 'Danke, Wolf.', next: 'bye' },
      ],
    },

    huette: {
      text: [
        { when: 'order_known', text: '„Folge dem Pfad aus hellem Moos nach Westen. Das Zeichen auf deiner Karte führt dich.“' },
        { text: '„Tief im Wald, im Westen, zwischen zwei alten Eichen. Mehr sage ich nur dem, der bereit ist.“' },
      ],
      options: [
        { text: 'Zeig mir den Weg.', next: 'weg_zeigen', when: { not: 'order_known' } },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    bye: {
      text: 'Der weiße Wolf wendet sich ab und trabt leise zwischen die Bäume. Wer ihm folgen will, kann es tun.',
      options: [
        { text: 'Leb wohl.', close: true },
      ],
    },
  },
};

export default wolfTree;
