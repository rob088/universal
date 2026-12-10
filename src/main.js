// Universal V2/V3 · Offene Welt: Landschaft mit Karte, Händler, Holz, Bogenjagd, Raumschiff (frei fliegen) -> Antike.
// V3.1: zweite Welt „Antike“ (src/tech/antike.js), Reise per Raumschiff (src/tech/travel.js: travelToAntike / travelToEarth).
// Technik: src/tech/ (Kamera, Steuerung, Karte, Interaktion, Leistung). Figuren: src/js/chars.js (CC0, siehe THIRD-PARTY.txt).
import * as THREE from 'three';
import { createGameKit, Q } from './tech/index.js';
import { startGame } from './tech/game.js';
import { createDeityWorld } from './tech/deityworld.js';
import { createHowTo } from './tech/howto.js';
import { Figure, Q as CQ, setEnv } from './js/chars.js';
// V3.1: zweite Welt „Antike“ (eigenes Gelände, eigener Spielstand) und Raumschiff-Reise
import { startAntike } from './tech/antike.js';
import { createAntikeTerrain } from './tech/antike-terrain.js';
import { currentWorld, takeArrival, playArrival, travelToAntike, travelToEarth, canTravelToAntike } from './tech/travel.js';
import * as antikeHooks from './tech/antike-hooks.js';
// Gesprächs-Engine und Chakren-Daten (Modul von Shiva, src/dialog/; siehe HANDOVER-ANTIKE.md)
import { createDialog } from './dialog/dialog.js';
import { forumTree } from './dialog/forum-tree.js';
import * as chakras from './dialog/chakras.js';
import dialogCss from './dialog/dialog.css';
// Release 2: Händler-Gespräch auf der Erde (Shiva) und Orden im Wald: weißer Wolf, schwarze Hütte, Magic Eric (Toolbot)
import { traderTree } from './dialog/trader-dialog.js';
import { wolfTree } from './dialog/wolf-dialog.js';
import { ericHutTree } from './dialog/eric-hut-dialog.js';
// V4: Figurwahl (Magic Eric, Christine Fee, Robin Hood), Begleiter (Pferd, Adler), Atmosphäre, HUD-Feinschliff – alles in src/v4/
import { createCharacterSelect, createDecorator, styleFor } from './v4/character.js';
import { createCompanions } from './v4/companions.js';
// V4-Look: Licht, Nebel, Farbstimmung (netto 0 Draw-Calls/Dreiecke); ersetzt die frühere Prototyp-Atmosphäre
import { applyLookV4 } from './world/atmosphere-v4.js';
import { applyHudStyle } from './v4/hud.js';
// V4: Waffen (Axt, Schwert, Bogen mit Zielen), Auftrag mit Wahl, Weltwandel Antike (gleiche Karte), Händler-Gespräch
import { createWeapons } from './v4/weapons.js';
import { createMission } from './v4/mission.js';
import { createWandel } from './v4/wandel.js';
import { getTree, wireBewohner, V5, v5StadtAuftraege } from './dialogues/index.js';
import { applyAntikeWandel, istLand } from './world/antike-wandel.js';
// V5: weißes Ross auf der Erde, nahe dem Start (Aufsitzen/Absteigen mit E)
import { createRoss } from './v4/ross.js';
import { createAntikePlaces } from './world/antike-places.js';
import { createAntikeNpcs } from './world/antike-npcs.js';
import { spawnTier, spawnHaendler } from './world/jagd-haendler.js';
import { mountHud } from './ui/hud-bridge.js';
import { v4Quests } from './v4/mission-texts.js';
import { mergeSkinned } from './js/bake.js';
import { canonical, companionPrefs, savedFigure } from './v4/figure-ids.js';
import { buildOrdenHut, createWolfSpawner, createOrdenHooks, HUT_DEFAULT } from './orden/orden-wald.js';
import { createWeltenV5 } from './world/welten-v5.js'; // V5: Erde <-> alte Antike-Welt ohne Neuladen (Galeere)
// V6: Comic-Look (Cel-Shading + Konturen) und Startbildschirm Weltwahl (Moderne / Antike)
import { applyCelShading, createKonturen, COMIC } from './v6/comic.js';
import { createWeltwahl } from './v6/weltwahl.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

