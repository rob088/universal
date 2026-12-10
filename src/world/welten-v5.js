// V5 · Zwei Welten ohne Neuladen (Toolbot): Erde-Karte <-> alte Antike-Welt, Reise per Galeere mit Landung an der Küste.
// Beide Welten leben im selben Kit (ein Renderer, eine Szene, eine Figur). Die nicht aktive Welt wird ausgeblendet und pausiert:
//   - Gelände: kit.setTerrain() (kit.terrain ist ein Stellvertreter, Kamera/Steuerung/Karte/Bogen folgen)
//   - Bild-Rückrufe und Leicht-Umschaltung: je Welt (kit.onUpdate(f, 'erde'|'antike'|'alle'), kit.setWelt())
//   - Interaktionen, Kollisionen, Sperrgebiete, Kartenmarken/-gebiete/-bild, Bogenziele, Tiere, Wasserzustand: je Welt getauscht
// Spielstand: Figur, Gold, Holz, Felle, Pfeile, Ausrüstung, Aufträge und visited bleiben im Erde-Spielstand im Speicher (gleiches Objekt).
// visited wird beim Wechsel und bei quest:update mit dem eigenen Spielstand der Antike-Welt abgeglichen (beide Richtungen).
// Keine neuen localStorage-/sessionStorage-Schlüssel. Kein welt:wandel (das bleibt der Wandel der Erde-Karte).
//
// Ereignisse (kit.events):
//   hört:   'reise:start'  { nach:'antike'|'erde', von?, quelle? }     – startet die Fahrt (primär)
//           'schiff:reise' { ziel:'antike'|'erde', von?, quelle? }     – Zweitname (Kompatibilität), wird auf reise:start abgebildet; Dedupe
//   sendet: 'reise:start'  (nur wenn die Fahrt über den Alias oder die eigene Galeere ausgelöst wurde – damit hören alle auf EIN Ereignis)
//           'reise:abfahrt'  { nach, von, quelle }                     – Galeere legt ab (Figur an Bord)
//           'reise:wechsel'  { welt, von }                             – Weltwechsel im Nebel erledigt (Zielwelt aktiv, noch unterwegs)
//           'reise:ankunft'  { welt, von, quelle, karte }              – Ziel geladen, Figur steht am Anleger an Land
import * as THREE from 'three';
import { createAntikeTerrain } from '../tech/antike-terrain.js';
import { startAntike, ANTIKE_SAVE } from '../tech/antike.js';
import * as antikeHooks from '../tech/antike-hooks.js';
import { createDialog } from '../dialog/dialog.js';
import { forumTree } from '../dialog/forum-tree.js';
import * as chakras from '../dialog/chakras.js';
import { applyAntikeWandel, wasserInfo } from './antike-wandel.js';
import { createAntikePlaces } from './antike-places.js';
import { createAntikeNpcs } from './antike-npcs.js';
import { spawnHaendler } from './jagd-haendler.js';
import { buildGaleere, DECK } from './galeere.js';
import { createAgoraV5 } from './agora-v5.js';
import { getTree } from '../dialogues/index.js';

/** Anleger. land = Platz der Figur an Land, schiff = Liegeplatz (Mitte), aussen = Punkt draußen (Ab-/Anfahrt). Alle Punkte geprüft (tests/v5welten). */
export const HAFEN_V5 = {
  erde: { land: { x: 35, z: 29 }, schiff: { x: 51, z: 28, ry: Math.PI / 2 }, aussen: { x: 63, z: 25 }, blick: -Math.PI / 2, camYaw: Math.PI / 2, name: 'Anleger am See' },
  antike: { land: { x: 122, z: 100 }, schiff: { x: 137.5, z: 100, ry: Math.PI / 2 }, aussen: { x: 166, z: 100 }, blick: -Math.PI / 2, camYaw: Math.PI / 2, name: 'Hafen beim Landeplatz' },
};
export const WELTEN = ['erde', 'antike'];
const TEXT = {
  antike: { label: 'Galeere: in die Antike segeln', nebel: 'Überfahrt in die Antike …', ankunft: 'Die Küste der Antike.' },
  erde: { label: 'Galeere: zurück zur Erde segeln', nebel: 'Heimfahrt zur Erde …', ankunft: 'Wieder am See bei der Heimat.' },
};
const CSS = `.v5-reise{position:fixed;inset:0;z-index:18;pointer-events:none;opacity:0;transition:opacity .6s ease;background:radial-gradient(ellipse at 50% 55%,rgba(214,228,236,.92) 0,rgba(150,176,192,.97) 70%);display:flex;align-items:flex-end;justify-content:center}
.v5-reise.on{opacity:1}
.v5-reise .lb{margin-bottom:calc(env(safe-area-inset-bottom,0px) + 16vh);font:600 15px system-ui,-apple-system,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#2a3440;text-shadow:0 1px 6px rgba(255,255,255,.6)}
body.v5-antike-welt .ug-res.ug-antike{display:block}
body:not(.v5-antike-welt) .ug-res.ug-antike{display:none}`;
const other = (w) => (w === 'erde' ? 'antike' : 'erde');
const norm = (x) => (x === 'erde' || x === 'antike' ? x : null);

