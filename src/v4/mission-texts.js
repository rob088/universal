// V4 · Texte für Auftrag und Wahl (nur Deutsch). PLATZHALTER: werden durch die Texte des Dialog-Pakets (Shiva) ersetzt.
export const MISSION = {
  done: 'Auftrag erfüllt: gehandelt, Holz gesammelt und Trainingspfeil geschossen.',
  stepTrade: 'Schritt erledigt: mit dem Händler gehandelt.',
  stepHolz: 'Schritt erledigt: Holz gesammelt.',
  stepArrow: 'Schritt erledigt: Trainingspfeil geschossen.',
  title: 'Wohin geht dein Weg?',
  lead: 'Du hast gehandelt, Holz gesammelt und einen Trainingspfeil geschossen. Jetzt kannst du wählen.',
  erde: { key: 'A', title: 'Auf der Erde bleiben', text: 'Im Nordwesten wartet ein geheimer Orden. Die Karte zeigt dir den Weg.' },
  antike: { key: 'B', title: 'In die Antike gehen', text: 'Dieselbe Welt, in der Sonne der alten Zeit: Tempel, Säulen und Olivenbäume.' },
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
// V5 · Erde: drei Schritte vor dem Wandel. Der V4-Auftrag „Ein Tier erlegen“ (v4_jagd) wird durch Holz und Trainingspfeil ersetzt.
export const ERDE_SCHRITTE = [
  { id: 'v4_handel', titel: 'Mit dem Händler handeln', text: 'Handle einmal mit dem Händler im Dorf.', bedingung: { path: { 'm.trade': 1 } }, erledigt: 'Handel im Dorf', welt: 'erde' },
  { id: 'v5_holz', titel: 'Holz sammeln', text: 'Fälle einen Baum oder sammle Holz im Wald.', bedingung: { path: { 'm.holz': 1 } }, erledigt: 'Holz gesammelt', welt: 'erde' },
  { id: 'v5_pfeil', titel: 'Trainingspfeil schießen', text: 'Schieße einen Pfeil zum Training. Ein Treffer ist nicht nötig.', bedingung: { path: { 'm.hit': 1 } }, erledigt: 'Trainingspfeil geschossen', welt: 'erde' },
];
export const v4Quests = (welt) => welt === 'antike'
  // V5: dazu die Aufträge der Überfahrt und der Agora (v5_*, welt antike)
  ? [{ id: 'sammeln', titel: 'Oliven sammeln', text: 'Pflücke 5 Oliven von den Olivenbäumen.', bedingung: { total: { oliven: 5 } }, erledigt: 'Oliven gesammelt', welt: 'antike' }, ...questsFor('antike').filter((q) => /^v5_/.test(q.id))]
  : [...ERDE_SCHRITTE, ...questsFor(welt).filter((q) => q.id !== 'v4_handel' && q.id !== 'v4_jagd')];