applyCelShading(); // V6: vor dem ersten Shader (?comic=0 schaltet ab)
const WORLD = currentWorld();
const ARRIVAL = takeArrival();
document.body.dataset.welt = WORLD;
let kit;
try {
  kit = WORLD === 'antike'
    ? createGameKit({ canvas: $('game'), terrain: createAntikeTerrain, vegetation: false, env: { horizon: '#d6e4ea', top: '#3f86c8' },
      start: { x: 3, z: 95 }, yaw: 0 })
    : createGameKit({ canvas: $('game'), clearings: [{ id: 'orden', x: HUT_DEFAULT.x, z: HUT_DEFAULT.z, r: 11 }] }); // Lichtung der Orden-Hütte (= hut.clearing)
}
catch (e) { $('nogl').style.display = 'flex'; $('loading').style.display = 'none'; throw e; }
CQ.lite = Q.lite;
// V4: HUD-Feinschliff (dunkles Glas, Goldakzent)
applyHudStyle();
// V4-Look ([V4-LOOK-HOOK]): ?look=0 schaltet ihn ab (Vergleich/Fehlersuche); Tageszeit optional ?tageszeit=morgen|tag|abend
let v4look = params.get('look') === '0' ? null : applyLookV4(kit, { preset: WORLD === 'antike' ? 'antike' : 'nordisch' });
const setLook = (preset) => (v4look = params.get('look') === '0' ? null : applyLookV4(kit, { preset }));
if (params.has('test')) window.__uv4look = () => v4look;

let envTex = null;
// Umgebungslicht für die Figuren-Materialien (Himmelsverlauf als Reflexion, einmalig)
try {
  const es = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.32,0.27,0.2), vec3(0.75,0.85,1.0), smoothstep(-0.2,0.6,h)); c += vec3(1.0,0.85,0.6) * pow(max(0.0, dot(normalize(vP), normalize(vec3(0.5,0.6,0.4)))), 24.0) * 2.0; gl_FragColor = vec4(c,1.0); }' }));
  es.add(sky);
  const pm = new THREE.PMREMGenerator(kit.renderer); envTex = pm.fromScene(es, 0.02).texture; setEnv(envTex); pm.dispose();
} catch (_) { /* ohne Reflexion */ }

// Spielfigur: Platzhalter sofort, echte Figur wird nachgeladen
const hero = new Figure();
const holder = kit.player; // Gruppe mit Platzhalter (vom Kit)
const placeholder = holder.children.slice();
let look = { figure: 'robinhood', style: 'jaeger', color: 'original' };
async function setHero(fig, style) {
  if (!style && earthUpg().includes('ruestung')) style = 'ruestung';
  fig = canonical(fig) || 'robinhood';
  look = { ...look, figure: fig, style: style || styleFor(fig) || 'jaeger' };
  try {
    await hero.set({ figure: look.figure, style: look.style, color: look.color, hood: true });
    v4deco.prepare(hero.model); // vor dem Waffenleuchten: Schmuck dran, Teile mit gleichem Material zu je einem Netz
    if (!hero.group.parent) holder.add(hero.group);
    for (const p of placeholder) p.visible = false;
    if (kit.bowMode) setGlow(true);
  } catch (e) { console.warn('Figur nicht geladen, Platzhalter bleibt', e); }
}
holder.userData.play = (n) => hero.play(n);
let v4comp = null; // beritten: Figur sitzt (keine Laufanimation)
kit.onUpdate((dt, speed) => hero.update(dt, (v4comp && v4comp.riding) || kit.v5RossRiding ? 0 : speed, false), 'alle');
const v4deco = createDecorator(hero); kit.onUpdate(v4deco, 'alle'); // Schmuck der neuen Figuren, Teile verschmelzen
kit.events.on('bow', () => hero.play('Shoot'));

// Bogen-Modus: Waffe der Figur leuchtet (pulsierend), Figur hält den Bogen bereit
let glowMats = [];
function weaponMats() {
  const w = hero.model && hero.model.userData.weapon; const out = [];
  if (w) w.traverse((o) => { if (o.isMesh && o.material && 'emissive' in o.material) { if (!o.userData.glowMat) { o.material = o.material.clone(); o.userData.glowMat = true; } out.push(o.material); } });
  return out;
}
function setGlow(on) {
  for (const m of glowMats) { m.emissive.set('#000000'); m.emissiveIntensity = 1; }
  glowMats = on ? weaponMats() : [];
  for (const m of glowMats) m.emissive.set('#ffbf3a');
  hero.aim = on;
}
kit.events.on('bowMode', (on) => setGlow(on));
let gt = 0;
kit.onUpdate((dt) => { if (!glowMats.length) return; gt += dt; const k = 0.9 + Math.sin(gt * 5) * 0.6; for (const m of glowMats) m.emissiveIntensity = k; }, 'alle');


