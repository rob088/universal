// Dialogbaum: Händler am Forum in „Antike“. Seit Iteration 1 als Daten in src/dialogues/data/haendler-forum-antike.json.
// Diese Datei bleibt (kein Umzug), damit bestehende Importe in src/main.js unverändert weiterlaufen.
import tree from '../dialogues/data/haendler-forum-antike.json' with { type: 'json' };

export const forumTree = tree;
export default forumTree;