/**
 * @param {object} kit  Spiel-Kit der Erde (createGameKit)
 * @param {{ game:object, figure?:()=>string, companions?:object, setLook?:(preset:string)=>void, lookPreset?:()=>string,
 *   busy?:()=>boolean, wireBewohner?:Function, onKapitaen?:(nach:string, welt:string)=>boolean, sofort?:boolean }} o
 *   onKapitaen: Kapitän am Anleger angesprochen (z. B. Gesprächsbaum öffnen). Liefert false/fehlt -> Fahrt startet direkt.
 */
export function createWeltenV5(kit, o = {}) {
  const { scene, Q } = kit;
  const params = new URLSearchParams(location.search);
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  if (!document.getElementById('v5w-css')) { const st = document.createElement('style'); st.id = 'v5w-css'; st.textContent = CSS; document.head.appendChild(st); }
  const busy = () => !!((o.busy && o.busy()) || (ant.dialog && ant.dialog.isOpen));

  // ---------- Speicher je Welt (im Speicher, nichts in localStorage) ----------
  const S = { erde: null, antike: null };
  const capture = () => ({ items: kit.interact.items, colliders: kit.controller.colliders, blocked: kit.controller.blocked, markers: kit.map.markers, areas: kit.map.areas,
    img: kit.map.img, targets: kit.bow.targets, animals: kit.animals, wasser: kit.wasser, terrain: kit.activeTerrain });
  const fresh = () => ({ items: new Map(), colliders: [], blocked: [], markers: new Map(), areas: new Map(), img: null, targets: new Map(), animals: null, wasser: { ueberall: true, y: 0 }, terrain: null });
  function applyStore(st) {
    kit.interact.items = st.items; kit.interact.current = null; kit.controller.colliders = st.colliders; kit.controller.blocked = st.blocked;
    kit.map.markers = st.markers; kit.map.areas = st.areas; kit.bow.targets = st.targets; kit.animals = st.animals; kit.wasser = st.wasser;
    kit.setTerrain(st.terrain);
    if (!st.img) st.img = kit.map.renderImage(Q.lite ? 192 : 320);
    kit.map.img = st.img;
  }

  // ---------- Erde ausblenden / einblenden ----------
  const hidden = new Set();
  function keep(c) {
    if (c === ant.root || c === kit.player || c === kit.env.sky || c.name === 'waypoint' || (c.userData && c.userData.weltUebergreifend)) return true;
    if (c.isLight && !c.isPointLight && !c.isSpotLight) return true;
    const cp = o.companions; if (cp && ((cp.horse && cp.horse.group === c) || (cp.eagle && cp.eagle.group === c))) return true;
    for (const l of scene.children) if (l.isDirectionalLight && l.target === c) return true;
    for (const a of kit.bow.arrows || []) if (a.mesh === c) return true;
    return false;
  }
  function hideErde() { for (const c of scene.children) if (c.visible && !keep(c)) { c.visible = false; hidden.add(c); } }
  function showErde() { for (const c of hidden) c.visible = true; hidden.clear(); }

  // ---------- Galeere am Anleger (je Welt ein Mesh: Schiff + Steg + Kapitän) + Reiseschiff ----------
  const waterY = () => { const W = wasserInfo(kit); return W.ueberall ? W.y : W.see.y; };
  function dock(welt, parent) {
    const H = HAFEN_V5[welt], S0 = H.schiff;
    const lang = Math.max(2, Math.hypot(S0.x - H.land.x, S0.z - H.land.z) - 7.2 - 0.5);
    const mesh = buildGaleere({ lite: Q.lite, steg: lang, kapitaen: 'steg', name: 'galeere-' + welt });
    mesh.position.set(S0.x, waterY(), S0.z); mesh.rotation.y = S0.ry; mesh.userData.v5welt = welt; parent.add(mesh);
    kit.controller.colliders.push({ x: S0.x, z: S0.z, r: 2.2 }, { x: S0.x - Math.sin(S0.ry) * 4.5, z: S0.z - Math.cos(S0.ry) * 4.5, r: 2.0 }, { x: S0.x + Math.sin(S0.ry) * 4.5, z: S0.z + Math.cos(S0.ry) * 4.5, r: 2.0 });
    const nach = other(welt);
    kit.interact.register({ id: 'v5-galeere-' + welt, type: 'npc', x: H.land.x, z: H.land.z, radius: 3.4, pickHeight: 1.6,
      label: () => (o.onKapitaen ? 'Mit dem Kapitän sprechen' : TEXT[nach].label), enabled: () => state === 'frei' && !busy(),
      onInteract: () => { kit.controller.stop(); if (!(o.onKapitaen && o.onKapitaen(nach, welt))) start({ nach, von: welt, quelle: 'galeere' }); } });
    kit.addMarker({ id: 'v5-hafen-' + welt, type: 'auftrag', label: 'Galeere · ' + H.name, x: H.land.x, z: H.land.z });
    // Zeichnen nur in der Nähe (Budget an den Messpunkten unverändert); Wasserhöhe folgt dem Wandel (See <-> Meer)
    const D2 = (Q.lite ? 30 : 40) ** 2; let t = 0;
    kit.onUpdate((dt) => { t -= dt; if (t > 0) return; t = 0.25; const p = kit.player.position; mesh.visible = state !== 'unterwegs' && (p.x - S0.x) ** 2 + (p.z - S0.z) ** 2 < D2; mesh.position.y = waterY(); }, welt);
    return mesh;
  }
  const reiseSchiff = buildGaleere({ lite: Q.lite, kapitaen: 'deck', name: 'galeere-reise' });
  reiseSchiff.visible = false; reiseSchiff.userData.weltUebergreifend = true; scene.add(reiseSchiff);

  // ---------- Antike-Welt (wird beim ersten Betreten gebaut) ----------
  const ant = { root: new THREE.Group(), built: false, terrain: null, game: null, dialog: null, places: null, bewohner: null, wasser: null, resEl: null };
  ant.root.name = 'v5-antike-welt'; ant.root.visible = false; scene.add(ant.root);
  Object.defineProperty(ant.root, 'fog', { get: () => scene.fog }); // Wasser-Shader liest scene.fog
  function buildAntike() {
    const perf = Object.create(kit.perf, { onLite: { value: (f, s) => kit.perf.onLite(f, s || 'antike') } });
    const sub = Object.create(kit, { scene: { value: ant.root }, perf: { value: perf }, onUpdate: { value: (f, s) => kit.onUpdate(f, s || 'antike') } });
    // Händler am Forum: CC0-Farmer (wie auf der Erde), als Kind der Gruppe, die antike.js platziert
    const npc = (kind) => {
      const g = new THREE.Group();
      if (kind === 'haendler') spawnHaendler(sub, { x: 0, z: 0, y: 0, ry: 0 }, { id: 'haendler-forum', parent: g }).then((h) => { ant.haendler = h; }).catch((e) => console.warn('Händler nicht geladen', e));
      return { group: g, play: () => { if (ant.haendler && ant.haendler.setZustand) ant.haendler.setZustand('geste'); } };
    };
    ant.game = startAntike(sub, { npc, travelToEarth: () => start({ nach: 'erde', von: 'antike', quelle: 'raumschiff' }) });
    // Gesprächs-Engine am Forum-Händler und Schreine (wie früher in der eigenen Antike-Welt, gleicher Speicher 'universal-dialog')
    let tctx = null; const g2 = ant.game;
    const dlg = ant.dialog = createDialog({
      tree: forumTree, chakras, showWallet: false, storage: localStorage, storageKey: 'universal-dialog',
      state: () => ({ ...g2.state(), figure: o.figure ? o.figure() : 'robinhood' }),
      hooks: ant.hooks = {
        trade: () => { if (tctx) tctx.openMarket(); }, hint: (e) => kit.toast(e.text, 3000), quest: (e) => {
          kit.events.emit('quest:update', { id: e.id, status: e.status });
          // Rollenwahl aus Shivas Baum v5-rolle-agora (quest v5_rolle_<rolle> aktiv) -> rolle:gewaehlt { rolle } (nur weitergereicht)
          const m = /^v5_rolle_(schueler|haendler|waechter)$/.exec(e.id || ''); if (m && e.status === 'aktiv') kit.events.emit('rolle:gewaehlt', { rolle: m[1], quelle: 'dialog' });
        },
        // Tausch wie auf der Erde; Gold heißt hier Münzen (res.muenzen), Felle/Holz/Pfeile liegen im Erde-Spielstand (gleicher Beutel)
        barter: (e) => { tausch(e.give, -1); tausch(e.get, 1); },
        // Kapitän (Story-Paket): Aktion schiffReise { ziel } -> reise:start { nach, von, quelle:'dialog' }
        schiffReise: (e) => { const nach = norm(e && (e.ziel || e.nach)); if (nach) kit.events.emit('reise:start', { nach, von: kit.welt, quelle: 'dialog' }); },
        ...(o.antikeHooks || {}),
      },
      onOpen: () => { kit.input.enabled = false; kit.controller.stop(); kit.events.emit('dialog:open', { treeId: dlg.tree && dlg.tree.id, nodeId: dlg.nodeId, speaker: dlg.tree && dlg.tree.speaker, source: 'npc' }); },
      onClose: () => { kit.input.enabled = g2.market.el.hidden; kit.events.emit('dialog:close', { treeId: dlg.tree && dlg.tree.id, nodeId: dlg.nodeId, reason: 'option' }); },
    });
    antikeHooks.setTraderDialog((ctx) => { tctx = ctx; if (!dlg.isOpen) { dlg.setTree(forumTree); dlg.open(); } return true; });
    antikeHooks.setChakraApi({
      unlockAtShrine: (shrineId) => {
        const figure = o.figure ? o.figure() : 'robinhood'; const r = chakras.unlockAtShrine(figure, shrineId, 'antike');
        kit.events.emit('shrine:activate', { id: shrineId, world: 'antike', figure, result: { ok: r.ok, chakraId: r.chakraId, nextChakra: r.nextChakra, code: r.code, reason: r.reason } });
        if (r.ok) kit.events.emit('chakra:unlock', { figure, chakraId: r.chakraId, via: 'shrine', flags: r.flags });
        return r;
      },
      getChakraBonus: (stat) => chakras.getChakraBonus(o.figure ? o.figure() : 'robinhood', stat),
    });
    // AP1.1: Orte (place:enter/leave) und Bewohner der Stadt; Wasser-Shader für das Meer (0 zusätzliche Draw-Calls)
    ant.places = createAntikePlaces({ kit: sub, getCity: () => g2.city, world: 'antike', state: () => g2.state() });
    ant.bewohner = createAntikeNpcs({ kit: sub, getCity: () => g2.city });
    if (o.wireBewohner) o.wireBewohner(ant.bewohner, dlg);
    ant.wasser = applyAntikeWandel(sub, { welt: 'antike' });
    S.antike.wasser = sub.wasser || { ueberall: true, y: 0 }; kit.wasser = S.antike.wasser;
    ant.dock = dock('antike', ant.root);
    // V5 Commit 2: Agora, Hephaistos-Tempel (Hügel), Sokrates, Geister, Rollenwahl. Bäume liefert Shiva (src/dialogues), fehlt einer: Platzhalter-Hinweis
    const openTree = (id) => { const tr = getTree(id); if (!tr || dlg.isOpen) return false; dlg.setTree(tr); dlg.open(); return true; };
    ant.agora = createAgoraV5(sub, { terrain: ant.terrain, lite: Q.lite, openTree, busy: () => state !== 'frei' || dlg.isOpen });
    ant.resEl = document.querySelector('.ug-res.ug-antike');
    // Antike-Anzeige unter die Vorräte der Figur (Gold, Holz, Felle bleiben oben sichtbar)
    let lt = 0; kit.onUpdate((dt) => { lt -= dt; if (lt > 0) return; lt = 0.5; layoutRes(); hideErde(); }, 'antike');
    ant.built = true;
  }
  /** Tausch in der Antike: gold -> res.muenzen (Antike), Antike-Waren (oliven, marmor) -> Antike, sonst Erde-Vorräte. */
  function tausch(m, sign) {
    if (!m) return; const A = ant.game.state(), E = o.game.state();
    for (const [k0, n] of Object.entries(m)) {
      const k = k0 === 'gold' ? 'muenzen' : k0; const R = (k in A.res) ? A.res : E.res;
      R[k] = Math.max(0, (R[k] || 0) + sign * n);
    }
    beutel(); if (o.game.give) o.game.give(0, 0);
  }
  // ---------- Gold <-> Münzen: EIN Beutel. Erde res.gold und Antike res.muenzen werden gleich gehalten (vorhandene Felder, keine neuen Schlüssel) ----------
  let lastGold = null, lastMuenzen = null;
  function beutel() {
    const E = o.game && o.game.state(); if (!E) return; const A = ant.game && ant.game.state();
    if (lastGold === null) lastGold = E.res.gold;
    const m0 = A ? A.res.muenzen : 0;
    if (A) {
      if (lastMuenzen === null) { const m = Math.max(E.res.gold || 0, A.res.muenzen || 0); E.res.gold = A.res.muenzen = m; lastMuenzen = m; } // erster Besuch: ein Beutel (größerer Bestand gilt, nie doppelt)
      if (A.res.muenzen !== lastMuenzen) E.res.gold = A.res.muenzen; // in der Antike verdient/ausgegeben
      else if (E.res.gold !== lastGold) A.res.muenzen = E.res.gold; // auf der Erde (oder per Erde-Dialog) geändert
    }
    const neu = E.res.gold, diff = neu - lastGold;
    if (A && (A.res.muenzen !== lastMuenzen || A.res.muenzen !== m0)) { try { localStorage.setItem(ANTIKE_SAVE, JSON.stringify(A)); } catch (_) { /* privat */ } if (ant.game.refresh) ant.game.refresh(); }
    if (diff !== 0 && o.game.give) o.game.give(0, 0);
    lastGold = neu; if (A) lastMuenzen = A.res.muenzen;
    if (diff > 0) kit.events.emit('gold:gesammelt', { menge: diff, quelle: kit.welt === 'antike' ? 'antike' : 'erde', welt: kit.welt });
  }
  { let bt = 0; kit.onUpdate((dt) => { bt -= dt; if (bt > 0) return; bt = 0.3; beutel(); }, 'alle'); }
  function layoutRes() {
    if (!ant.resEl) return; let bottom = 0; // unter Vorräte und Auftragsliste der Erde (uhud-quests), beide bleiben sichtbar
    for (const e of document.querySelectorAll('.ug-res:not(.ug-antike), .uhud-quests')) if (e.getClientRects().length && getComputedStyle(e).display !== 'none') bottom = Math.max(bottom, e.getBoundingClientRect().bottom);
    ant.resEl.style.top = bottom ? Math.round(bottom + 6) + 'px' : '';
  }

  // ---------- visited abgleichen (beide Richtungen, Vereinigung: was in einer Welt erledigt ist, gilt in beiden) ----------
  function syncVisited() {
    const a = o.game && o.game.state(); const b = ant.game && ant.game.state(); if (!a || !b) return false;
    a.visited ||= {}; b.visited ||= {}; let ea = false, eb = false;
    for (const [k, v] of Object.entries(a.visited)) if (v && !b.visited[k]) { b.visited[k] = v; eb = true; }
    for (const [k, v] of Object.entries(b.visited)) if (v && !a.visited[k]) { a.visited[k] = v; ea = true; }
    if (ea && o.game.give) o.game.give(0, 0); // speichert den Erde-Spielstand (vorhandener Schlüssel)
    if (eb) { try { localStorage.setItem(ANTIKE_SAVE, JSON.stringify(b)); } catch (_) { /* privat */ } if (ant.game.refresh) ant.game.refresh(); } // vorhandener Schlüssel der Antike
    return ea || eb;
  }
  kit.events.on('quest:update', () => setTimeout(syncVisited, 0));

  // Erde-Inhalte, die sich während des Antike-Aufenthalts angemeldet haben (z. B. nachwachsender Hirsch), zurück in den Erde-Speicher
  const under = (obj, root) => { for (let p = obj; p; p = p.parent) if (p === root) return true; return false; };
  function rehome() {
    const A = S.antike, E = S.erde; if (!A || !E) return 0; let n = 0;
    for (const [id, it] of [...A.items]) if (it.object && !under(it.object, ant.root) && it.object !== kit.player) { A.items.delete(id); E.items.set(id, it); n++; }
    for (const [id, t] of [...A.targets]) if (t.object && !under(t.object, ant.root)) { A.targets.delete(id); E.targets.set(id, t); n++; }
    return n;
  }

  // ---------- Weltwechsel ----------
  S.erde = null; // wird beim ersten Verlassen erfasst
  function wechsel(ziel) {
    const von = kit.welt; if (von === ziel) return false;
    kit.map.setWaypoint(null);
    S[von] = capture();
    if (ziel === 'antike') {
      hideErde();
      if (!S.antike) S.antike = fresh();
      if (!ant.terrain) { ant.terrain = createAntikeTerrain({ lite: Q.lite }); ant.root.add(ant.terrain.group); S.antike.terrain = ant.terrain; }
      ant.root.visible = true;
      applyStore(S.antike); kit.setWelt('antike');
      if (!ant.built) buildAntike();
      document.body.classList.add('v5-antike-welt');
    } else {
      ant.root.visible = false; if (ant.dialog && ant.dialog.isOpen) ant.dialog.close();
      rehome();
      if (ant.game && ant.game.market) ant.game.market.close();
      applyStore(S.erde); kit.setWelt('erde'); showErde();
      document.body.classList.remove('v5-antike-welt');
    }
    document.body.dataset.weltort = ziel;
    if (o.setLook) o.setLook(ziel === 'antike' ? 'antike' : (o.lookPreset ? o.lookPreset() : 'nordisch'));
    syncVisited(); beutel(); layoutRes();
    kit.events.emit('reise:wechsel', { welt: ziel, von });
    return true;
  }

  // ---------- Fahrt ----------
  let state = 'frei', trip = null, lastStart = { nach: null, t: -1e9 };
  const overlay = document.createElement('div'); overlay.className = 'v5-reise'; overlay.setAttribute('role', 'status'); overlay.setAttribute('aria-live', 'polite');
  overlay.innerHTML = '<div class="lb"></div>'; document.body.appendChild(overlay);
  const vehicle = { update: () => 0, get camTarget() { return kit.player.position; } };
  const local = (H, t, out) => { // Punkt auf der Fahrlinie Liegeplatz -> draußen, t 0..1
    const a = H.schiff, b = H.aussen; out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; return out;
  };
  function placeShip(H, t, hinaus) {
    const p = local(H, t, {}), a = H.schiff, b = H.aussen; const ry = Math.atan2(b.x - a.x, b.z - a.z) + (hinaus ? 0 : Math.PI);
    reiseSchiff.position.set(p.x, waterY() + Math.sin(performance.now() / 700) * 0.06, p.z); reiseSchiff.rotation.set(0, ry, Math.sin(performance.now() / 900) * 0.02);
    reiseSchiff.updateMatrixWorld(true);
    const d = new THREE.Vector3(DECK.x, DECK.y, DECK.z).applyMatrix4(reiseSchiff.matrixWorld);
    kit.player.position.copy(d); kit.player.rotation.y = ry; kit.controller.heading = ry;
  }
  const ease = (k) => k * k * (3 - 2 * k);
  /** Fahrt starten. p = { nach, von?, quelle? }. Liefert true, wenn die Fahrt beginnt. */
  function start(p = {}) {
    const nach = norm(p.nach); const now = performance.now();
    if (!nach || nach === kit.welt || state !== 'frei') return false;
    if (lastStart.nach === nach && now - lastStart.t < 2000) return false; // Dedupe (Alias + primär kurz hintereinander)
    lastStart = { nach, t: now };
    const von = kit.welt, quelle = p.quelle || 'spiel';
    if (!p.__fromEvent) { emitting = true; try { kit.events.emit('reise:start', { nach, von, quelle }); } finally { emitting = false; } }
    const sofort = !!(p.sofort || o.sofort || params.get('reise') === 'sofort');
    // Testtempo (nur mit ?test): Software-Renderer im Test schafft < 1 Bild/s, ?reisetempo=0.05 verkürzt die Fahrt
    const tempo = params.has('test') && params.get('reisetempo') ? Math.max(0, +params.get('reisetempo') || 0) : 1;
    const fast = sofort ? 0 : (reduced() ? 0.25 : Q.lite ? 0.75 : 1) * tempo;
    trip = { nach, von, quelle, phase: 'ab', t: 0, dur: 3.2 * fast, nebelMin: 1.4 * fast, sofort };
    state = 'unterwegs';
    if (o.companions && o.companions.riding && o.companions.dismount) o.companions.dismount(true);
    { const r = o.ross && o.ross(); if (r && r.riding) r.dismount(); } // weißes Ross (Ara): Reitzustand wird nicht übertragen
    if (kit.bowMode && kit.setBowMode) kit.setBowMode(false, true);
    kit.controller.stop(); kit.setVehicle(vehicle);
    const H = HAFEN_V5[von]; reiseSchiff.visible = true; placeShip(H, 0, true);
    overlay.firstChild.textContent = TEXT[nach].nebel;
    kit.events.emit('reise:abfahrt', { nach, von, quelle });
    if (sofort) { while (state === 'unterwegs') step(1, true); }
    return true;
  }
  let emitting = false;
  function step(dt, force) {
    if (!trip) return; const T = trip;
    if (T.phase === 'ab') {
      T.t += dt; const k = T.dur ? Math.min(1, T.t / T.dur) : 1; placeShip(HAFEN_V5[T.von], ease(k), true);
      if (k > 0.55) overlay.classList.add('on');
      if (k >= 1) { T.phase = 'nebel'; T.t = 0; wechsel(T.nach); placeShip(HAFEN_V5[T.nach], 1, false); }
    } else if (T.phase === 'nebel') {
      T.t += dt; if (T.t >= T.nebelMin && (force || !busy())) { T.phase = 'an'; T.t = 0; overlay.classList.remove('on'); }
    } else if (T.phase === 'an') {
      T.t += dt; const k = T.dur ? Math.min(1, T.t / T.dur) : 1; placeShip(HAFEN_V5[T.nach], 1 - ease(k), false);
      if (k >= 1) ankunft();
    }
  }
  function ankunft() {
    const T = trip, H = HAFEN_V5[T.nach];
    reiseSchiff.visible = false; kit.setVehicle(null);
    kit.controller.teleport(H.land.x, H.land.z); kit.player.rotation.y = H.blick; kit.controller.heading = H.blick;
    kit.cam.yaw = H.camYaw; kit.cam.first = true;
    const cp = o.companions; if (cp && cp.horse && cp.horse.group) { const hx = H.land.x - 3, hz = H.land.z + 2; cp.horse.group.position.set(hx, kit.terrain.getHeightAt(hx, hz), hz); }
    state = 'frei'; trip = null; overlay.classList.remove('on');
    if (!T.sofort) kit.toast(TEXT[T.nach].ankunft, 2600);
    kit.events.emit('reise:ankunft', { welt: T.nach, von: T.von, quelle: T.quelle, karte: T.nach === 'erde' && o.lookPreset && o.lookPreset() === 'antike' ? 'antike' : T.nach });
    if (T.resolve) T.resolve(true);
  }
  kit.onUpdate((dt) => { if (state === 'unterwegs') step(dt); }, 'alle');

  // Ereignisse: reise:start (primär), schiff:reise (Zweitname mit Dedupe)
  kit.events.on('reise:start', (p = {}) => { if (emitting) return; start({ ...p, __fromEvent: true }); });
  kit.events.on('schiff:reise', (p = {}) => { const nach = norm(p.ziel) || norm(p.nach); if (nach) start({ nach, von: p.von, quelle: p.quelle || 'dialog' }); });

  // Anleger der Erde sofort (Antike-Anleger beim ersten Betreten)
  const erdeDock = dock('erde', scene);

  const api = {
    get welt() { return kit.welt; }, get state() { return state; }, get phase() { return trip ? trip.phase : null; }, get trip() { return trip; }, hafen: HAFEN_V5,
    /** Fahrt starten; Promise wird bei der Ankunft erfüllt (false, wenn keine Fahrt beginnt). o = { sofort } */
    reise(nach, opt = {}) { return new Promise((res) => { if (!start({ nach, quelle: opt.quelle || 'spiel', sofort: opt.sofort })) return res(false); if (trip) trip.resolve = res; else res(true); }); },
    syncVisited, beutel, tausch, antike: ant, docks: { erde: erdeDock }, reiseSchiff, hidden,
    stats: () => ({ welt: kit.welt, versteckt: hidden.size, galeere: reiseSchiff.userData.stats }),
  };
  return api;
}