// Händler-Figur
function npc(kind) {
  if (kind === 'haendler' && WORLD === 'erde') return { group: new THREE.Group() }; // V4: Händler-Figur kommt aus src/world/jagd-haendler.js (Farmer)
  const f = new Figure(); const g = new THREE.Group(); g.add(f.group);
  f.set({ figure: 'haendler', style: 'haendler', hood: false }).then(() => mergeSkinned(f.model)).catch(() => {});
  // Händler lebt: dreht sich zum Spieler, zeigt ab und zu eine Handelsgeste (Idle läuft dauernd)
  let gest = 4 + Math.random() * 4; const wp = new THREE.Vector3();
  return { group: g, play: (n, h) => f.play(n, h), update: (dt) => {
    f.update(dt, 0, false);
    const pp = kit.player.position; g.getWorldPosition(wp); const dx = pp.x - wp.x, dz = pp.z - wp.z, d = Math.hypot(dx, dz);
    if (d < 14) { let a = Math.atan2(dx, dz) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 3); }
    gest -= dt; if (gest <= 0) { gest = 6 + Math.random() * 5; f.play(d < 9 ? 'Interact' : 'Talk', 1.8); }
  } };
}
// Lederrüstung der Erde auch in der Antike zeigen (Erde-Spielstand wird dafür nur gelesen)
function earthUpg() {
  if (WORLD === 'erde') return game.state().upg;
  try { const v = JSON.parse(localStorage.getItem('universal-v2-save-2') || 'null'); return (v && v.upg) || []; } catch (_) { return []; }
}
const game = WORLD === 'antike' ? startAntike(kit, { npc }) : startGame(kit, {
  npc,
  onUpgrade: (id) => { if (id === 'ruestung') setHero(look.figure, 'ruestung'); },
  // Vorschau der Lederrüstung im Händler-Bildschirm: die eigene Figur in neuer Kleidung
  preview: (id) => id === 'ruestung' ? (async () => { const f = new Figure(); await f.set({ figure: look.figure, style: 'ruestung', color: look.color, hood: true }); f.group.userData.update = (dt) => f.update(dt, 0, false); return f.group; })() : null,
});

// Gottheiten: 13 Nichtspielerfiguren, nur in der Nähe geladen
// Flag ?gottheiten=0 schaltet die Figuren ab (Leistung auf schwachen Handys)
const deities = WORLD !== 'erde' ? null : params.get('gottheiten') === '0' ? { list: [], sites: [], defs: [], loaded: 0, loading: 0, disabled: true } : createDeityWorld(kit, { env: envTex, keepOut: game.keepOut });
if (params.has('test')) window.__udeities = deities;

// Spielhilfe (deutsch, Texte in src/tech/howto.js): beim ersten Start sichtbar, danach über „?“
const howto = createHowTo(kit, { world: WORLD });
if (params.has('test')) window.__uhowto = howto;
// Figurwahl (V4): Schlüssel universal-character-1; der alte Schlüssel universal-v2-figur (V3.2) wird nur noch gelesen (Migration)
function showHowto() { if (howto.seen() || (params.has('test') && !params.has('howto'))) return; howto.open(); }
const v4char = createCharacterSelect({ kit, params, root: $('select'),
  onChoose: (fig, first) => { setHero(fig); if (first) showHowto(); else setTimeout(showHowto, 600); },
  onCompanions: (p) => v4comp && v4comp.setPrefs(p) });
// Pferd (R) und Adler (T) in beiden Welten; Wasser meiden (Antike: Meer, Erde: See neben dem Dorf)
const lake = WORLD === 'erde' && kit.terrain.getHeightAt(45, 40) < 1;
v4comp = createCompanions(kit, { hero, prefs: companionPrefs(), openMenu: () => v4char.open(true),
  isWater: WORLD === 'antike' ? undefined : (x, z) => lake && Math.hypot(x - 45, z - 40) < 26 && kit.terrain.getHeightAt(x, z) < 1 });

