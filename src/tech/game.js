// Spielinhalt V3 (offene Karte): Händler mit Ausrüstung, Holz sammeln, Bogenjagd, Aufträge, Aussichtspunkt,
// Raumschiff (gesperrt, bis 3 Felle + 1 Handel + 5 Holz) -> frei über die Erde fliegen -> „Nach Antike fliegen“ (src/tech/ship.js).
// Nur Spielressourcen (Holz, Felle, Federn, Gold-Münzen), kein echtes Geld.
import * as THREE from 'three';
import { AnimalSystem } from './animals.js';
import { createShop, previewAxe, previewBow, previewSword, previewArrows, RES_ICON } from './shop.js';
import { loadModel } from './assets.js';

const SAVE = 'universal-v4-save-1';

const CSS = `
.ug-res{font-family:system-ui,-apple-system,sans-serif;color:#eef0f4;position:fixed;top:calc(env(safe-area-inset-top,0px) + 34px);left:calc(env(safe-area-inset-left,0px) + 10px);z-index:19;padding:8px 11px;font-size:13px;line-height:1.5;max-width:min(230px,52vw);pointer-events:auto}
.ug-res b{color:#fff}.ug-res .row{display:flex;gap:8px;flex-wrap:wrap}.ug-res .row span{display:inline-flex;align-items:center;gap:3px}.ug-res svg{width:15px;height:15px;flex:none}.ug-res ul{list-style:none;margin:4px 0 0;padding:0;font-size:12px;color:#cfd3da}.ug-res li.done{color:#8fcf6a;text-decoration:line-through}
.ug-res button{background:none;border:0;color:#cfd3da;font-size:12px;padding:4px 0 0;text-decoration:underline;cursor:pointer}
.ug-res.min ul{display:none}
.ug-ov{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.6);padding:16px}
.ug-ov[hidden]{display:none}
.ug-box{width:min(420px,100%);max-height:86vh;overflow:auto;padding:16px;color:#eef0f4;font-family:system-ui,-apple-system,sans-serif}
.ug-box h2{margin:0 0 4px;font-size:19px}.ug-box p{margin:0 0 10px;font-size:14px;color:#cfd3da}
.ug-item{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid rgba(255,255,255,.16);border-radius:10px;margin-bottom:8px}
.ug-item div{flex:1;font-size:14px}.ug-item small{display:block;color:#b8bcc4}
.ug-item button,.ug-close{height:42px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:#e8c25a;color:#141414;font-weight:700;font-size:14px;cursor:pointer}
.ug-item button[disabled]{background:rgba(255,255,255,.1);color:#9aa0a8}
.ug-close{width:100%;background:rgba(255,255,255,.1);color:#fff;margin-top:4px}
@media (max-width:600px){.ug-res{font-size:12px;max-width:46vw}}
`;
export const GAME_CSS = CSS; // auch für die Antike (gleiche Anzeige-Stile)
// Händler V4: Tausch gegen Gold oder Holz (zwei Karten je Ware). gives = was im Besitz landet, add = Menge für Verbrauchsware
const UPG = [
  { id: 'pfeile_gold', name: '10 Pfeile', what: 'Zehn Pfeile aus Eschenholz mit Federn. Für 20 Gold.', need: { gold: 20 }, repeat: true, add: { pfeile: 10 } },
  { id: 'pfeile_holz', name: '10 Pfeile · Holz', what: 'Zehn Pfeile, bezahlt mit Holz.', need: { holz: 40 }, repeat: true, add: { pfeile: 10 } },
  { id: 'bogen', name: 'Langbogen', what: 'Pfeile fliegen schneller und weiter. Für 80 Gold.', need: { gold: 80 }, gives: 'bogen' },
  { id: 'bogen_holz', name: 'Langbogen · Holz', what: 'Der Langbogen, bezahlt mit Holz.', need: { holz: 150 }, gives: 'bogen' },
  { id: 'schwert', name: 'Eisenschwert', what: 'Eine scharfe Klinge für den Nahkampf. Für 90 Gold.', need: { gold: 90 }, gives: 'schwert' },
  { id: 'schwert_holz', name: 'Eisenschwert · Holz', what: 'Das Eisenschwert, bezahlt mit Holz.', need: { holz: 160 }, gives: 'schwert' },
  { id: 'axt', name: 'Bessere Axt', what: 'Doppelt so viel Holz pro Baum. Für 30 Gold.', need: { gold: 30 }, gives: 'axt' },
];
const SELL = { fell: 8, federn: 3 }; // Gold-Münzen je Stück (nur im Spiel)
export const LAUNCH_NEED = { fell: 3, trade: 1, holz: 5 }; // nur noch für den alten Gesprächsbaum
const prog = (s) => ({ fell: Math.min(LAUNCH_NEED.fell, s.total.fell || 0), trade: Math.min(LAUNCH_NEED.trade, s.trades || 0), holz: Math.min(LAUNCH_NEED.holz, s.total.holz || 0) });
const launchReady = () => false;
// Auftrag V5: einmal beim Händler handeln, einmal Holz sammeln UND einen Trainingspfeil schießen. Danach die Wahl: Erde bleiben oder in die Antike.
const OLIVES_NEED = 5;
const QUESTS = [
  { id: 'handel', text: (s) => `Beim Händler handeln ${s.m.trade ? 1 : 0}/1`, ok: (s) => !!s.m.trade, show: (s) => !s.m.choice },
  { id: 'holz', text: (s) => `Einen Baum fällen oder Holz sammeln ${s.m.holz ? 1 : 0}/1`, ok: (s) => !!s.m.holz, show: (s) => !s.m.choice },
  { id: 'pfeil', text: (s) => `Einen Trainingspfeil schießen ${s.m.hit ? 1 : 0}/1`, ok: (s) => !!s.m.hit, show: (s) => !s.m.choice },
  { id: 'orden', text: () => 'Entdecke die schwarze Hütte im Nordwesten', ok: (s) => !!s.visited.orden, show: (s) => s.m.choice === 'erde' },
  { id: 'oliven', text: (s) => `Oliven sammeln ${Math.min(OLIVES_NEED, s.total.oliven || 0)}/${OLIVES_NEED}`, ok: (s) => (s.total.oliven || 0) >= OLIVES_NEED, show: (s) => s.m.choice === 'antike' },
];

