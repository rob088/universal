# Universal V6 · Architektur und Spielregeln (Stand 10.12.2026)

Interner Prototyp, Branch `v6`. Keine Veröffentlichung auf der Live-Seite (Robin, 10.12.2026). `main` bleibt bei `7f55485`.

## 1. Grundregel Team (Robin, 10.12.2026, 10:07)
- **Kein PvP.** Figuren kämpfen nie gegeneinander, nur gemeinsam gegen böse Monster.
- Bändigen trifft **nur Monster** (`figuren.json` → `team.ziele = ["monster"]`, `team.freundTreffer = false`).
  Verbündete (Figuren, Pferd, Adler, Katze) werden von der Physik übersprungen und vom Bändigen-Worker nie beschädigt.
- Elemente **ergänzen sich** im Teamkampf und heben sich nie auf: jeder Treffer zählt für sich. Keine Kombo-Werte (Robin, 10:16).
- Monster sind Platzhalter aus eigenen Grundformen (kein Blut). Echte Modelle nur aus CC0-Paketen, nicht aus QAL-Paketen.
- Test: `node tests/v6/team.test.mjs`.

## 2. Vier-Elemente-System
Daten: `src/v6/figuren.json` (Quelle der Wahrheit). Regeln: `src/v6/element-regeln.js` (reine Rechnung, läuft im Worker und lokal).
- Elemente: Erde, Wasser, Feuer, Luft (Wasser bestätigt 09:57).
- Zuordnung (final, Robin 09:57): Doris Erde+Wasser, Robin Hood Luft, Simon Luft+Feuer, Christine Fee/Magic Eric/Siva Erde Stufe 1, Maya alle vier über die Chakren.
- 3 Stufen (neutraler Standard). Stufe der übrigen Figuren steigt mit ihren offenen Chakren (Teilmenge in `src/dialog/chakras.js`).
- Maya: sieben Chakra-Knoten; vier schalten je ein Element frei (Wurzel→Erde, Sakral→Wasser, Solarplexus→Feuer, Herz→Luft), drei heben die Stufe (Hals→2, Stirn→3, Krone→Zustand aller Elemente). Konfig `mayaKnoten`.
- Steuerung (Hauptprozess): Q halten = Elementrad, darin 1–4 wählen (Waffentasten 1–3 bleiben außerhalb des Rads); G = wirken (Erde: heben, nochmal G werfen); H = Erdwand; V = alle Elemente (nur Maya, alle sieben offen, zeitlich begrenzt). Touch: Knöpfe „Element“ und „Wirken“.
- Ereignis `element:gebaendigt { figur, element, faehigkeit }` (Event-Vertrag ergänzt, nichts umbenannt).
- Sokrates, Kapitän und Katze bändigen nicht (`konfig.bendetNicht`).

## 3. Netcode-Grenze und Worker
- `src/net/protokoll.js`: typisierte Nachrichten `{ typ, tick, absender, daten }` (Rahmen aus Shivas Spec), Prüfung beim Senden und Empfangen.
- `src/net/kanal.js`: Stern um den Hauptprozess (nimmt alle Eingaben an). Desktop: drei Worker `welt`, `baendigen`, `physik`; Leichtmodus: ein `kombi`-Worker; ohne Worker oder `?worker=0`: gleiche Logik lokal.
- Worker-Bündel: `./build.sh` → `js/*-worker.js`.
- Im Angriff (`kit.v6kampf`, 3 s): Nebenfiguren animieren mit halber Bildrate, Tiere nur im engeren Kreis (Welt-Worker-LOD), Konturen nur an der Spielfigur.

## 4. Weltwahl und Figurwahl
- Start: „Normale Welt“ (Erde) oder „Antike Welt“ (sonnige Mittelmeer-Antike mit Olivenernte aus V3.2). Nur der Schauplatz wechselt; Figur, Elemente und Fortschritt bleiben. Gespeichert unter `universal-welt-1`, erneut wählbar über den Knopf „Welt“.
- Danach Figurwahl: Karten mit Name, Element-Zeichen und Rollenzeile (leer = nicht entschieden, wird nicht gezeigt). Tippen → drehende 3D-Vorschau (Desktop Quaternius, Leichtmodus KayKit), „Mit dieser Figur starten“.
- Startkarten (`karten.liste`): Doris, Robin Hood, Simon, Christine Fee, Magic Eric, Maya; Siva `waehlbar:false`; Simon wählbar per Schalter. Namen final.
- Modelle sind Platzhalter bis zur Lieferung; Kandidaten mit Quelle je Figur im Feld `kandidat`.