// Antike: Forum-Händler spricht über den Gesprächsbaum, Schreine melden sich bei chakras.js
// Figur-Kennung für Gespräche und Chakren: ab V4 ist die Kennung der Auswahl schon die kanonische (robinhood, magiceric, christine)
const chakraFigure = () => look.figure;
let dialog = null;
let v4mission = null;
// V5: Spielstand für Gespräche und Auftragsliste. Der Händler-Baum (Shiva) prüft noch „trades + total.fell“; damit er die Wahl erst nach allen
// drei Schritten anbietet, zählt total.fell hier nur, wenn Holz gesammelt UND ein Trainingspfeil geschossen ist.
const v4dialogState = () => { const g = game.state(); const m = g.m || {}; const rest = !!(m.holz && m.hit); return { ...g, total: { ...g.total, fell: rest ? Math.max(g.total.fell || 0, 1) : 0 }, trades: Math.max(g.trades || 0, m.trade ? 1 : 0), figure: chakraFigure() }; };
if (WORLD === 'antike') {
  if (!document.getElementById('udlg-css')) { const st = document.createElement('style'); st.id = 'udlg-css'; st.textContent = dialogCss; document.head.appendChild(st); }
  let tctx = null;
  dialog = createDialog({
    tree: forumTree, chakras, showWallet: false, storage: localStorage, storageKey: 'universal-dialog',
    state: () => ({ ...game.state(), figure: chakraFigure() }),
    hooks: {
      trade: () => { if (tctx) tctx.openMarket(); },
      hint: (e) => kit.toast(e.text, 3000),
    },
    onOpen: () => { kit.input.enabled = false; kit.controller.stop(); kit.events.emit('dialog:open', { treeId: dialog.tree && dialog.tree.id, nodeId: dialog.nodeId, speaker: dialog.tree && dialog.tree.speaker, source: 'npc' }); },
    onClose: () => { kit.input.enabled = game.market.el.hidden; kit.events.emit('dialog:close', { treeId: dialog.tree && dialog.tree.id, nodeId: dialog.nodeId, reason: 'option' }); },
  });
  antikeHooks.setTraderDialog((ctx) => { tctx = ctx; if (!dialog.isOpen) { dialog.setTree(forumTree); dialog.open(); } return true; });
  antikeHooks.setChakraApi({
    unlockAtShrine: (shrineId) => {
      const figure = chakraFigure();
      const r = chakras.unlockAtShrine(figure, shrineId, 'antike');
      // Text kommt aus src/dialogues/data/shrines.json (HUD-Brücke), nie der technische reason
      kit.events.emit('shrine:activate', { id: shrineId, world: 'antike', figure, result: { ok: r.ok, chakraId: r.chakraId, nextChakra: r.nextChakra, code: r.code, reason: r.reason } });
      if (r.ok) kit.events.emit('chakra:unlock', { figure, chakraId: r.chakraId, via: 'shrine', flags: r.flags });
      return r;
    },
    getChakraBonus: (stat) => chakras.getChakraBonus(chakraFigure(), stat),
  });
}

