# HANDOVER · V4-Look (Licht, Nebel, Farbstimmung) – Toolbot

Stand: lokal auf Branch `v4-look` (von `origin/iter1`, Commit c14fbd7). Nichts gepusht, nichts deployt. Basis: `origin/v4-preview` existiert nicht auf dem Remote, darum `origin/iter1`.

## Vorgabe „netto 0“
Der Look erzeugt **keine** zusätzlichen Draw-Calls und **keine** zusätzlichen Dreiecke: keine Bergketten-Meshes, keine Partikel, kein zweiter Himmel, keine Post-Processing-Passes, keine neuen Schatten-Passes (Schatten-Ausdehnung unverändert).
Was er tut:
1. **Himmel:** das vorhandene Himmels-Mesh (`env.sky`) behält seine Geometrie, nur das Material wird getauscht (Verlauf, Sonne mit Hof, Dunstband, Wolken, drei Bergsilhouetten **im Shader**). Der Himmel wird jetzt zuletzt gezeichnet (renderOrder 10000, Tiefe am Fernplan) → verdeckte Pixel entfallen, spart Füllrate.
2. **Nebel:** `FogExp2` statt linearem Nebel (weiche Tiefenstaffelung), Nebelfarbe = Horizontfarbe.
3. **Licht:** Sonne/Hemisphäre-Farben und -Stärken, ein schattenloses kühles Gegenlicht (nur Voll-Modus; das einzige neue Objekt, kein Draw-Call), Schattenkarte 2048 statt 1024 (nur Voll, gleiche Objekte).
4. **Tonemapping:** vorhandenes ACES, nur Belichtung je Stimmung.
5. **Farbgrading/Randabdunklung:** zwei CSS-Ebenen (`#v4look-vignette`, `#v4look-grade`, z-index 1, `pointer-events:none`) – keine GL-Aufrufe. Im Leichtmodus nur die Randabdunklung.
Stimmungen: Welt `antike` (Standard `tag`) und `nordisch` = Erde (Standard `morgen`), je `morgen | tag | abend`. Wechsel zur Laufzeit: `look.setZeit('abend', 2)` (Sekunden = weiche Überblendung). Zum Ausprobieren `?tageszeit=morgen|tag|abend`. Wird nirgends gespeichert (keine neuen Storage-Schlüssel). Event bei Wechsel: `look:zeit` `{ zeit }` über `kit.events`.
Leicht/Mobil: Himmel ohne Wolken und Berge, kein Gegenlicht, kein Grading (nur Randabdunklung), Nebel 25 % dichter. Umschalten zur Laufzeit (Auto-Lite) wird über `kit.perf.onLite` abgefangen.

## Dateien
- NEU `src/world/atmosphere-v4.js` (einziges Modul; Export `applyLookV4(kit, { preset, zeit })`, `MOODS`)
- NEU `tests/v4look/v4look.test.cjs`
- NEU `HANDOVER-V4-LOOK.md`, `main-js-v4look.patch`, `shots/`
- Nicht geändert: `src/main.js`, `src/dialog/**`, `src/dialogues/**`, `src/ui/**`, `src/orden/**`, Save-Formate.

## Integration für Ara (src/main.js, 3 Zeilen; Patch: `main-js-v4look.patch`, in Scratch-Kopie `/workspace/v4look-scratch` gebaut und geprüft)
```js
// bei den Imports:
import { applyLookV4 } from './world/atmosphere-v4.js';
// direkt nach „CQ.lite = Q.lite;“ (nach createGameKit):
const v4look = params.get('look') === '0' ? null : applyLookV4(kit, { preset: WORLD === 'antike' ? 'antike' : 'nordisch' });
if (params.has('test')) window.__uv4look = v4look;
```
Wichtig: **`applyAtmosphere` aus `src/v4/atmosphere.js` (Aras v33-Kopie) nicht zusätzlich aufrufen** – beide setzen Himmel/Nebel/Licht, und die v33-Variante legt 3 Berg-Meshes + 1 Partikel-Draw-Call an (zusammen ≥ 4 Draw-Calls). Statt dessen den Aufruf durch `applyLookV4` ersetzen. Danach `./build.sh`. Falls `v4/hud.js` eigene Vignette/Grading nutzt: IDs hier `v4look-*`, kollidieren nicht mit `v33-*`; doppelte Randabdunklung ggf. in `hud.js` weglassen.
Die Aufrufreihenfolge ist egal, solange `applyLookV4` nach `createGameKit` läuft. `sw.js`-Cache-Version wie üblich erhöhen (neues Modul im Bundle).

## Tests
`node tests/v4look/v4look.test.cjs` (ONLY=desktop,erde,lite,tablet,mobil,basis; benötigt playwright-core und Chrome; startet eigenen Server). Ergebnisse siehe Bericht / `shots/report-*.json`.