## 5. Team-Sprachchat (geplant, `voice.enabled = false`)
- Push-to-talk: Mikrofon (getUserMedia) nur, solange die Taste/der Knopf gehalten wird. Taste aus der Konfig; **S ist durch WASD belegt** und bleibt Bewegung, PTT liegt auf einer freien Taste (Konflikt gemeldet).
- Audio geht Peer-to-Peer per WebRTC direkt an die Freunde derselben Instanz (Mesh bis etwa 4 Teilnehmer; darüber später ein SFU-Sprachserver). Der Spiel-/Weltserver trägt kein Audio.
- **Signalisierung (offer/answer/ICE) läuft über den eigenen Netcode-Kanal des Spiels** (dieselbe Instanz-Verbindung wie der Mehrspieler) als Nachrichtentypen im Schema von `src/net`. Kein eigener Signalisierungsdienst.
- STUN/TURN: nötig für NAT; Anbieter offen, Robin entscheidet. Nichts angebunden.
- Mikrofon-Erlaubnis: Web-App/PWA. Browser können die Erlaubnis nicht beim Herunterladen erteilen; die Abfrage erscheint beim ersten Gebrauch. Darum einmaliger Erklär-Bildschirm „Für den Team-Sprachchat braucht das Spiel dein Mikrofon“ mit Knopf, der getUserMedia einmal aufruft; Ergebnis wird gespeichert. Native Store-Apps wären ein eigener Schritt mit Robins OK.
- Datenschutz: Mikrofon nur beim Drücken, nur Freunde/Instanz, Stummschalten und Blockieren.

## 6. Spielstand (geplant)
- **Die Cloud ist die Quelle der Wahrheit**, der Google-Login ist der Schlüssel (nur Google, kein Apple; geplant Supabase in der EU-Region Frankfurt, nicht angebunden). Der lokale Stand ist nur Zwischenspeicher/Offline-Puffer, der bei Verbindung hochlädt; bei Konflikt gewinnt die Cloud (Auswahl PC/Handy per deutschem Dialog).
- `src/save`: ein versioniertes JSON `{ schema_version, revision, updated_at, parts }` mit Migration der alten Schlüssel, Warteschlange für offline, austauschbarer `SyncAdapter`. Nur der lokale Adapter; kein Anbieter, kein Backend, keine externen Adressen.

## 7. Offen (Robin entscheidet)
- Schadenswerte, Fähigkeitsnamen über Stufe 1, Monster-Modelle (nur CC0).
- Simon: wählbare Startkarte, eigenständig (`simon.waehlbar = true`, `simon.eigenstaendig = true`).
- Beziehungen (Robin, 10:18): Alle Figuren sind Freunde, reden frei miteinander oder laufen unabhängig herum. Es gibt keine feste Gruppe mehr.
- Einzige feste Bindung: Magic Eric und Christine Fee als Duo (`verbunden` in `figuren.json`, Liste `beziehungen.duo`). Gemeinsame Dialogzeilen nur aus Quellen oder von Robin.
- Magic Eric öffnet später den Geheimorden, einen späteren Aufbau- und Strategie-Modus. Nur Haken (`geheimorden:haken { aktiv }` nach dem Gespräch in seiner Hütte) und Schalter `konfig.geheimorden = false`, kein Modus.
- Geschichte (Shiva-Dialoge): Weichen-Knoten heißen jetzt `<hub>__freunde`; die Texte darin sind unverändert (sie nennen weiter drei Freunde, die mitfahren). Neue Texte für freie Beziehungen kommen von Shiva/Robin, nichts erfunden.
- Rolle von Magic Eric. Maya: Titel „Herrin der vier Elemente“ (Robin selbst), reist mit ihrer Katze. Modell-Lieferung 15:00 (bis dahin Platzhalter).
- Sprachchat-Anbieter (STUN/TURN), Anbindung des Spielstands an Supabase (EU Frankfurt, nur Google-Login) – noch nicht angebunden.

## 8. Hosting
- Hosting bleibt GitHub Pages (statisch): relative Pfade unter `/universal/`, kein Server-Code, Worker als statische Dateien in `js/`.
- Supabase (EU Frankfurt) nur für Google-Login und Cloud-Spielstand; ein künftiger Client wird vendort oder als statisches Modul hinter einem Konfig-Schalter geladen. Noch nicht angebunden. Kein Apple-Login.
- Deploy-Workflow unverändert; Branch `v6` wird nicht veröffentlicht.

## Freigaben (erteilt durch Robin, 10.12.2026 10:20)

- Supabase-Projekt V6, kostenlos, Frankfurt (eu-central-1): erteilt durch Robin, 10.12.2026 10:20. Spielstand-Adapter `src/save/supabase.js` hinter Schalter (`src/save/supabase.json`, `enabled: false`), Platzhalter für URL und öffentlichen Schlüssel, keine Geheimnisse im Repo.
- Google-OAuth-Client (nur Google, kein Apple): erteilt durch Robin, 10.12.2026 10:20.
- Vorschau-Repo `rob088/universal-v6-preview` mit noindex auf GitHub Pages: erteilt durch Robin, 10.12.2026 10:20. `rob088/universal` bleibt unberührt.

## Änderung 10.12.2026 (Robin): Simons Beiname und Reste der Dreier-Gruppe
- Simons früherer Beiname ist in Code, Daten, Dialogen und Karten gestrichen (Sprecher heißt nur „Simon“, Titel/Rolle leer, kein Ersatz). Die älteren HANDOVER-V5-Dateien nennen ihn noch als Verlauf; sie werden nicht ausgeliefert.
- Gestrichen ohne Ersatztext: „Wie geht es den Dreien?“ (Option samt Link), „Zu den Gefährten“ an vier Stellen, die Zeile über wartende Gefährten an Bord, die Winken-Zeile ohne Siva, die Gefährten-Regel in `v5.json`.
- Geblieben: Siva als Begleiterin, das Paar Magic Eric + Christine Fee. Die Sperre für beide Wendungen steht in `tests/blocked-lists.js` (`blockedPhrases`).