/**
 * @param {ReturnType<import('./index.js').createGameKit>} kit
 * @param {{playFlightAnimation?:(done:()=>void)=>void, npc?:(kind:string)=>{group:THREE.Object3D, update?:Function, play?:Function}, onUpgrade?:(id:string)=>void, onUnlock?:(id:string)=>void}} o
 */
export function startGame(kit, o = {}) {
  const { terrain, map, interact, bow, hud, controller, player } = kit; const Z = terrain.zones, H = terrain.getHeightAt;
  if (!document.getElementById('ug-css')) { const st = document.createElement('style'); st.id = 'ug-css'; st.textContent = CSS; document.head.appendChild(st); }
  let s = load();
  function load() { try { const v = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (v && v.v === 1) { v.m ||= { trade: false, hit: false, choice: null }; v.res.pfeile ??= 0; v.res.oliven ??= 0; v.total.oliven ??= 0; return v; } } catch (_) { /* neu */ } return { v: 1, res: { holz: 500, gold: 300, fell: 0, federn: 0, pfeile: 12, oliven: 0 }, total: { holz: 0, fell: 0, federn: 0, oliven: 0 }, upg: [], visited: {}, unlocked: {}, m: { trade: false, hit: false, choice: null } }; }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (_) { /* privat */ } }

  // ---------- Kulisse: Dorf, Händlerstand, Auftragstafel, Landeplatz ----------
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const scene = kit.scene, add = (m, x, z, y = 0, ry = 0) => { m.position.set(x, H(x, z) + y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const V = Z.village;
  function house(x, z, ry, w = 5, d = 4, c = '#b9a582') {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, d), lam(c)); wall.position.y = 1.4; wall.castShadow = wall.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.78, 2, 4, 1).rotateY(Math.PI / 4).scale(w / d * 1.05, 1, 1.05), lam('#6e3b2a')); roof.position.y = 3.8; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.1), lam('#4a3020')); door.position.set(0, 0.85, d / 2 + 0.03);
    g.add(wall, roof, door); add(g, x, z, -0.1, ry); kit.controller.colliders.push({ x, z, r: Math.max(w, d) * 0.55 }); return g;
  }
  house(V.x - 14, V.z - 10, 0.3); house(V.x + 15, V.z - 8, -0.4, 6, 4.5, '#a89878'); house(V.x - 16, V.z + 12, 2.6, 4.5, 4); house(V.x + 13, V.z + 14, 3.6, 5, 4, '#c4b08a');
  // Händlerstand
  const stall = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.15, 2.2), lam('#8a2f2a')); top.position.y = 2.5; top.rotation.x = 0.12;
  const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 1.0), lam('#7a5a3a')); table.position.set(0, 0.45, 0.6);
  for (const [px, pz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 1.0], [1.6, 1.0]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), lam('#4a3020')); p.position.set(px, 1.25, pz); stall.add(p); }
  stall.add(top, table); const T0 = { x: V.x + 4, z: V.z - 2 }; add(stall, T0.x, T0.z, 0, Math.PI);
  kit.controller.colliders.push({ x: T0.x, z: T0.z, r: 1.6 });
  // Auftragstafel
  const board = new THREE.Group(); const bp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.1), lam('#8a6a40')); bp.position.y = 1.5;
  for (const px of [-0.7, 0.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6), lam('#4a3020')); p.position.set(px, 1.05, -0.06); board.add(p); }
  for (let i = 0; i < 3; i++) { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), lam('#efe6d0')); n.position.set(-0.45 + i * 0.45, 1.5, 0.06); n.rotation.z = (i - 1) * 0.08; board.add(n); }
  board.add(bp); const B0 = { x: V.x - 5, z: V.z - 3 }; add(board, B0.x, B0.z, 0, 0.4);
  // Lagerfeuer
  const fire = makeFlames(); add(fire, V.x, V.z + 3, 0.05); fire.castShadow = false;
  loadModel('feuerstelle').then((g) => { const m = g.scene; m.scale.setScalar(1.6); m.traverse((x) => { if (x.isMesh) x.receiveShadow = x.castShadow = true; }); add(m, V.x, V.z + 3, 0); }).catch(() => {});
  const fireLight = new THREE.PointLight('#ff9a40', 3, 14, 2); fireLight.position.set(V.x, H(V.x, V.z + 3) + 1.5, V.z + 3); scene.add(fireLight);
  // Aussichtspunkt: Steinring + Fahnenmast
  const VP = Z.viewpoint; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), lam('#8a8680')); add(r, VP.x + Math.cos(a) * 4, VP.z + Math.sin(a) * 4, 0.2); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), lam('#5a4128')); add(mast, VP.x, VP.z, 2);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshLambertMaterial({ color: '#c9a75a', side: THREE.DoubleSide })); add(flag, VP.x + 0.7, VP.z, 3.5);
  // Landeplatz mit Raumschiff (Schiff selbst: ship.js). Gesperrt = rotes Kraftfeld um das Schiff
  const ST = Z.station, station = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.5, 0.6, 28), lam('#9aa0a8')); pad.position.y = 0.3;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.14, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9a24e' })); ring.position.y = 0.66;
  const field = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 6, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5050', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); field.position.y = 3;
  // V4: kein Raumschiff mehr (Landeplatz bleibt frei)
  // Gebiet „Zukunft 1“ (lila Planet): geparkt, bleibt verborgen und gesperrt
  const F1 = Z.future1;

  // ---------- Figuren ----------
  const npcs = [];
  const mkNpc = (kind) => (o.npc ? o.npc(kind) : { group: capsule(kind === 'haendler' ? '#8a6a40' : '#7a8aa0') });
  const trader = mkNpc('haendler'); trader.group.position.set(T0.x, H(T0.x, T0.z + 2.2), T0.z + 2.2); trader.group.rotation.y = 0; scene.add(trader.group); npcs.push(trader);

  // ---------- Karte ----------
  map.lockedHint = 'Gesperrt – du brauchst 3 Felle, 1 Handel und 5 gesammeltes Holz (siehe Aufträge).';
  map.addMarker({ id: 'haendler', type: 'haendler', label: 'Händler', x: T0.x, z: T0.z });
  map.addMarker({ id: 'auftraege', type: 'auftrag', label: 'Aufträge', x: B0.x, z: B0.z });
  map.addMarker({ id: 'holz', type: 'holz', label: 'Holz (Wald)', x: Z.forest.x, z: Z.forest.z });
  map.addMarker({ id: 'jagd', type: 'jagd', label: 'Jagdgebiet', x: Z.hunting.x, z: Z.hunting.z });
  map.addMarker({ id: 'aussicht', type: 'aussicht', label: 'Aussichtspunkt', x: VP.x, z: VP.z });
  map.addArea({ id: 'zukunft1', label: 'Zukunft 1', x: F1.x, z: F1.z, r: F1.r * 1.25, hidden: true });
  controller.block('zukunft1', F1.x, F1.z, F1.r * 1.3);
  controller.onBlocked = (b) => { if (b.id === 'zukunft1') blockedMsg(); };
  let lastBlocked = 0; function blockedMsg() { const t = performance.now(); if (t - lastBlocked > 3000) { lastBlocked = t; hud.toast('Dieses Gebiet ist noch verborgen.'); } }

  // ---------- Händler (filmischer Ausrüstungs-Bildschirm) ----------
  const afford = (u) => Object.entries(u.need).every(([k, n]) => (s.res[k] || 0) >= n);
  const shop = createShop({
    kit, state: () => s, upgrades: UPG,
    buy(id) {
      const u = UPG.find((x) => x.id === id); const own = u && !u.repeat && s.upg.includes(u.gives || u.id); if (!u || own || !afford(u)) return false;
      for (const [k, n] of Object.entries(u.need)) s.res[k] -= n;
      if (u.repeat) for (const [k, n] of Object.entries(u.add)) s.res[k] = (s.res[k] || 0) + n; else s.upg.push(u.gives || u.id);
      if ((u.gives || u.id) === 'bogen') bow.speed = 62;
      s.trades = (s.trades || 0) + 1; s.m.trade = true; save(); o.onUpgrade && o.onUpgrade(u.gives || u.id); kit.events.emit('trade', u.id); hud.toast(`${u.name} erhalten`); refresh(); return true;
    },
    sell(kind) { const n = s.res[kind] || 0; if (!n) return; s.res[kind] = 0; s.res.gold += n * SELL[kind]; s.trades = (s.trades || 0) + 1; s.m.trade = true; save(); refresh(); kit.events.emit('trade', 'sell'); hud.toast(`+${n * SELL[kind]} Gold`); },
    preview: (id) => (o.preview && o.preview(id)) || (id === 'axt' ? previewAxe() : /^bogen/.test(id) ? previewBow() : /^schwert/.test(id) ? previewSword() : previewArrows()),
    onClose: () => { kit.input.enabled = true; },
  });
  function openShop() { shop.open(); kit.input.enabled = false; controller.stop(); trader.play && trader.play('Interact', 1.8); }
  const closeShop = () => shop.close();
  if (s.upg.includes('bogen')) bow.speed = 62;
  interact.register({ id: 'haendler', type: 'haendler', object: trader.group, radius: 3.4, label: 'Mit dem Händler handeln', onInteract: openShop });

  // ---------- Aufträge ----------
  interact.register({ id: 'auftraege', type: 'auftrag', x: B0.x, z: B0.z, radius: 2.6, label: 'Aufträge ansehen', onInteract: () => { res.classList.remove('min'); const n = QUESTS.find((q) => !q.ok(s)); hud.toast(n ? `Nächster Auftrag: ${n.text(s)}` : 'Alle Aufträge erledigt!', 3000); } });

  // ---------- Holz ----------
  const forestTrees = terrain.trees.list.filter((t) => t.forest || Math.hypot(t.x - V.x, t.z - V.z) < 70);
  for (const t of forestTrees) {
    interact.register({ id: 'baum' + t.i, type: 'baum', x: t.x, z: t.z, radius: 2.4, pickHeight: 2, label: 'Holz sammeln', enabled: () => t.alive,
      onInteract: () => {
        const n = s.upg.includes('axt') ? 2 : 1; s.res.holz += n; s.total.holz += n; save();
        player.userData.play && player.userData.play('Chop');
        terrain.trees.setTreeAlive(t, false); setTimeout(() => terrain.trees.setTreeAlive(t, true), 90000);
        hud.toast(`+${n} Holz`); refresh(); kit.events.emit('wood', n);
        // V5: Erde-Auftrag, Schritt „Holz“ (Baum gefällt bzw. Holz gesammelt)
        kit.events.emit('holz:gesammelt', { n, baum: t.i });
      } });
  }

  // ---------- Jagd: Rehe, Hasen, Krähen (CC0-Modelle) ----------
  const animals = new AnimalSystem(kit, { onLoot: (items, a) => {
    const txt = []; for (const [k, n] of Object.entries(items)) { s.res[k] = (s.res[k] || 0) + n; s.total[k] = (s.total[k] || 0) + n; txt.push(`+${n} ${k === 'fell' ? (n > 1 ? 'Felle' : 'Fell') : 'Federn'}`); }
    save(); refresh(); hud.toast(txt.join(' · ')); kit.events.emit('loot', items, a);
  } });
  kit.animals = animals;

  // ---------- Raumschiff ----------
  // Einsteigen (nach Freischaltung), frei über die Erde fliegen, landen, „Nach Antike fliegen“ -> window.travelToAntike() (ship.js).
  // Kein Start ins All. Die Flug-Animation lässt sich ersetzen: kit.playFlightAnimation = (done) => {...} oder startGame(kit, { playFlightAnimation }).
  const ship = null; // V4: keine Raumreise, die Antike ist ein Weltwechsel auf derselben Karte (src/v4/wandel.js)
  function checkUnlock() { refresh(); }

  // ---------- Anzeige ----------
  const res = document.createElement('div'); res.className = 'ug-res uvt-glass' + (matchMedia('(max-width:600px), (max-height:500px) and (pointer:coarse)').matches ? ' min' : ''); document.body.appendChild(res);
  res.addEventListener('click', (e) => { if (e.target.closest('button')) { res.classList.toggle('min'); refresh(); } });
  const chip = (k, label, n) => `<span data-res="${k}">${RES_ICON[k] || ''}<b>${n}</b> ${label}</span>`;
  function refresh() {
    const r = s.res, antike = s.m.choice === 'antike';
    res.innerHTML = `<div class="row">${chip('gold', 'Gold', r.gold)}${chip('holz', 'Holz', r.holz)}${chip('pfeile', 'Pfeile', r.pfeile || 0)}${r.fell ? chip('fell', 'Felle', r.fell) : ''}${r.federn ? chip('federn', 'Federn', r.federn) : ''}${antike || r.oliven ? chip('oliven', 'Oliven', r.oliven || 0) : ''}</div>
      <button type="button">Aufträge ${res.classList.contains('min') ? 'zeigen' : 'ausblenden'}</button>`;
  }
  refresh();

  kit.onUpdate((dt) => {
    const p = player.position;
    if (!s.visited.blick && Math.hypot(p.x - VP.x, p.z - VP.z) < VP.r) { s.visited.blick = true; save(); hud.toast('Aussichtspunkt erreicht – was für ein Blick!'); refresh(); }
    animals.update(dt);
    fire.userData.update(dt); fireLight.intensity = 2.6 + Math.sin(performance.now() / 70) * 0.5;
    for (const n of npcs) n.update && n.update(dt, 0);
  });

  // Bereiche, die frei bleiben (für Zusatzfiguren): Start, Händler, Tafel, Feuer, Aussichtspunkt, Landeplatz
  const keepOut = [{ x: kit.player.position.x, z: kit.player.position.z, r: 7 }, { x: T0.x, z: T0.z + 1, r: 7 }, { x: B0.x, z: B0.z, r: 5 }, { x: V.x, z: V.z + 3, r: 5 },
    { x: VP.x, z: VP.z, r: 7.5 }, { x: ST.x, z: ST.z, r: 12 }];
  const api = { keepOut, launchReady: () => launchReady(s), progress: () => prog(s), checkUnlock, ship, state: () => s, refresh, openShop, closeShop, shop, animals, trader, reset() { localStorage.removeItem(SAVE); location.reload(); },
    give(h, f, g = 0, fe = 0) { s.res.holz += h; s.res.fell += f; s.res.gold += g; s.res.federn += fe; save(); refresh(); }, upgrades: UPG, quests: QUESTS };
  if (kit.input && new URLSearchParams(location.search).has('test')) window.__ugame = api;
  return api;
}
function capsule(color) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.0, 4, 10), new THREE.MeshLambertMaterial({ color })); b.position.y = 0.85; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: '#e0c0a0' })); h.position.y = 1.75; g.add(h); return g;
}