// Erde (Release 2): Händler spricht über den Gesprächsbaum, Orden-Hütte mit Magic Eric, weißer Wolf im Jagdgebiet
let orden = null;
if (WORLD === 'erde') {
  if (!document.getElementById('udlg-css')) { const st = document.createElement('style'); st.id = 'udlg-css'; st.textContent = dialogCss; document.head.appendChild(st); }
  const T = kit.terrain, lite = Q.lite;
  const hut = buildOrdenHut(kit.scene, { x: HUT_DEFAULT.x, z: HUT_DEFAULT.z, heightFn: T.getHeightAt, lite, shadows: !lite,
    onEricInteract: () => talk(ericHutTree) });
  kit.controller.colliders.push(...hut.circles);
  kit.interact.register(hut.eric.interactItem);
  const wolves = createWolfSpawner(kit.scene, { heightFn: T.getHeightAt, lite, shadows: !lite, colliders: hut.circles,
    chance: 0.12, checkInterval: 5, canSpawnAt: (x, z) => T.inZone(x, z, 'hunting'),
    onWolfInteract: () => talk(wolfTree) });
  kit.interact.register(wolves.interactItem);
  let overview = null;
  const ordenHooks = createOrdenHooks({ hut, wolves, leadWolf: true,
    addMarker: (m) => { kit.addMarker({ id: m.id, type: 'auftrag', label: m.label_de || 'Schwarze Hütte', x: m.x, z: m.z }); kit.unlockMarker && kit.unlockMarker(m.id); },
    // Ordensansicht: einfache Vogelperspektive über der Hütte (Kamera weiter weg, steil von oben)
    enterOverviewMode: () => { if (overview) return; const c = kit.cam; overview = { d: c.distance, p: c.pitch, m: c.maxDist }; c.maxDist = 60; c.distance = 45; c.pitch = c.maxPitch; },
    exitOverviewMode: () => { if (!overview) return; const c = kit.cam; c.maxDist = overview.m; c.distance = overview.d; c.pitch = overview.p; overview = null; },
  });
  let wolfTalk = false;
  dialog = createDialog({
    tree: getTree('v4-mission-erde'), chakras, showWallet: false, storage: localStorage, storageKey: 'universal-dialog',
    state: () => v4dialogState(),
    hooks: {
      trade: () => game.openShop(),
      barter: (e) => { const st = game.state(); for (const [k, n] of Object.entries(e.give || {})) st.res[k] = Math.max(0, (st.res[k] || 0) - n); for (const [k, n] of Object.entries(e.get || {})) st.res[k] = (st.res[k] || 0) + n; game.give(0, 0); },
      hint: (e) => kit.toast(e.text, 3000),
      mission: (e) => { if (e.text) kit.toast(e.text, 3000); },
      ...ordenHooks,
      // V4: Wahl im Händler-Baum (feste Pfade): Antike = Weltwandel (Ereignis welt:wandel), Erde = Orden-Auftrag aktiv + Marker
      weltWandel: () => { if (v4mission) v4mission.choose('antike'); },
      // V5: Kapitän legt ab -> reise:start { nach, von, quelle:'dialog' } (Mechanik: src/world/welten-v5.js)
      schiffReise: (e) => { const p = V5.reiseStart(e); if (p) kit.events.emit('reise:start', p); },
      quest: (e) => { if (v4mission && e.id === 'v4_orden' && e.status === 'aktiv') v4mission.choose('erde'); else kit.events.emit('quest:update', { id: e.id, status: e.status }); },
    },
    onOpen: () => { kit.input.enabled = false; kit.controller.stop(); kit.events.emit('dialog:open', { treeId: dialog.tree && dialog.tree.id, nodeId: dialog.nodeId, speaker: dialog.tree && dialog.tree.speaker, source: 'npc' }); if (dialog.tree && dialog.tree.id === 'v4-mission-erde') kit.events.emit('handel:start', {}); },
    onClose: () => {
      kit.events.emit('dialog:close', { treeId: dialog.tree && dialog.tree.id, nodeId: dialog.nodeId, reason: 'option' });
      kit.input.enabled = !(game.shop && game.shop.isOpen);
      // Gespräch mit dem Wolf ohne Wegweisung beendet: Wolf geht (führt er zur Hütte, bleibt er)
      if (wolfTalk) { wolfTalk = false; const w = wolves.wolf; if (w && !/^lead|arrived/.test(w.state)) wolves.dismiss(); }
    },
  });
  function talk(tree) { dialog.close(); wolfTalk = tree === wolfTree; dialog.setTree(tree); dialog.open(); }
  const trader = kit.interact.items.get('haendler');
  if (trader) { trader.onInteract = () => talk(getTree('v4-mission-erde')); trader.label = 'Mit dem Händler sprechen'; }
  kit.onUpdate((dt) => {
    const pp = kit.player.position;
    wolves.update(dt, pp, { hunting: kit.bowMode && T.inZone(pp.x, pp.z, 'hunting') && !dialog.isOpen });
    hut.update(dt, pp);
  });
  orden = { hut, wolves, hooks: ordenHooks, talk };
  // Raumschiff auf der Erde: „Nach Antike fliegen“ ruft nach dem Warp die echte Reise auf (Warp-Animation lief schon)
  // V4: nur eine Karte. Das Raumschiff führt nicht mehr in die alte Antike-Welt (?welt=antike); die Antike kommt per Wandel nach dem Auftrag.
  window.travelToAntike = () => false;
}

