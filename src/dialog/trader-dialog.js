// Dialogbaum: Händler auf der Erde. Seit Iteration 1 als Daten in src/dialogues/data/haendler-erde.json (1:1 migriert).
// Diese Datei bleibt (kein Umzug), damit bestehende Importe in src/main.js unverändert weiterlaufen.
import tree from '../dialogues/data/haendler-erde.json' with { type: 'json' };

export const traderTree = tree;
export default traderTree;
