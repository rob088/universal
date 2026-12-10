// Dialogbaum: weißer Wolf (Erde). Seit Iteration 1 als Daten in src/dialogues/data/wolf-wald.json (1:1 migriert).
// nonHostile gehört nicht ins Dialog-Schema; es bleibt hier am Objekt, damit sich nichts ändert (wird derzeit nicht gelesen).
import tree from '../dialogues/data/wolf-wald.json' with { type: 'json' };

export const wolfTree = { ...tree, nonHostile: true };
export default wolfTree;