// V4: Waffen, Weltwandel (Antike auf derselben Karte) und Auftrag mit Wahl
const v4weap = createWeapons(kit, { hero, game });
const avoid = [...(game.keepOut || []), ...(orden ? orden.hut.circles.map((c) => ({ x: c.x, z: c.z, r: c.r + 6 })) : [])];
// Antike-Wandel (Toolbot): Ereignis welt:wandel { ziel }; den Look schaltet createWandel (setLook), nicht das Paket
const tbWandel = WORLD === 'erde' ? applyAntikeWandel(kit, { welt: 'erde', look: false }) : null;
const v4wandel = createWandel(kit, { game, setLook, avoid });
if (tbWandel) {
  createAntikePlaces({ kit, getCity: () => tbWandel.city, world: 'antike' });
  let bewohner = null;
  kit.events.on('welt:gewandelt', (e) => {
    if (e.ziel === 'antike' && !bewohner && dialog) { bewohner = createAntikeNpcs({ kit, getCity: () => tbWandel.city }); wireBewohner(bewohner, dialog); }
    if (e.ziel === 'erde' && bewohner) { bewohner.dispose(); bewohner = null; }
  });
  // Händler (Farmer) am Stand: dreht sich zum Spieler, Handelsgeste bei handel:start (Gespräch, Tausch)
  const V0 = kit.terrain.zones.village, hx = V0.x + 4, hz = V0.z - 2 + 2.2;
  spawnHaendler(kit, { x: hx, z: hz, ry: 0 }, { id: 'haendler-dorf' }).then((h) => {
    const wp = new THREE.Vector3();
    kit.onUpdate((dt) => { const pp = kit.player.position, dx = pp.x - hx, dz = pp.z - hz; if (Math.hypot(dx, dz) < 14) { let a = Math.atan2(dx, dz) - h.group.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); h.group.rotation.y += a * Math.min(1, dt * 3); } });
    kit.events.on('trade', () => kit.events.emit('handel:start', { id: h.id }));
    if (params.has('test')) window.__uhaendler = h;
  });
  // Jagdtier (Hirsch) im Jagdgebiet: Bogentreffer -> jagd:treffer (Fallen) -> jagd:gefallen (Beute zum Aufnehmen)
  const Hh = kit.terrain.zones.hunting;
  const deerSpot = () => { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, d = 6 + Math.random() * 30, x = Hh.x + Math.cos(a) * d, z = Hh.z + Math.sin(a) * d, y = kit.terrain.getHeightAt(x, z); if (y > 2 && y < 14 && Math.hypot(x - 108, z + 62) > 14) return { x, z, ry: Math.random() * 6.283 }; } return { x: Hh.x, z: Hh.z, ry: 0 }; };
  const spawnDeer = async () => {
    const d = await spawnTier(kit, deerSpot(), { id: 'hirsch-' + Date.now() }); let eat = 3 + Math.random() * 3;
    const off = kit.bow.addTarget({ id: d.id, object: d.group, radius: 1.3, offsetY: 1.0, assist: true, onHit: () => { if (d.tot) return; kit.events.emit('jagd:treffer', { id: d.id }); kit.toast('Treffer! Hirsch – tippe darauf für die Beute.', 2600); kit.events.emit('animalHit', { kind: 'hirsch', id: d.id }); kit.bow.removeTarget(d.id); } });
    const tick = (dt) => { if (d.tot) return; eat -= dt; if (eat <= 0) { eat = 4 + Math.random() * 5; d.setZustand(d.zustand === 'idle' ? 'fressen' : 'idle'); } };
    kit.onUpdate(tick);
    const loot = { id: d.id, type: 'tier', object: d.group, radius: 3, pickHeight: 1.2, label: () => 'Beute nehmen (Hirsch)', enabled: () => d.tot && !d.looted && d.fertig,
      onInteract: () => { d.looted = true; d.group.visible = false; game.give(0, 3); kit.toast('+3 Felle', 1800); kit.events.emit('loot'); setTimeout(() => { d.dispose(); spawnDeer(); }, 45000); } };
    kit.interact.register(loot);
    kit.events.on('jagd:gefallen', (e) => { if (e && e.id === d.id) d.fertig = true; });
    if (params.has('test')) window.__uhirsch = d;
    return d;
  };
  spawnDeer();
}
// V5 (Toolbot): Reise Erde <-> alte Antike-Welt per Galeere ohne Neuladen. Start: kit.events 'reise:start' { nach }, Ankunft: 'reise:ankunft' { welt }
// V5 · Geschichte (Shiva, src/dialogues): Gespräche laufen im Dialog der Welt, in der man gerade ist (Erde: `dialog`, alte Antike-Welt: der Dialog der Welten-Mechanik)
let v5welten = null;
const storyDialog = () => (kit.welt === 'antike' && v5welten && v5welten.antike && v5welten.antike.dialog) || dialog;
function openStory(tree) { const d = storyDialog(); if (!tree || !d) return false; if (d.isOpen) d.close(); d.setTree(tree); d.open(); return true; }
v5welten = WORLD === 'erde' ? createWeltenV5(kit, { game, figure: chakraFigure, companions: v4comp, ross: () => v5ross, setLook, wireBewohner, busy: () => !!(dialog && dialog.isOpen),
  // Kapitän am Anleger: Gespräch (Hafen-Baum der Welt, in der man steht); die Fahrt startet erst über die Dialog-Aktion schiffReise
  onKapitaen: (nach) => openStory(V5.baum(nach, 'hafen')), lookPreset: () => (v4wandel.active || (tbWandel && tbWandel.aktiv) ? 'antike' : 'nordisch') }) : null;
