# Offene Platzhalter (Dialoge/UI, Shiva) · Iteration 1

Regel aus dem Lead-Paket (3.1): In `data/*.json` stehen **keine** Platzhalter-Marker nur fertige, neutrale deutsche Texte.
Alles, was eine Entscheidung von Robin braucht, steht deshalb **hier** und in `offen/` (wird nicht geladen, nicht gebündelt).

| Marker | Entscheidung | Wo es wirkt | Stand im Spiel bis dahin |
|---|---|---|---|
| [OFFEN: E2 Chakra-Zuordnung] | Welche Chakren öffnen sich wo (Solarplexus, Herz, Hals, Stirn, Krone), je Figur | `src/dialog/chakras.js` (unverändert), `data/shrines.json` | Schrein sagt freundlich „… erwacht an einem anderen Ort“ statt technischem Grund |
| [OFFEN: E2 Chakra-Design] | Aussehen der Chakra-Leiste (Farben, Symbole, Ort am Bildschirm) | `src/ui/chakra-hud.js` | 7 neutrale Punkte in den Farben aus `chakras.js` |
| [OFFEN: E2b Chakra-Boni] | Zahlenwerte und ob sie wirken | `chakras.js` | nur Daten, nicht angezeigt, nicht angewendet |
| [OFFEN: Siva Elemente/Chakren] | Elemente und Chakren der Figur `siva` (Look ist entschieden: schwarzes Business-Hemd, schwarze Hose) | `chakras.js` (kein Eintrag `siva`) | Schrein: „hält für dich noch nichts bereit“ |
| [OFFEN: V4 Start-Holz] | Robin: „500 Bäume“ – gemeint 500 Holz? | `data/v4.json` `start.holz` = 500 (Platzhalter) | Texte nennen keine Holzmenge („ein Vorrat Holz“) |
| [OFFEN: V4 Orden-Ort] | Geheimorden „im Norden“ | Marker `eric_hut` (Hütte bei x −122, z −96, laut Karte eher Nordwesten) | Text sagt „im Norden, tief im Wald“ |
| [OFFEN: V4 Schwert] | Schwert gibt es im Spiel nicht (Axt, Bogen ja) | `data/v4-mission-erde.json` `waren` | nur als Text erwähnt |
| [OFFEN: E3 Holy C. = Christine Fee?] (laut Robin 10.12.: ja, ID `christine`) | Name/ID `holyc` → `christine` | `data/haendler-erde.json` (Varianten `holyc` → `christine`) | Varianten auf `christine` umgestellt, kein Text nennt „Holy C.“ (auch kein `{figur}`); Figurwahl ohne `holyc` |
| [OFFEN: E4 Wikinger] | Name oder Streichung | `offen/altlast.json` (nicht migrierte Zweige inkl. Holz-Tausch-Knoten) | Zweige fehlen im JSON (Figur ist nicht wählbar, Spiel unverändert) |
| [OFFEN: E5 Antike-Bewohner] | Anzahl, Rollen | `data/bewohner-waechter-antike.json`, `data/bewohner-gelehrte-antike.json` | Ara-Vorschlag 2 Rollen ohne Eigennamen; bei anderer Entscheidung Dateien ändern/löschen |
| [OFFEN: E6 Waren der Antike] | Neue Waren („Öl“, „Tonwaren“ gibt es im Spiel nicht) | `data/haendler-forum-antike.json` | Dialog nennt nur Oliven, Marmor, Olivenkorb, Bronzemeißel; keine Zahlen im Text |
| [OFFEN: E7 Holz-Tausch Erde] | Verhältnis 10 Holz → 5 Gold | `offen/altlast.json` (hing nur am Wikinger-Zweig) | nicht erreichbar, wie in c14fbd7 |
| [OFFEN: E8 Gruß-Auftrag] | echter Auftrag oder nur Dialog | `offen/altlast.json` (`v4_antike_forum`) | V4 nur Antike: Gruß- und Rückweg-Knoten (Erde) ausgebaut |
| [OFFEN: E9 Folgeaufträge] | Aufträge nach „sammeln“ und „markt“ | `offen/quests-vorschlag.json` | nach beiden Aufträgen sagt der Händler „für heute alles erledigt“ |
| [OFFEN: Ordensblick] | Was die Ordensansicht bewirkt | Erde-Bäume (unverändert) | wie c14fbd7 |
| [OFFEN: Wikinger-Bonus] | Bonus/Element der Wikinger-Figur | `chakras.js` `FIGURE_ELEMENTS.wikinger` (unverändert) | ohne Wirkung |
| [OFFEN: Ersatznamen] | Ersatz für gesperrte Namen | nirgends verwendet | keine Personennamen außer freigegebenen |
| [OFFEN: Stärken der Figuren] | Zahlenwerte/Boni je Figur (E2b) | `data/character-select.json` `staerken` | nur Fakten aus `chakras.js` und Ausrüstung, keine Zahlen |
| [OFFEN: E1 Orden-Hütte Antike] | Hütte auch in der Antike? | kein Baum angelegt | Hütte nur auf der Erde |
| [OFFEN: V5 Namen] | Robin: Kapitän Jorin, Tessa, Bero, Mirel, Schiff Salzlerche freigeben? | `data/v5*.json`, `quests.json` | Vorschlag steht im Spiel-Datensatz; Namen lassen sich in `v5.json` und den Bäumen tauschen |
