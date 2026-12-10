// V4 · Texte für Auftrag und Wahl (nur Deutsch). PLATZHALTER: werden durch die Texte des Dialog-Pakets (Shiva) ersetzt.
export const MISSION = {
  done: 'Auftrag erfüllt: getauscht und getroffen.',
  title: 'Wohin geht dein Weg?',
  lead: 'Du hast gehandelt und gejagt. Jetzt kannst du wählen.',
  erde: { key: 'A', title: 'Auf der Erde bleiben', text: 'Im Nordwesten wartet ein geheimer Orden. Die Karte zeigt dir den Weg.' },
  antike: { key: 'B', title: 'In die Antike gehen', text: 'Dieselbe Welt, in der Sonne der alten Zeit: Tempel, Säulen und Olivenbäume.' },
  soonTag: 'kommt noch', soonText: 'Die Antike auf dieser Karte ist in Arbeit. Bis dahin bleibst du auf der Erde.', soonToast: 'Die Antike kommt noch. Bleib vorerst auf der Erde.',
  erdeToast: 'Der Orden im Nordwesten ist jetzt auf der Karte markiert. Folge dem Pfeil.',
  ordenFound: 'Du hast den Orden gefunden.',
  antikeToast: 'Die Welt wandelt sich: Antike, realistisch und sonnig. Sammle Oliven von den Bäumen.',
  olivePick: 'Oliven gepflückt',
  olivesDone: 'Genug Oliven gesammelt!',
  oliveEmpty: 'Dieser Baum ist leer. Später wachsen neue Oliven.',
};

// Aufträge der Auftragsliste: Daten von Shiva (quests.json); auf der gewandelten Karte gibt es noch keinen Marmorbruch und keinen Forum-Markt,
// darum zählt in der Antike nur das Sammeln der Oliven (wird ersetzt, sobald das Umgebungspaket Bruch und Forum liefert).
import { questsFor } from '../dialogues/index.js';
export const v4Quests = (welt) => welt === 'antike'
  ? [{ id: 'sammeln', titel: 'Oliven sammeln', text: 'Pflücke 5 Oliven von den Olivenbäumen.', bedingung: { total: { oliven: 5 } }, erledigt: 'Oliven gesammelt', welt: 'antike' }]
  : questsFor(welt);
