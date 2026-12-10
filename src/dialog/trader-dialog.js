// Dialogbaum: Händler auf der Erde (reiner Datensatz, keine Logik).
// Neue Zeilen einfach hier eintragen. Platzhalter in Texten: {holz} {gold} {fell} {federn}
// {gesammelt_holz} {gesammelt_fell} {handel} {raumschiff_fell} {raumschiff_handel} {raumschiff_holz} {raumschiff_fehlt} {figur}
//
// Aufbau eines Knotens:
//   speaker   Sprechername (Standard: tree.speaker)
//   text      Text oder Liste von Varianten [{ when, text }] – die erste passende gilt
//   route     Weiterleitung ohne Anzeige: [{ when, goto }], ohne when = immer
//   options   Antwortmöglichkeiten (max. 4 sichtbar): { text, next, when, effects, close, tag }
//   enter     Effekte beim Betreten: { flag }, { clearFlag }, { action: 'trade' | 'hint' | 'mission', ... }, { close: true }
//   progress  true = Fortschrittsbalken für den Raumschiff-Start zeigen
// Bedingungen (when): 'flag', { not: 'flag' }, { figure: 'robinhood' | [...] }, { res: { fell: 2 } },
//   { total: { holz: 5 } }, { trades: 1 }, { upg: 'bogen' }, { unlocked: 'station' }, { visited: 'station' }