if (v5welten) window.travelToAntike = () => v5welten.reise('antike');
if (params.has('test')) window.__uv5 = v5welten;
// V6: Konturen an animierten Figuren; Weltwahl direkt nach dem Laden (Antike: Wechsel ohne Fahrt an den Anleger der Antike)
const v6konturen = createKonturen(kit);
const v6weltwahl = createWeltwahl({ params,
  onOffen: () => { kit.input.enabled = false; kit.controller.stop(); },
  onWahl: (w) => {
    kit.input.enabled = !$('select') || $('select').hidden; // Figurwahl offen: sie gibt die Steuerung beim Schließen frei
    if (w.welt === 'antike' && v5welten && kit.welt !== 'antike') v5welten.reise('antike', { sofort: true, quelle: 'start' });
  } });
// V6: Sokrates-Gespräch (freie Darstellung): Kamera fährt leicht heran und blickt zu ihm, danach zurück. Leichtmodus: ohne Unschärfe (CSS).
document.body.classList.toggle('v6-lite', !!Q.lite);
let v6kamera = null;
kit.events.on('dialog:open', (p = {}) => {
  document.body.classList.toggle('v6-lite', !!Q.lite);
  const tr = p.treeId && getTree(p.treeId); if (!tr || tr.anzeige !== 'frei' || v6kamera) return;
  const c = kit.cam; v6kamera = { d: c.distance, yaw: c.yaw };
  c.distance = Math.max(2.4, c.distance * 0.55);
  const it = kit.interact.items.get('v5-sokrates');
  if (it) { const pp = kit.player.position; c.yaw = Math.atan2(pp.x - it.x, pp.z - it.z); }
});
kit.events.on('dialog:close', () => { if (!v6kamera) return; kit.cam.distance = v6kamera.d; v6kamera = null; });
if (params.has('test')) window.__uv6 = { weltwahl: v6weltwahl, konturen: v6konturen, comic: COMIC, cel: applyCelShading() };
// V5 · Geschichte der Überfahrt: Stand im bestehenden Spielstand (visited), keine neuen Schlüssel. Aktiv: visited.<id>_aktiv, erledigt: visited.<id>
kit.events.on('quest:update', (p) => { if (!p || !/^v[56]_/.test(p.id || '')) return; const s = game.state(); s.visited[p.status === 'done' ? p.id : `${p.id}_aktiv`] = true;
  // Rollenwechsel: die aktuelle Rolle steht in visited.v5_rolle_aktiv ('pausiert' ändert nur die Anzeige)
  const rm = /^v5_rolle_(schueler|haendler|waechter)$/.exec(p.id); if (rm && p.status === 'aktiv') s.visited.v5_rolle_aktiv = rm[1];
  game.give(0, 0); });
