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

`src/world/agora-v5.js`, gebaut beim ersten Betreten der Antike. Westseite der Stadt: Agora (−46/2) mit Stoa, Hephaistos-Tempel auf einem begehbaren Hügel
(−76/−2, Stufenbau 6 × 13 Säulen, Lite 4 × 7), Sokrates und Rollenwahl-Stele auf der Agora, zwei Geister (Stoa, Tempelspitze). Alles prozedural.
Draw-Calls: Stein 1, Sokrates + Stele 1, Geister 2; gezeichnet nur im Umkreis (60 m, Lite 42 m), daher an den Messpunkten kaum Mehrkosten.
Hügel: über `terrain.setOverlay` verkettet mit der Stadt-Überlagerung (neu: `getOverlay()` in `antike-terrain.js`).

| Ereignis | Daten | Auslöser |
|---|---|---|
| `tempel:oben` | `{ ort:'hephaistos' }` | Spieler steht oben auf dem Stufenbau (einmal je Hinaufsteigen) |
| `geist:begegnet` | `{ id:'geist_tempel'|'geist_stoa' }` | erstes Ansprechen des Geists |
| `rolle:gewaehlt` | `{ rolle, quelle:'dialog' }` | nur weitergereicht: Dialog-Aktion `quest { id:'v5_rolle_<rolle>', status:'aktiv' }` |
| `gold:gesammelt` | `{ menge, quelle:'antike' }` | Goldgabe des Geists (Dialog-Aktion `barter`) |

Dialog-IDs (von Shiva vorgeschlagen, Bestätigung mit seinem Handover): `v5-sokrates`, `v5-geist-tempel`, `v5-geist-stoa`, `v5-rolle-agora`.
Geöffnet über `getTree(id)` aus `src/dialogues`. Fehlt ein Baum (Shivas Paket noch nicht in `v5`), zeigt die Interaktion einen kurzen Platzhalter-Hinweis.
Nichts in `src/dialog**`, `src/dialogues**`, `src/ui**` geändert; `character-select.json` nicht angefasst.
Außerdem in Commit 2 (kleine Fehler aus Commit 1): Antike-Leiste zeigt den gemeinsamen Beutel sofort beim ersten Betreten (vorher 0 bis zur ersten Änderung),
und sie sitzt unter Vorräten **und** Aufgabenliste der Erde (`.uhud-quests`, Aras Erde-Auftrag), statt sie zu überdecken.
Test: `ONLY=agora node tests/v5welten/v5welten.test.cjs` (Hügel begehbar, `tempel:oben`, `geist:begegnet` je einmal, `rolle:gewaehlt` aus der Dialog-Aktion,
Goldgabe → `gold:gesammelt`, Antike-Leiste, Agora nach der Rückfahrt weg, 0 Konsolenfehler).

## Tests

- `node tests/v5welten/v5welten.test.cjs` (Browser, lokal, Chrome mit Software-WebGL). `ONLY=reise|budget`, `LITE=0|1|beide`, `FIGS=…`, `BASE=<V4-Ordner>`.
  Test-URL nutzt `?test=1&reisetempo=0.05` (verkürzt die Fahrt nur im Test, der Software-Renderer schafft < 1 Bild/s).
- `node tests/antikeplus/tiere-land.test.mjs`, `./run-tests.sh .` (bekannte Altfehler: `/workspace`-Pfade in alten Handovern, Fixtures der Negativtests; keine neuen).

## Budget (renderer.info, Draw-Calls / Dreiecke, Chrome Software-WebGL, 10.12.2026)

Erde gegen V4 `9baca45` (Figur robinhood; siva gleich im Verlauf):
| Messpunkt | Desktop V4 → V5 | Lite V4 → V5 |
|---|---|---|
| Dorf (0,34) | 91 / 377 883 → 92 / 378 971 | 62 / 115 092 → 63 / 116 180 |
| Aussicht, Landeplatz, Wald, Jagd | gleich (75/352 551, 86/373 647, 73/366 391, 66/385 767) | gleich (48/103 830, 44/111 780, 52/161 274, 47/133 914) |
| Dorf nach Rück-Fahrt | 92 / 378 971 (wie vor der Fahrt) | 63 / 116 180 (wie vor der Fahrt) |

Das +1 Draw-Call / +1 088 Dreiecke am Dorf kommt vom weißen Ross (Aras `d75cc4d`), nicht aus diesen Commits: gegen `d75cc4d` als Basis
sind alle Erde-Messpunkte gleich (Desktop Dorf 92 / 378 971 → 92 / 378 971). Galeere am Anleger: 1 Draw-Call, 1 294 Dreiecke (Lite 771), nur im Umkreis von 40 m (Lite 30 m).

Alte Antike-Welt (V4 hatte sie nicht; Commit 1 und Commit 2 an den alten Punkten gleich, die Agora wird dort nicht gezeichnet):
| Messpunkt | Desktop | Lite |
|---|---|---|
| Landeplatz / Forum / Tempel | 46/123 381 · 45/123 285 · 25/121 412 | 42/59 401 · 34/59 161 · 22/58 777 |
| Hain / Küste / Hafen | 22/100 496 · 20/88 535 · 21/89 877 | 20/56 941 · 18/52 572 · 19/53 375 |
| Agora (−30,2) Blick zum Hephaistos-Tempel (neu) | 28 / 121 460 | 25 / 59 437 |

Agora selbst: 4 Draw-Calls, 3 288 Dreiecke (Lite 1 308). 0 Konsolenfehler in allen Läufen.
