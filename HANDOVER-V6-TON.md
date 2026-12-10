# Übergabe Shiva · V6 Ton-Durchgang

Stand 10.12.2026 (Europe/Berlin). Branch `v6-ton-rebased`, Basis `v5-story` @ `5ab43c2`. **Nur lokal, nichts gepusht, nichts gemergt.** Nicht angefasst: `src/main.js`, Bundle `main.js`, `/workspace/universal-earth-repo`. Keine neuen Figuren, Aufträge, Speicherschlüssel; Knoten-IDs und Ereignisnamen unverändert.

## Was geändert ist
Nur Wortlaut (Feld `text` der Knoten und einzelne Antworttexte) in 13 Dialog-Dateien unter `src/dialogues/data/`: `v5-ankunft-antike`, `v5-ankunft-erde`, `v5-kapitaen-antike`, `v5-kapitaen-erde`, `v5-ueberfahrt-antike`, `v5-ueberfahrt-erde`, `v5-geist-stoa`, `v5-geist-tempel`, `v5-sokrates`, `v5-rolle-agora`, `v5-ross`, `v5-schatz-insel_1`, `v5-schatz-insel_2`.
Ton: wärmer, bildhafter, du-Form, Sprecherstimmen wie bisher (Doris spürt Wind/Wasser, Robin Hood Auge/Bogen, Christine Fee Tee/Licht/Heilung, Siva Handel, Simon Wasser/Strömung). Längster Knotentext 180 Zeichen (Grenze 200).
Prüfung: Struktur (alles außer `text`) aller 13 Dateien ist identisch zu `5ab43c2` (0 Abweichungen).

## Konflikte mit `7723a6e` (Simon/Gefährten-Regel gewinnt immer)
Der ältere Simon-Umbau aus `2116aab` wurde **nicht** übernommen. Für alle sechs Dateien gilt: Struktur, Weichen, Gefährten-Liste (Doris, Robin Hood, Christine Fee, Siva minus Spielfigur), Simon „Freund des Wassers“ immer dabei, nicht in der Liste, entfällt bei Spielfigur Simon, Knoten `simon_kai`/`simon_heim` und der Drei-Schritte-Text aus `5ab43c2` bleiben. Aus `2116aab` kamen nur Wortlaut-Verbesserungen für Knoten, deren Text seit `5206d1f` unverändert war.
| Datei | Lösung |
|---|---|
| v5-ankunft-antike | Struktur von `5ab43c2`; Wortlaut: `plan`, `ende` |
| v5-ankunft-erde | Struktur von `5ab43c2`; Wortlaut: `an_land` |
| v5-kapitaen-antike | Struktur von `5ab43c2`; Wortlaut: `hub`, `heim_frage` |
| v5-kapitaen-erde | Struktur von `5ab43c2` (drei Schritte bleiben); Wortlaut: `meer_vor`, `begruessung`, `nebel`, `zurueck`, `ablegen_frage` |
| v5-ueberfahrt-antike | Struktur von `5ab43c2`; Wortlaut der Gefährten-, Nebel- und Wunsch-Knoten, Antwort „Ich helfe dir suchen.“ |
| v5-ueberfahrt-erde | Struktur von `5ab43c2`; Wortlaut: `ablegen`, `nebel`, `anlegen` |

## Bewusst nicht übernommen (aus `2116aab`)
Neue Verzweigungen und Dialog-Flags (`versprechen_*`, `eigener_weg`, `mut_im_nebel`, `sok_antwort_*`, `stoa_respekt`, `tempel_respekt`, `simon_wasser_gehoert`), neue Knoten (`versprechen`, `nebel_echo`, `echo_*`, `gruss`, `lore`, `erst_*` bei Sokrates), die dazugehörigen Testblöcke. Das ist Inhalt, kein Ton. Die Sokrates-Rollenweichen und die Texte zu den Inseln („Truhen im Sand“) ebenfalls nicht. Wenn Robin das will: `git show 2116aab` enthält alles.

## Tests (10.12.2026)
- `node shiva-tools/v5-story.test.mjs`: **282 OK / 0 FEHL**
- `node shiva-tools/check-dialogues.mjs`: **27 Dateien, 27 ohne Fehler · 0 Fehler · 5 Warnungen** (die 5 alten Erde-Warnungen wie in `5ab43c2`)
- `node shiva-tools/v4-pfade.test.mjs`: **15 OK / 0 FEHL**
- `bash scripts/check.sh`: **alle Prüfungen bestanden**
- Testerwartungen nicht geändert.
- Sperrlisten-Scan (rg, ohne Groß/Klein) über alle Dateien in `src/dialogues/data/`: 0 Treffer. Die Begriffe stehen nur in `tests/blocked-lists.js` (nicht ausgeliefert), hier bewusst nicht ausgeschrieben. Kein `insel:ankunft`. Ereignisse unverändert (`reise:start {nach, von, quelle:'dialog'}`, `reise:ankunft {welt}`, `schatz:gefunden {insel,id,menge}`).

## Offen
- Inseltexte warten, bis die Inseln existieren (V6).
- Fluggerät: in V6 vollständig entfernt (Robin, 10.12.2026).
- Sokrates: bleibt kleine historische Figur an der Agora, kein Gefährte (Robin hat bestätigt). Rollen-/Flag-Verzweigungen offen, Robin entscheidet.
- E4-Kennung: Robin hat entschieden, sie fällt in V6 komplett weg. Keine weitere Figur. Nicht in den Spieldaten.
- Kapitän: bleibt namenlos.
