# Kartenformat V12 (austauschbar)

Die Stadt wird aus einer JSON-Datei gebaut. Standard: `heidelberg-platzhalter.json`, komplett im Code erzeugt
(`tools/v12-karte-erzeugen.mjs`), schematisch, **keine echten Kartendaten**. Die Lizenz für echte Kartendaten ist offen
und muss mit Robin geklärt werden, bevor eine echte Karte eingesetzt wird.

Eigene Karte laden: `v12/index.html?szene=stadt&karte=./karten/<datei>.json` (nur lokale Pfade, kein fremder Server).

```json
{
  "format": "universal-karte", "version": 1, "name": "…", "groesse": [Breite, Tiefe], "spawn": [x, z],
  "strassen":   [{ "von": [x, z], "bis": [x, z], "breite": 8, "name": "…" }],
  "wasser":     [{ "x": 0, "z": 0, "b": 100, "t": 20 }],
  "gruen":      [{ "x": 0, "z": 0, "b": 20, "t": 20 }],
  "gebaeude":   [{ "x": 0, "z": 0, "b": 8, "t": 8, "h": 12, "farbe": 15325364, "dach": "spitz" }],
  "wahrzeichen":[{ "typ": "burg", "x": 0, "z": 0, "drehung": 0, "name": "…" }]
}
```
`dach`: `spitz` oder `flach`. `typ`: `burg`, `bruecke`, `kirche`, `turm` oder `platz`.
Einheiten: Meter, x = Osten, z = Süden. Gebäude bekommen automatisch drei LOD-Stufen.
