# Verdrahtung Bewohner (AP1.1) → Shivas Bäume · Vorschlag für Ara

Gilt **nach** Toolbots Integrations-Diff aus `HANDOVER-AP11.md` (`const bewohner = createAntikeNpcs(...)` im Antike-Block von `src/main.js`).
Kein `.patch`, weil der AP1.1-Stand noch nicht in der Basis ist. Zwei Zeilen:

```js
import { wireBewohner } from './dialogues/index.js';
// … direkt nach: const bewohner = createAntikeNpcs({ kit, getCity: () => game.city });
wireBewohner(bewohner, dialog);   // = bewohner.setOnTalk((n) => { dialog.close(); dialog.setTree(getTree(n.treeId)); dialog.open(); })
```

treeIds (müssen gleich bleiben): `bewohner-gelehrte-antike`, `bewohner-waechter-antike`.
Geprüft im lokalen Bau `vorschau/mit-ap11/_site` (`shiva-tools/build-vorschau-ap11.sh`).