export const traderTree = {
  id: 'haendler-erde',
  speaker: 'Händler',
  start: 'start',
  nodes: {
    // ---------- Einstieg: erster oder wiederholter Besuch ----------
    start: {
      route: [
        { when: 'metTrader', goto: 'greet_repeat' },
        { goto: 'greet_first' },
      ],
    },

    greet_first: {
      enter: [{ flag: 'metTrader' }],
      text: [
        { when: { figure: 'robinhood' }, text: 'Na, mit Kapuze und Bogen. Ein Jäger also. Gut, Jäger bringen mir Felle. Was führt dich an meinen Stand?' },
        { when: { figure: 'magiceric' }, text: 'Der Meister der vier Elemente an meinem Stand! Luft, Feuer, Wasser, Erde – ich habe leider nur Holz, Felle und Gold. Was brauchst du?' },
        { when: { figure: 'christinefee' }, text: 'Willkommen, Meisterin der vier Elemente. Dein Blick ist klar wie Quellwasser. Womit kann ich dir helfen?' },
        { when: { figure: 'doris' }, text: 'Die Meisterin der vier Elemente persönlich. Setz dich ruhig an den Stand. Was darf es sein?' },
        { when: { figure: 'simon' }, text: 'Du riechst nach Fluss und Regen. Ein Freund des Wassers, was? Bei mir gibt es Holz, Felle und gutes Werkzeug.' },
        { when: { figure: 'wikinger' }, text: 'Kräftige Arme hast du. Damit schlägt man gutes Holz. Willst du welches tauschen?' },
        { when: { figure: 'magice' }, text: 'Sieh an. Deine Kutte hat schon einiges gesehen. Bei mir gibt es nichts zu zaubern, nur zu tauschen. Was brauchst du?' },
        { when: { figure: 'holyc' }, text: 'Willkommen. Licht hast du ja genug dabei. Bei mir gibt es dafür Holz, Felle und gutes Werkzeug. Womit kann ich helfen?' },
        { text: 'Willkommen an meinem Stand. Ich handle mit Holz, Fellen und gutem Werkzeug. Was brauchst du?' },
      ],
      options: [
        { text: 'Was hast du im Angebot?', next: 'trade_menu' },
        { text: 'Ich will Holz gegen Gold tauschen.', next: 'holz_tausch', when: { figure: 'wikinger' } },
        { text: 'Wie werde ich besser mit dem Bogen?', next: 'bogen_robin', when: { figure: 'robinhood' } },
        { text: 'Hast du etwas für die Elemente?', next: 'elemente', when: { figure: ['magiceric', 'christinefee', 'doris'] } },
        { text: 'Weißt du etwas über das Wasser?', next: 'wasser_simon', when: { figure: 'simon' } },
        { text: 'Hast du Tipps für mich?', next: 'tips_menu' },
        { text: 'Wie komme ich zum Raumschiff?', next: 'ship_menu', keep: true },
        { text: 'Erzähl mir was Neues.', next: 'rumors_menu', keep: true },
      ],
    },

    greet_repeat: {
      text: [
        { when: { unlocked: 'station' }, text: 'Da bist du ja wieder. Das Raumschiff ist startklar, hab ich gehört. Trotzdem noch Lust auf Handel?' },
        { when: { figure: 'robinhood' }, text: 'Der Jäger ist zurück. Hast du Felle dabei? Ich zahle gut in Gold.' },
        { when: { figure: 'magiceric' }, text: 'Der Meister ist zurück. Bringst du Wind, Feuer oder doch nur Holz?' },
        { when: { figure: 'christinefee' }, text: 'Schön, dich wiederzusehen, Meisterin. Mein Stand ist immer offen für dich.' },
        { when: { figure: 'doris' }, text: 'Wieder da, Meisterin? Setz dich ruhig an den Stand.' },
        { when: { figure: 'simon' }, text: 'Wieder da vom Wasser? Was darf es sein?' },
        { when: { figure: 'wikinger' }, text: 'Der Holzfäller ist zurück. Hast du Stämme dabei?' },
        { when: { figure: 'magice' }, text: 'Wieder da? Setz dich ruhig an den Stand. Was darf es sein?' },
        { when: { figure: 'holyc' }, text: 'Schön, dich wiederzusehen. Mein Stand ist immer offen für dich.' },
        { text: 'Du schon wieder. Gut so, der Stand steht noch. Was brauchst du?' },
      ],
      options: [
        { text: 'Lass uns handeln.', next: 'trade_menu' },
        { text: 'Ich will Holz gegen Gold tauschen.', next: 'holz_tausch', when: { figure: 'wikinger' } },
        { text: 'Wie werde ich besser mit dem Bogen?', next: 'bogen_robin', when: { figure: 'robinhood' } },
        { text: 'Hast du etwas für die Elemente?', next: 'elemente', when: { figure: ['magiceric', 'christinefee', 'doris'] } },
        { text: 'Weißt du etwas über das Wasser?', next: 'wasser_simon', when: { figure: 'simon' } },
        { text: 'Hast du Tipps für mich?', next: 'tips_menu' },
        { text: 'Wie steht es um das Raumschiff?', next: 'ship_menu', keep: true },
        { text: 'Gibt es Neuigkeiten?', next: 'rumors_menu', keep: true },
      ],
    },

    // ---------- Handel und Preise ----------
    trade_menu: {
      text: 'Handeln kann ich. Ausrüstung gegen Holz, Felle und Gold. Oder du verkaufst mir Felle und Federn. Was willst du?',
      options: [
        { text: 'Zeig mir deine Ausrüstung.', next: 'trade_open', tag: 'Handel' },
        { text: 'Was kostet die Ausrüstung?', next: 'trade_prices' },
        { text: 'Was zahlst du für Felle?', next: 'trade_sell' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    trade_prices: {
      text: 'Meine Preise, ehrlich und fest: Bessere Axt 10 Holz und 10 Gold. Langbogen 15 Holz und 20 Gold. Lederrüstung 2 Felle und 25 Gold. Federumhang 4 Federn und 15 Gold.',
      options: [
        { text: 'Wozu ist die Axt gut?', next: 'price_axt' },
        { text: 'Und der Langbogen?', next: 'price_bogen' },
        { text: 'Rüstung und Umhang?', next: 'price_kleidung' },
        { text: 'Gut, zeig mir alles.', next: 'trade_open', tag: 'Handel' },
      ],
    },

    price_axt: {
      text: 'Mit der besseren Axt holst du doppelt so viel Holz aus jedem Baum. Wer viel baut, braucht sie.',
      options: [
        { text: 'Die nehme ich.', next: 'trade_open', tag: 'Handel' },
        { text: 'Was gibt es noch?', next: 'trade_prices' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    price_bogen: {
      text: 'Der Langbogen schießt schneller und weiter. Für die Jagd auf scheue Rehe ist er Gold wert.',
      options: [
        { text: 'Den nehme ich.', next: 'trade_open', tag: 'Handel' },
        { text: 'Wie jagt man richtig?', next: 'tips_bow' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    price_kleidung: {
      text: 'Die Lederrüstung ist neue Lederkleidung für deine Figur. Der Federumhang ist leicht, damit rennst du schneller.',
      options: [
        { text: 'Zeig mir alles.', next: 'trade_open', tag: 'Handel' },
        { text: 'Wo finde ich Federn?', next: 'tips_feathers' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    trade_sell: {
      text: [
        { when: { res: { fell: 1 } }, text: 'Für ein Fell gebe ich dir 8 Gold, für eine Feder 3 Gold. Du hast {fell} Felle und {federn} Federn dabei. Verkaufen kannst du im Handel.' },
        { text: 'Für ein Fell gebe ich dir 8 Gold, für eine Feder 3 Gold. Im Moment hast du keine Felle dabei. Geh jagen, dann reden wir weiter.' },
      ],
      options: [
        { text: 'Dann lass uns handeln.', next: 'trade_open', tag: 'Handel' },
        { text: 'Wie jage ich am besten?', next: 'tips_bow' },
        { text: 'Zurück.', next: 'trade_menu' },
      ],
    },

    trade_open: {
      text: 'Komm, sieh dir alles in Ruhe an. Ich breite meine Ware für dich aus.',
      options: [
        { text: 'Ausrüstung ansehen.', effects: [{ action: 'trade' }], tag: 'Handel' },
        { text: 'Doch lieber später.', next: 'greet_repeat' },
      ],
    },

    // ---------- Tipps: Sammeln und Bogenjagd ----------
    tips_menu: {
      text: 'Tipps gebe ich gern, solange du danach auch etwas kaufst. Worum geht es?',
      options: [
        { text: 'Wie sammle ich Holz?', next: 'tips_wood' },
        { text: 'Wie jage ich mit dem Bogen?', next: 'tips_bow' },
        { text: 'Wo finde ich Federn?', next: 'tips_feathers' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    tips_wood: {
      enter: [{ action: 'hint', id: 'holz', text: 'Holz gibt es im Wald. Geh nah an einen Baum und drücke E.' }],
      text: 'Holz findest du im Wald. Geh nah an einen Baum, bis der Hinweis erscheint, und drücke E oder tippe auf den Baum. Jeder Baum gibt Holz.',
      options: [
        { text: 'Wie bekomme ich mehr Holz?', next: 'tips_wood_axe' },
        { text: 'Wofür brauche ich Holz?', next: 'tips_wood_use' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
      ],
    },

    tips_wood_axe: {
      text: [
        { when: { upg: 'axt' }, text: 'Du hast die bessere Axt ja schon. Damit gibt jeder Baum doppelt so viel Holz. Fleißig weitermachen.' },
        { text: 'Mit der besseren Axt gibt jeder Baum doppelt so viel Holz. Die gibt es bei mir für 10 Holz und 10 Gold.' },
      ],
      options: [
        { text: 'Zeig mir die Axt.', next: 'trade_open', tag: 'Handel' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    tips_wood_use: {
      text: 'Mit Holz kaufst du bei mir die Axt und den Langbogen. Und gesammeltes Holz zählt für den Start des Raumschiffs. Fünf Stück musst du selbst schlagen.',
      options: [
        { text: 'Erzähl mir vom Raumschiff.', next: 'ship_menu' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    tips_bow: {
      enter: [{ action: 'hint', id: 'jagd', text: 'Bogen mit F bereithalten, dann ein Tier antippen.' }],
      text: 'Für die Jagd drückst du F oder den Bogen-Knopf. Dann leuchtet der Bogen. Tipp ein Tier an, und der Pfeil fliegt. Rehe, Hasen und Krähen leben im Jagdgebiet.',
      options: [
        { text: 'Was bringen mir die Tiere?', next: 'tips_loot' },
        { text: 'Wie komme ich näher an die Tiere?', next: 'tips_bow_close' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
      ],
    },

    tips_bow_close: {
      text: [
        { when: { upg: 'bogen' }, text: 'Mit deinem Langbogen fliegen die Pfeile weiter. Du musst nicht mehr so nah heran. Schleich dich trotzdem ruhig an.' },
        { text: 'Geh langsam näher, bevor du schießt. Zu weit weg, und der Pfeil reicht nicht. Mein Langbogen schießt weiter, falls du ihn willst.' },
      ],
      options: [
        { text: 'Was bringen mir die Tiere?', next: 'tips_loot' },
        { text: 'Zeig mir den Langbogen.', next: 'trade_open', tag: 'Handel' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
      ],
    },

    tips_loot: {
      text: 'Von Rehen und Hasen bekommst du Felle. Drei Felle brauchst du für das Raumschiff. Krähen lassen Federn fallen, die sind gut für den Federumhang.',
      options: [
        { text: 'Erzähl mir vom Raumschiff.', next: 'ship_menu' },
        { text: 'Was zahlst du für Felle?', next: 'trade_sell' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
      ],
    },

    tips_feathers: {
      text: 'Federn bekommst du von den Krähen. Die sitzen gern am Waldrand. Vier Federn und 15 Gold, dann gehört der Federumhang dir.',
      options: [
        { text: 'Zeig mir den Umhang.', next: 'trade_open', tag: 'Handel' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    // ---------- Raumschiff ----------
    ship_menu: {
      text: [
        { when: { visited: 'station' }, text: 'Du bist ja schon geflogen! Respekt. Wenn du zurück bist, ist mein Stand immer noch hier.' },
        { when: { unlocked: 'station' }, text: 'Das Raumschiff ist startklar! Du hast alles beisammen. Geh zur Raumstation und steig ein.' },
        { text: 'Das Raumschiff startet erst, wenn drei Dinge erledigt sind: 3 Felle jagen, 1 Mal bei mir handeln und 5 Holz selbst sammeln.' },
      ],
      options: [
        { text: 'Wie weit bin ich?', next: 'ship_progress' },
        { text: 'Was genau muss ich tun?', next: 'ship_need' },
        { text: 'Wohin fliegt das Raumschiff?', next: 'ship_where' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    ship_need: {
      text: 'Also: Drei Felle von der Jagd. Ein Handel mit mir, kaufen oder verkaufen, egal. Und fünf Holz, das du selbst geschlagen hast. Die 100 Holz vom Anfang zählen nicht.',
      options: [
        { text: 'Wie weit bin ich?', next: 'ship_progress' },
        { text: 'Dann lass uns handeln.', next: 'trade_open', tag: 'Handel' },
        { text: 'Zurück.', next: 'ship_menu' },
      ],
    },

    ship_progress: {
      progress: true,
      text: [
        { when: { unlocked: 'station' }, text: 'Alles erledigt: Felle {raumschiff_fell}, Handel {raumschiff_handel}, Holz {raumschiff_holz}. Das Raumschiff wartet auf dich.' },
        { text: 'Lass mich nachsehen … Felle {raumschiff_fell}, Handel {raumschiff_handel}, gesammeltes Holz {raumschiff_holz}. Dir fehlt noch: {raumschiff_fehlt}.' },
      ],
      options: [
        { text: 'Wie bekomme ich Felle?', next: 'ship_fell', when: { notUnlocked: 'station' } },
        { text: 'Lass uns gleich handeln.', next: 'trade_open', tag: 'Handel' },
        { text: 'Wie sammle ich Holz?', next: 'tips_wood' },
        { text: 'Zurück.', next: 'ship_menu' },
      ],
    },

    ship_fell: {
      text: 'Felle gibt es bei den Rehen und Hasen im Jagdgebiet. Nimm den Bogen, sei geduldig und ziel gut. Drei Felle reichen.',
      options: [
        { text: 'Wie jage ich mit dem Bogen?', next: 'tips_bow' },
        { text: 'Wie weit bin ich?', next: 'ship_progress' },
        { text: 'Zurück.', next: 'ship_menu' },
      ],
    },

    ship_where: {
      text: 'Das Raumschiff fliegt um die Erde. Ist es startklar, bringt dich ein Flug nach Antike, zur alten Zeit mit Säulen und Forum. Antike ist das einzige Ziel da draußen. Von dort kommst du wieder zurück zur Erde.',
      options: [
        { text: 'Was gibt es in Antike?', next: 'rumor_antike' },
        { text: 'Wie weit bin ich?', next: 'ship_progress' },
        { text: 'Zurück.', next: 'ship_menu' },
      ],
    },

    // ---------- Gerüchte: Antike und Ordenshaus ----------
    rumors_menu: {
      text: 'Neuigkeiten? An meinem Stand hört man so einiges. Was willst du wissen?',
      options: [
        { text: 'Was hörst du über Antike?', next: 'rumor_antike' },
        { text: 'Was ist das Ordenshaus?', next: 'rumor_orden' },
        { text: 'Wer bist du eigentlich?', next: 'about_me' },
        { text: 'Ich muss weiter.', next: 'bye' },
      ],
    },

    rumor_antike: {
      enter: [{ flag: 'heardAntike' }],
      text: 'Antike ist die alte Zeit: Säulen, ein großes Forum, Olivenbäume und das Meer. Mit dem Raumschiff kommst du hin, sobald es startklar ist, und auch wieder zurück zur Erde.',
      options: [
        { text: 'Was gibt es dort zu holen?', next: 'rumor_antike_goods' },
        { text: 'Wann ist das Raumschiff startklar?', next: 'ship_menu' },
        { text: 'Andere Neuigkeiten.', next: 'rumors_menu' },
      ],
    },

    rumor_antike_goods: {
      text: 'Oliven und Marmor, sagt man. Und am Forum soll ein Händler stehen, der gern redet und gut handelt. Wenn du ihn triffst, grüß ihn von mir.',
      options: [
        { text: 'Das merke ich mir.', next: 'rumor_antike_mission', effects: [{ action: 'mission', id: 'antike', status: 'gehoert' }] },
        { text: 'Andere Neuigkeiten.', next: 'rumors_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    rumor_antike_mission: {
      text: 'Gut. Erst aber das Raumschiff startklar machen: 3 Felle, 1 Handel und 5 gesammeltes Holz.',
      options: [
        { text: 'Wie weit bin ich?', next: 'ship_progress' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    rumor_orden: {
      enter: [{ flag: 'heardOrden' }],
      text: 'Das Ordenshaus? Das steht in der Nähe vom Hüter des Lichts. Ein stiller Ort. Wer dort eintritt, wird Bruder oder Ordensschwester.',
      options: [
        { text: 'Wie werde ich aufgenommen?', next: 'rumor_orden_join' },
        { text: 'Wer ist der Hüter des Lichts?', next: 'rumor_hueter' },
        { text: 'Andere Neuigkeiten.', next: 'rumors_menu' },
      ],
    },

    rumor_orden_join: {
      text: 'Das musst du den Hüter des Lichts selbst fragen. Ich handle mit Waren, nicht mit Gelübden. Aber geh hin, es soll sich lohnen.',
      options: [
        { text: 'Danke für den Hinweis.', next: 'rumors_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    rumor_hueter: {
      text: 'Eine ruhige Gestalt, ganz in Licht. Er spricht wenig, aber was er sagt, bleibt hängen. Mehr verrate ich nicht.',
      options: [
        { text: 'Und das Ordenshaus?', next: 'rumor_orden_join' },
        { text: 'Andere Neuigkeiten.', next: 'rumors_menu' },
      ],
    },

    about_me: {
      text: 'Ich? Ein Händler, weiter nichts. Ich stehe hier, seit das Dorf steht. Ich kaufe, was du findest, und verkaufe, was du brauchst. Ehrlich, meistens.',
      options: [
        { text: 'Lass uns handeln.', next: 'trade_menu' },
        { text: 'Wo finde ich was?', next: 'ort_menu' },
        { text: 'Ich muss weiter.', next: 'bye' },
      ],
    },

    // ---------- Mehr Gespräch: Wald, Dorf, Aussicht, Vorrat ----------
    lagerfeuer: {
      text: 'Am Lagerfeuer im Dorf sitzt man abends gut. Wärm dich auf, ruh dich aus. Danach geht die Arbeit leichter von der Hand.',
      options: [
        { text: 'Und das Dorf selbst?', next: 'dorf' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    dorf: {
      text: 'Das Dorf ist klein. Ein paar Häuser, das Feuer, mein Stand und die Auftragstafel. An der Tafel siehst du, was noch zu tun ist.',
      options: [
        { text: 'Was steht auf der Tafel?', next: 'tafel' },
        { text: 'Zurück zum Lagerfeuer.', next: 'lagerfeuer' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    tafel: {
      text: 'Holz sammeln, Felle jagen, bei mir handeln, den Aussichtspunkt besuchen und das Raumschiff starten. Alles, was man für den Anfang braucht.',
      options: [
        { text: 'Wie weit bin ich beim Raumschiff?', next: 'ship_progress' },
        { text: 'Zurück.', next: 'dorf' },
      ],
    },

    aussicht: {
      text: 'Steig auf den Aussichtspunkt. Von dort siehst du den Wald, das Dorf und die Raumstation. Ein guter Ort, um zu überlegen, wohin es als Nächstes geht.',
      options: [
        { text: 'Und die Raumstation?', next: 'ship_menu' },
        { text: 'Andere Tipps.', next: 'tips_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    vorrat: {
      text: 'Mal sehen, was du dabeihast: {holz} Holz, {gold} Gold, {fell} Felle und {federn} Federn. Selbst gesammelt hast du bisher {gesammelt_holz} Holz und {gesammelt_fell} Felle.',
      options: [
        { text: 'Was zahlst du für Felle?', next: 'trade_sell' },
        { text: 'Wie weit bin ich beim Raumschiff?', next: 'ship_progress' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    wald: {
      text: 'Der Wald ist groß und still. Dort stehen die Bäume für dein Holz, und am Rand streifen die Tiere. Verlaufen kann man sich kaum, die Karte hilft dir.',
      options: [
        { text: 'Wie sammle ich Holz?', next: 'tips_wood' },
        { text: 'Wie jage ich mit dem Bogen?', next: 'tips_bow' },
        { text: 'Zurück.', next: 'tips_menu' },
      ],
    },

    ort_menu: {
      text: 'Du willst wissen, wo was ist? Frag nur.',
      options: [
        { text: 'Der Wald.', next: 'wald' },
        { text: 'Das Dorf und das Lagerfeuer.', next: 'dorf' },
        { text: 'Der Aussichtspunkt.', next: 'aussicht' },
        { text: 'Was habe ich dabei?', next: 'vorrat' },
      ],
    },


    // ---------- Figuren-eigene Wege ----------
    holz_tausch: {
      text: [
        { when: { res: { holz: 10 } }, text: 'Holz gegen Gold? Gern. Du hast {holz} Holz dabei. Für 10 Holz gebe ich dir 5 Gold. Abgemacht?' },
        { text: 'Holz gegen Gold? Gern, aber du hast gerade weniger als 10 Holz. Schlag erst ein paar Bäume im Wald.' },
      ],
      options: [
        { text: 'Abgemacht: 10 Holz für 5 Gold.', next: 'holz_tausch_ok', when: { res: { holz: 10 } }, effects: [{ action: 'barter', give: { holz: 10 }, get: { gold: 5 } }] },
        { text: 'Wie sammle ich Holz?', next: 'tips_wood' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    holz_tausch_ok: {
      text: 'Guter Tausch. Dein Holz ist fest und trocken. Komm wieder, wenn du mehr hast.',
      options: [
        { text: 'Noch einmal tauschen.', next: 'holz_tausch' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    bogen_robin: {
      text: [
        { when: { upg: 'bogen' }, text: 'Mit deinem Langbogen triffst du schon weit. Übe an Krähen, die sind schnell. Das schult das Auge.' },
        { text: 'Du bist schon ein guter Schütze. Mit meinem Langbogen fliegen die Pfeile schneller und weiter. Für dich mache ich einen guten Preis, aber keinen geschenkten.' },
      ],
      options: [
        { text: 'Zeig mir den Langbogen.', next: 'trade_open', tag: 'Handel' },
        { text: 'Wie jage ich mit dem Bogen?', next: 'tips_bow' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    elemente: {
      text: [
        { when: { figure: 'magiceric' }, text: 'Für die vier Elemente habe ich keine Ware. Aber ich höre, im Wald steht eine schwarze Hütte. Vielleicht weißt du mehr darüber als ich.' },
        { when: { figure: 'christinefee' }, text: 'Für die vier Elemente habe ich keine Ware. Aber ein weißer Wolf soll im Wald umgehen. Er spricht, sagt man, mit denen, die nicht schießen.' },
        { text: 'Für die vier Elemente habe ich keine Ware. Aber beim Ordenshaus, nahe beim Hüter des Lichts, soll man mehr über solche Dinge erfahren.' },
      ],
      options: [
        { text: 'Was ist das Ordenshaus?', next: 'rumor_orden' },
        { text: 'Lass uns handeln.', next: 'trade_menu' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    wasser_simon: {
      text: 'Über das Wasser weiß ich wenig. Der Fluss fließt am Waldrand vorbei, dort trinken die Rehe am Abend. Gute Zeit für die Jagd.',
      options: [
        { text: 'Wie jage ich mit dem Bogen?', next: 'tips_bow' },
        { text: 'Zurück.', next: 'greet_repeat' },
      ],
    },

    // ---------- Abschied ----------
    bye: {
      route: [
        { when: { unlocked: 'station' }, goto: 'bye_ship' },
        { when: 'heardAntike', goto: 'bye_antike' },
        { goto: 'bye_normal' },
      ],
    },

    bye_normal: {
      text: [
        { when: { figure: 'robinhood' }, text: 'Geh mit ruhiger Hand, Jäger. Und bring mir Felle mit.' },
        { when: { figure: 'magice' }, text: 'Mach es gut, {figur}. Und zaubere mir nicht die Ware weg.' },
        { when: { figure: 'holyc' }, text: 'Geh in Frieden, {figur}. Mein Stand bleibt offen.' },
        { text: 'Mach es gut. Komm wieder, wenn du etwas zu tauschen hast.' },
      ],
      options: [
        { text: 'Auf Wiedersehen.', close: true },
        { text: 'Noch eine Frage.', next: 'greet_repeat' },
      ],
    },

    bye_antike: {
      text: 'Mach es gut. Und wenn du eines Tages in Antike bist, grüß den Händler am Forum von mir.',
      options: [
        { text: 'Auf Wiedersehen.', close: true },
        { text: 'Noch eine Frage.', next: 'greet_repeat' },
      ],
    },

    bye_ship: {
      text: [
        { when: { visited: 'station' }, text: 'Willkommen zurück auf der Erde. Erzähl mir beim nächsten Mal, was du in Antike gesehen hast.' },
        { text: 'Das Raumschiff ist startklar. Gute Reise, und komm heil zurück.' },
      ],
      options: [
        { text: 'Auf Wiedersehen.', close: true },
        { text: 'Noch eine Frage.', next: 'greet_repeat' },
      ],
    },
  },
};

export default traderTree;
