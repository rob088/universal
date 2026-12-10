// Dialogbaum: Magic Eric in der Orden-Hütte (Erde). Seit Iteration 1 als Daten in src/dialogues/data/eric-huette.json (1:1 migriert).
// Diese Datei bleibt (kein Umzug), damit bestehende Importe in src/main.js unverändert weiterlaufen.
import tree from '../dialogues/data/eric-huette.json' with { type: 'json' };

export const ericHutTree = tree;
export default ericHutTree;
