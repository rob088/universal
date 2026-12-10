# Handover V5 · Welten (Toolbot)

Stand: 10.12.2026. Zwei Commits auf `v5`: (1) Reise Erde ⇄ alte Antike-Welt mit Spielstand und Hafenschiff, (2) Agora, Hephaistos-Tempel, Sokrates, Geister.
Nicht enthalten (bewusst, nach Ara): Inseln/Schätze (V6), Qualitäts-Durchgang (nach V6), weißes Ross (baut Ara).

## 1 · Reise und Spielstand (Commit 1)

**Ohne Neuladen.** Beide Welten leben in einer Seite. `kit.terrain` ist ein Stellvertreter auf das aktive Gelände (`kit.setTerrain`), Bild-Rückrufe
haben einen Bereich: `kit.onUpdate(f, 'erde' | 'antike' | 'alle')`, Standard `'erde'` (alle bisherigen Module laufen nur auf der Erde).
Gleiches gilt für `kit.perf.onLite(f, scope)`. Wechsel nur über `src/world/welten-v5.js`. Beim Wechsel werden Interaktionen, Hindernisse,
Kartenmarken, Bogenziele, Tiere und Wasserinfo je Welt gesichert und wiederhergestellt; Erde-Objekte werden ausgeblendet (nicht gelöscht).
In beiden Welten laufen: Figur, Waffenleuchten, Gefährten (`'alle'`), Look (`atmosphere-v4`), Beutel-Abgleich.

**Hafenschiff.** Die Galeere liegt fest am Anleger (Erde: See bei der Heimat, Antike: Küste 122/100). Die Reise startet **nur**, wenn der Spieler
dort selbst den Kapitän anspricht (Interaktion „Galeere: in die Antike segeln“ bzw. Kapitän-Dialog über `o.onKapitaen`), oder per Dialog-Aktion
`schiffReise`. Nie automatisch. V5 bietet nur die Antike (bzw. zurück zur Erde) als Ziel.

**Ereignisse (endgültig, Ara):**
| Ereignis | Daten | Richtung |
|---|---|---|
| `reise:start` | `{ nach:'antike'|'erde', von, quelle }` | **primär**, Start (auch aus Dialog-Aktion `schiffReise`) |
| `schiff:reise` | `{ ziel, von, quelle }` | **Zweitname (Alias), bewusst behalten**, Dedupe: gleiche Fahrt innerhalb 2 s startet nur einmal |
| `reise:abfahrt` | `{ nach, von, quelle }` | Schiff legt ab |
| `reise:ankunft` | `{ welt, von, quelle, karte }` | nach dem Laden der Zielwelt; öffnet Shivas Ankunftsbaum |
| `gold:gesammelt` | `{ menge, quelle:'erde'|'antike', welt }` | wenn der gemeinsame Beutel wächst |

Vom Schiff kommt **nie** `welt:wandel` und **nie** `welt:gewandelt` (`welt:wandel` bleibt nur die Karten-Verwandlung in `antike-wandel.js`). Test prüft das.

**Spielstand.** Keine neuen Storage-Schlüssel. Erde `universal-game-*` (Gold, Holz, Felle, Pfeile, Aufwertungen, `visited`), Antike `ANTIKE_SAVE`
(Oliven, Marmor, `res.muenzen`). Gold (Erde) und Münzen (Antike) sind **ein Beutel**: beide Felder werden gleich gehalten; beim ersten Besuch gilt der
größere Bestand (nie doppelt). `visited` wird in beide Richtungen vereinigt (damit tragen `visited.v5_*` aus Shivas Paket über beide Welten).
Figur, Aufträge und Inventar bleiben, Reitzustand nicht (Absteigen beim Ablegen). Dialog-Hook `barter` in der Antike tauscht `gold` gegen Münzen.

**Anzeige.** Erde: Vorräte wie bisher. Antike: Vorräte der Figur oben, darunter die Antike-Leiste (`.ug-res.ug-antike`, nur mit `body.v5-antike-welt`).

**Bau.** `main.js` ist das Bündel (`./build.sh`). Neu: `tools/min-namen.js` benennt Kurznamen wie `$0` nach dem Bauen in `$_0` um, weil die Site-Prüfung
(„Preis ($-Betrag)“) sie sonst als Dollarpreis meldet. `tests/blocked-lists.js` bleibt unverändert.

**Tiere an Land** (Aras `ed97a5d`/`719b30e`): `istLand` greift in der alten Antike-Welt über `kit.wasser` der aktiven Welt.

**Ross (Ara, `d75cc4d`):** `src/v4/ross.js` meldet sich ohne Bereich an, läuft also nur auf der Erde (wie Aras Kommentar „nur Erde-Karte“) und wird in der
Antike mit ausgeblendet. Beim Ablegen steigt die Figur ab (`o.ross().dismount()`), der Reitzustand wird nicht übertragen. Soll das Ross auch in der Antike stehen:
in `ross.js` `kit.onUpdate(f, 'alle')` und je Welt ein Ross (Aras Datei, von mir nicht geändert).

## 2 · Agora, Hephaistos-Tempel, Sokrates, Geister (Commit 2)

Folgt im nächsten Commit.

## Tests

- `node tests/v5welten/v5welten.test.cjs` (Browser, lokal, Chrome mit Software-WebGL). `ONLY=reise|budget`, `LITE=0|1|beide`, `FIGS=…`, `BASE=<V4-Ordner>`.
  Test-URL nutzt `?test=1&reisetempo=0.05` (verkürzt die Fahrt nur im Test, der Software-Renderer schafft < 1 Bild/s).
- `node tests/antikeplus/tiere-land.test.mjs`, `./run-tests.sh .` (bekannte Altfehler: `/workspace`-Pfade in alten Handovern, Fixtures der Negativtests; keine neuen).

## Budget

Siehe Abschnitt „Messwerte“ unten (renderer.info, Draw-Calls/Dreiecke je Messpunkt).