// Start der Fahrt: an Bord den Reise-Baum zeigen (Baum der Welt, in der man gerade ist)
// V6: Start in der Antike über die Weltwahl (quelle 'start') ist keine Fahrt der Geschichte: kein Bord- und kein Ankunftsgespräch
kit.events.on('reise:start', (p = {}) => { if (p.quelle === 'start') return; const t = V5.baum(p.nach, 'reise'); if (t) setTimeout(() => { const d = storyDialog(); if (d && !d.isOpen) openStory(t); }, 0); });
// Ankunft ({ welt }): Reise-Gespräch schließen, Aufträge melden, Ankunftsbaum der Zielwelt zeigen
kit.events.on('reise:ankunft', (p = {}) => {
  if (p.quelle === 'start') return;
  const a = V5.ankunft(p); if (!a) return;
  if (dialog && dialog.isOpen) dialog.close(); if (v5welten && v5welten.antike && v5welten.antike.dialog && v5welten.antike.dialog.isOpen) v5welten.antike.dialog.close();
  for (const q of a.auftraege) kit.events.emit('quest:update', q);
  openStory(a.baum);
});
// Ankunftsbaum der alten Antike-Welt zu Ende gesprochen (oder mit Esc beendet): v5_ankunft erledigt
kit.events.on('dialog:close', (p = {}) => { if (p && p.treeId === V5.ablauf.antike.ankunft) kit.events.emit('quest:update', { id: 'v5_ankunft', status: 'done' }); });
// Agora (Toolbot-Ereignisse) -> Aufträge; Zuordnung in v5StadtAuftraege (src/dialogues/index.js). rolle:gewaehlt kommt aus der Dialog-Aktion (welten-v5.js)
for (const ev of ['tempel:oben', 'geist:begegnet', 'rolle:gewaehlt', 'ross:aufgesessen', 'schatz:gefunden']) kit.events.on(ev, (p = {}) => { for (const u of v5StadtAuftraege(ev, p)) kit.events.emit('quest:update', u); });
v4mission = createMission(kit, { game, wandel: v4wandel, hut: HUT_DEFAULT, busy: () => !!(dialog && dialog.isOpen),
  // Wahl auch im Händler-Baum merken: so zeigt er nach der Wahl über den Bildschirm den Nach-Wahl-Zweig
  onChoice: (c) => { if (dialog && dialog.setFlag) { dialog.setFlag('wahlGetroffen'); dialog.setFlag(c === 'erde' ? 'wahlErde' : 'wahlAntike'); } } });
// HUD (Shiva): Chakren, Aufträge, Gesprächs-Rückmeldung. Hört auf kit.events, nur DOM. Antike-Aufträge: Oliven (kein Marmorbruch auf dieser Karte)
const v4hud = mountHud(kit, { world: WORLD === 'erde' && game.state().m && game.state().m.choice === 'antike' ? 'antike' : WORLD, chakras, figure: chakraFigure, state: v4dialogState, quests: v4Quests });
{ const m = game.state().m; if (m.choice === 'erde') v4hud.questHud && v4hud.questHud.setStatus('v4_orden', game.state().visited.orden ? 'done' : 'aktiv'); if (m.choice === 'antike') v4hud.refresh(); }
kit.events.on('ordenFound', () => kit.events.emit('quest:update', { id: 'v4_orden', status: 'done' }));
// V5: weißes Ross (nur Erde-Karte, auch nach dem Wandel), vor der Figur am Start, auf Land
const v5ross = WORLD === 'erde' ? createRoss(kit, { hero, isLand: (x, z) => istLand(kit, x, z), otherRiding: () => !!(v4comp && v4comp.riding), busy: () => !!(dialog && dialog.isOpen) }) : null;
if (params.has('test')) window.__uv4v = { hud: v4hud, weap: v4weap, mission: v4mission, wandel: v4wandel, game, ross: v5ross };

// Raumschiff-Reise: Landung nach dem Weltwechsel, Testzugriff
if (ARRIVAL) playArrival(WORLD, { lite: Q.lite });
if (params.has('test')) window.__uv4 = { char: v4char, comp: v4comp, look: v4look, hero, savedFigure };
if (params.has('test')) window.__uworld = { current: WORLD, arrival: ARRIVAL, travelToAntike, travelToEarth, canTravelToAntike, hooks: antikeHooks, dialog, chakras, chakraFigure, orden };

// Ladeanzeige weg, sobald das erste Bild steht
(function waitFirst() { if (kit.stats().frames > 1) { $('loading').classList.add('gone'); setTimeout(() => $('loading').remove(), 500); } else requestAnimationFrame(waitFirst); })();

// Service Worker (nur über https/localhost, nicht im Test)
if ('serviceWorker' in navigator && !params.has('test') && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
