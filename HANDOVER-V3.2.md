# Übergabe V3.2 „Erde + Antike“ (Stand 10.12.2026, Prime → Ara)

Lokaler Zweig `v3-2` (nicht gepusht). Basis: `main` 4f34aee (V3.1, Feedback-Seite entfernt) + Zweig `antike` 313067b (Ara).
Banner „Prototyp V3.2 · interner Test“, SW-Cache `universal-v3-3`, noindex + robots unverändert, keine Feedback-Seite.

## Inhalt
- **Antike** (Ara, 313067b): eigene Welt, Stadt, Sammeln, Marktstand, Aufträge, Schreine, Reise `travelToAntike` / `travelToEarth`.
- **Fluggerät (in V6 entfernt) Erde** (V3.1): „Nach Antike fliegen“ (Knopf oder N) → nach dem Warp `window.travelToAntike()` → `travel.js`
  mit `skipFlight: true` (keine zweite Flug-Animation), dann Neustart in der Antike. Rückflug am Landeplatz der Antike.
- **Dialoge** (Shiva, `src/dialog/`): Erde-Händler `trader-dialog.js` (E öffnet Gespräch, „Ausrüstung ansehen“ öffnet den
  Händler-Bildschirm, Tausch 10 Holz → 5 Gold als Platzhalter), Forum-Händler, Wolf (`wolf-dialog.js`, „Westen“, neuer Abschied),
  Hütte (`eric-hut-dialog.js`), `chakras.js` (Zuordnung Platzhalter). CSS über `build.sh --loader:.css=text`.
- **Orden im Wald** (Toolbot, `src/orden/orden-wald.js`, unverändert): Hütte bei x −122 / z −96 (POI orden_hut −122,0/−95,2 r 9,
  orden_npc −124,5/−91,5, orden_wolf_stop −120,3/−88,2), Magic Eric ansprechbar, weißer Wolf im Jagdgebiet (Bogen bereit,
  Chance 0,12 je 5 s), `createOrdenHooks` mit `leadWolf` (Wolf führt nach „Ich werde hingehen.“ zur Hütte, Kartenmarker `eric_hut`).
  Ordensansicht = einfache Vogelperspektive (Kamera). Gelände: Lichtung über `createTerrain({ clearings })` mit derselben Form
  wie `hut.flatten` (flach bis 0,8 r, ausgeblendet bis 1,35 r, r 11); Wald-Bäume und Gras bleiben aus der Lichtung.
- Spielstände unverändert: Erde `universal-v2-save-2`, Antike `universal-v31-antike-save-1`, Welt `universal-welt`,
  Dialog-Flags `universal-dialog`, Chakren `uv3.chakras`. V3.1-Spielstände laden ohne Umbau.

## Tests (lokal)
`tests/playwright/v2.test.js` an V3.2 angepasst: Händler über das Gespräch, `travelToAntike` ist angehängt (Platzhalter-Weg mit
kurz abgehängtem Hook), Bogen-Treffer deterministisch (Bildschirmposition direkt vor dem Klick, Warten auf Treffer statt fester Zeit).