// Lagerfeuer: gekreuzte Flammen-Flächen mit Farbverlauf (Shader) + Funken
function makeFlames() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT; varying vec2 vUv;
      float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float sn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(n(i),n(i+vec2(1,0)),f.x), mix(n(i+vec2(0,1)),n(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 uv = vUv; float w = 1.0 - abs(uv.x - 0.5) * 2.0;
        float fl = sn(vec2(uv.x * 4.0, uv.y * 3.0 - uT * 3.2)) * 0.6 + sn(vec2(uv.x * 9.0, uv.y * 6.0 - uT * 5.0)) * 0.4;
        float shape = smoothstep(0.0, 0.5, w * (1.15 - uv.y) - fl * 0.45 * uv.y);
        vec3 c = mix(vec3(1.0,0.95,0.6), vec3(1.0,0.35,0.05), smoothstep(0.1, 0.8, uv.y));
        gl_FragColor = vec4(c * shape * 1.6, shape * (1.0 - uv.y)); }` });
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.4), mat); p.position.y = 0.7; p.rotation.y = (i / 3) * Math.PI; g.add(p); }
  const N = 40, pos = new Float32Array(N * 3), life = new Float32Array(N);
  for (let i = 0; i < N; i++) life[i] = Math.random();
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffb24a', size: 0.06, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(pts);
  g.userData.update = (dt) => {
    mat.uniforms.uT.value += dt;
    for (let i = 0; i < N; i++) { life[i] += dt * (0.35 + (i % 5) * 0.06); if (life[i] > 1) life[i] -= 1; const l = life[i];
      pos[i * 3] = Math.sin(i * 7.1 + l * 4) * 0.25 * l; pos[i * 3 + 1] = 0.3 + l * 2.6; pos[i * 3 + 2] = Math.cos(i * 3.7 + l * 3) * 0.25 * l; }
    pg.attributes.position.needsUpdate = true;
  };
  return g;
}
