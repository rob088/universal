// Spielinhalt V2 (offene Karte): Händler mit Ausrüstung, Holz sammeln, Bogenjagd, Aufträge, Aussichtspunkt,
// gesperrte Raumstation -> danach Gebiet „Zukunft 1“. Nur Spielressourcen (Holz, Felle), kein Geld, keine Preise.
import * as THREE from 'three';

const SAVE = 'universal-v2-save-1';
const CSS = `
.ug-res{font-family:system-ui,-apple-system,sans-serif;color:#eef0f4;position:fixed;top:calc(env(safe-area-inset-top,0px) + 34px);left:calc(env(safe-area-inset-left,0px) + 10px);z-index:19;padding:8px 11px;font-size:13px;line-height:1.5;max-width:min(230px,52vw);pointer-events:auto}
.ug-res b{color:#fff}.ug-res .row{display:flex;gap:10px;flex-wrap:wrap}.ug-res ul{list-style:none;margin:4px 0 0;padding:0;font-size:12px;color:#cfd3da}.ug-res li.done{color:#8fcf6a;text-decoration:line-through}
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
const UPG = [
  { id: 'axt', name: 'Bessere Axt', what: 'Doppelt so viel Holz pro Baum', need: { holz: 3, fell: 0 } },
  { id: 'bogen', name: 'Langbogen', what: 'Pfeile fliegen weiter und schneller', need: { holz: 4, fell: 1 } },
  { id: 'ruestung', name: 'Lederrüstung', what: 'Neue Kleidung für die Figur', need: { holz: 4, fell: 2 } },
];
const QUESTS = [
  { id: 'holz3', text: 'Sammle 3 Holz im Wald', ok: (s) => s.total.holz >= 3 },
  { id: 'jagd1', text: 'Jage ein Tier mit dem Bogen', ok: (s) => s.total.fell >= 1 },
  { id: 'upg2', text: 'Werte 2 Ausrüstungen beim Händler auf', ok: (s) => s.upg.length >= 2 },
  { id: 'blick', text: 'Besuche den Aussichtspunkt', ok: (s) => s.visited.blick },
  { id: 'station', text: 'Betritt die Raumstation', ok: (s) => s.visited.station },
];

/**
 * @param {ReturnType<import('./index.js').createGameKit>} kit
 * @param {{npc?:(kind:string)=>{group:THREE.Object3D, update?:Function, play?:Function}, onUpgrade?:(id:string)=>void, onUnlock?:(id:string)=>void}} o
 */
export function startGame(kit, o = {}) {
  const { terrain, map, interact, bow, hud, controller, player } = kit; const Z = terrain.zones, H = terrain.getHeightAt;
  if (!document.getElementById('ug-css')) { const st = document.createElement('style'); st.id = 'ug-css'; st.textContent = CSS; document.head.appendChild(st); }
  let s = load();
  function load() { try { const v = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (v && v.v === 1) return v; } catch (_) { /* neu */ } return { v: 1, res: { holz: 0, fell: 0 }, total: { holz: 0, fell: 0 }, upg: [], visited: {}, unlocked: {} }; }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (_) { /* privat */ } }

  // ---------- Kulisse: Dorf, Händlerstand, Auftragstafel, Raumstation, Zukunft 1 ----------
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
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 7), new THREE.MeshBasicMaterial({ color: '#ffa040' })); add(fire, V.x, V.z + 3, 0.5);
  const fireLight = new THREE.PointLight('#ff9a40', 3, 14, 2); fireLight.position.set(V.x, H(V.x, V.z + 3) + 1.5, V.z + 3); scene.add(fireLight);
  // Aussichtspunkt: Steinring + Fahnenmast
  const VP = Z.viewpoint; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), lam('#8a8680')); add(r, VP.x + Math.cos(a) * 4, VP.z + Math.sin(a) * 4, 0.2); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), lam('#5a4128')); add(mast, VP.x, VP.z, 2);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshLambertMaterial({ color: '#c9a75a', side: THREE.DoubleSide })); add(flag, VP.x + 0.7, VP.z, 3.5);
  // Raumstation: Startturm mit Kuppel, gesperrt = rotes Kraftfeld
  const ST = Z.station, station = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.5, 0.6, 28), lam('#9aa0a8')); pad.position.y = 0.3;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 0.6, roughness: 0.35 })); tower.position.y = 8.6;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3, 18, 10, 0, 6.283, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7fc4ff', metalness: 0.3, roughness: 0.15, emissive: '#1a3a5a' })); dome.position.y = 16.6;
  const field = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 7, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5050', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); field.position.y = 3.5;
  station.add(pad, tower, dome, field); add(station, ST.x, ST.z, 0);
  // Zukunft 1: leuchtende Kristalle, erst sichtbar nach Freischaltung
  const F1 = Z.future1, future = new THREE.Group(); future.visible = false;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, r = 8 + (i % 3) * 7; const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.2 + (i % 3), 0), new THREE.MeshStandardMaterial({ color: '#c79bff', emissive: '#6a3cff', emissiveIntensity: 0.9, roughness: 0.2 })); c.scale.y = 2.2; c.position.set(F1.x + Math.cos(a) * r, H(F1.x + Math.cos(a) * r, F1.z + Math.sin(a) * r) + 2, F1.z + Math.sin(a) * r); future.add(c); }
  scene.add(future);

  // ---------- Figuren ----------
  const npcs = [];
  const mkNpc = (kind) => (o.npc ? o.npc(kind) : { group: capsule(kind === 'haendler' ? '#8a6a40' : '#7a8aa0') });
  const trader = mkNpc('haendler'); trader.group.position.set(T0.x, H(T0.x, T0.z + 2.2), T0.z + 2.2); trader.group.rotation.y = 0; scene.add(trader.group); npcs.push(trader);

  // ---------- Karte ----------
  map.lockedHint = 'Gesperrt – erst 2 Ausrüstungen beim Händler aufwerten.';
  map.addMarker({ id: 'haendler', type: 'haendler', label: 'Händler', x: T0.x, z: T0.z });
  map.addMarker({ id: 'auftraege', type: 'auftrag', label: 'Aufträge', x: B0.x, z: B0.z });
  map.addMarker({ id: 'holz', type: 'holz', label: 'Holz (Wald)', x: Z.forest.x, z: Z.forest.z });
  map.addMarker({ id: 'jagd', type: 'jagd', label: 'Jagdgebiet', x: Z.hunting.x, z: Z.hunting.z });
  map.addMarker({ id: 'aussicht', type: 'aussicht', label: 'Aussichtspunkt', x: VP.x, z: VP.z });
  map.addMarker({ id: 'raumstation', type: 'station', label: 'Raumstation', x: ST.x, z: ST.z, locked: true });
  map.addMarker({ id: 'zukunft1', type: 'zukunft', label: 'Zukunft 1', x: F1.x, z: F1.z, hidden: true });
  map.addArea({ id: 'zukunft1', label: 'Zukunft 1', x: F1.x, z: F1.z, r: F1.r * 1.25, hidden: true });
  controller.block('zukunft1', F1.x, F1.z, F1.r * 1.3);
  controller.onBlocked = (b) => { if (b.id === 'zukunft1') blockedMsg(); };
  let lastBlocked = 0; function blockedMsg() { const t = performance.now(); if (t - lastBlocked > 3000) { lastBlocked = t; hud.toast('Dieses Gebiet ist noch verborgen.'); } }

  // ---------- Händler ----------
  const ov = document.createElement('div'); ov.className = 'ug-ov'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="ug-box uvt-glass"><h2>Händler</h2><p>Tausche Holz und Felle gegen bessere Ausrüstung.</p><div class="ug-list"></div><button type="button" class="ug-close">Schließen</button></div>';
  document.body.appendChild(ov);
  const closeShop = () => { ov.hidden = true; kit.input.enabled = true; };
  ov.querySelector('.ug-close').addEventListener('click', closeShop);
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-upg]'); if (!b) { if (e.target === ov) closeShop(); return; }
    const u = UPG.find((x) => x.id === b.dataset.upg); if (!u || s.upg.includes(u.id) || !afford(u)) return;
    s.res.holz -= u.need.holz; s.res.fell -= u.need.fell; s.upg.push(u.id); save();
    if (u.id === 'bogen') bow.speed = 62;
    o.onUpgrade && o.onUpgrade(u.id);
    hud.toast(`${u.name} erhalten`); renderShop(); refresh(); checkUnlock();
  });
  const afford = (u) => s.res.holz >= u.need.holz && s.res.fell >= u.need.fell;
  function renderShop() {
    ov.querySelector('.ug-list').innerHTML = UPG.map((u) => {
      const have = s.upg.includes(u.id); const need = [u.need.holz ? `${u.need.holz} Holz` : '', u.need.fell ? `${u.need.fell} Fell${u.need.fell > 1 ? 'e' : ''}` : ''].filter(Boolean).join(' + ');
      return `<div class="ug-item"><div><b>${u.name}</b><small>${u.what}</small><small>Tausch: ${need}</small></div><button type="button" data-upg="${u.id}" ${have || !afford(u) ? 'disabled' : ''}>${have ? 'Hast du' : 'Aufwerten'}</button></div>`;
    }).join('');
  }
  function openShop() { renderShop(); ov.hidden = false; kit.input.enabled = false; controller.stop(); trader.play && trader.play('Talk', 2); }
  interact.register({ id: 'haendler', type: 'haendler', object: trader.group, radius: 3.4, label: 'Mit dem Händler handeln', onInteract: openShop });

  // ---------- Aufträge ----------
  interact.register({ id: 'auftraege', type: 'auftrag', x: B0.x, z: B0.z, radius: 2.6, label: 'Aufträge ansehen', onInteract: () => { res.classList.remove('min'); const n = QUESTS.find((q) => !q.ok(s)); hud.toast(n ? `Nächster Auftrag: ${n.text}` : 'Alle Aufträge erledigt!', 3000); } });

  // ---------- Holz ----------
  const forestTrees = terrain.trees.list.filter((t) => t.forest || Math.hypot(t.x - V.x, t.z - V.z) < 70);
  for (const t of forestTrees) {
    interact.register({ id: 'baum' + t.i, type: 'baum', x: t.x, z: t.z, radius: 2.4, pickHeight: 2, label: 'Holz sammeln', enabled: () => t.alive,
      onInteract: () => {
        const n = s.upg.includes('axt') ? 2 : 1; s.res.holz += n; s.total.holz += n; save();
        player.userData.play && player.userData.play('Chop');
        terrain.trees.setTreeAlive(t, false); setTimeout(() => terrain.trees.setTreeAlive(t, true), 90000);
        hud.toast(`+${n} Holz`); refresh(); kit.events.emit('wood', n);
      } });
  }

  // ---------- Jagd: Tiere im Jagdgebiet ----------
  const HZ = Z.hunting, animals = [];
  function deer() {
    const g = new THREE.Group(), m = lam('#8a5a32'), d = lam('#5a3a20');
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 4, 8).rotateX(Math.PI / 2), m); body.position.y = 1.0;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 6), m); neck.position.set(0, 1.4, 0.55); neck.rotation.x = -0.6;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.42), m); head.position.set(0, 1.72, 0.78);
    g.add(body, neck, head);
    for (const [x, z] of [[-0.2, 0.4], [0.2, 0.4], [-0.2, -0.4], [0.2, -0.4]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.85, 5), d); l.position.set(x, 0.43, z); g.add(l); }
    g.traverse((x) => { if (x.isMesh) x.castShadow = true; }); return g;
  }
  for (let i = 0; i < 6; i++) {
    const g = deer(); const a = { g, home: { x: HZ.x + (Math.random() - 0.5) * HZ.r, z: HZ.z + (Math.random() - 0.5) * HZ.r }, ph: Math.random() * 6, alive: true, id: 'tier' + i };
    g.position.set(a.home.x, H(a.home.x, a.home.z), a.home.z); scene.add(g); animals.push(a);
    bow.addTarget({ id: a.id, object: g, radius: 0.9, offsetY: 1.0, onHit: () => { if (!a.alive) return; a.alive = false; g.rotation.z = Math.PI / 2; g.position.y = H(g.position.x, g.position.z) + 0.3; hud.toast('Treffer! Hol dir das Fell.'); kit.events.emit('hit', a.id); } });
    interact.register({ id: a.id, type: 'tier', object: g, radius: 2.6, pickHeight: 1, label: () => (a.alive ? 'Bogen nutzen (F)' : 'Fell nehmen'), enabled: () => true,
      onInteract: () => {
        if (a.alive) { hud.toast('Ziele mit der Kamera und schieße mit F / Bogen-Knopf.'); return; }
        s.res.fell += 1; s.total.fell += 1; save(); hud.toast('+1 Fell'); refresh(); a.g.visible = false;
        setTimeout(() => { a.alive = true; a.g.visible = true; a.g.rotation.z = 0; }, 60000);
      } });
  }

  // ---------- Raumstation / Zukunft 1 ----------
  interact.register({ id: 'raumstation', type: 'station', x: ST.x, z: ST.z, radius: 9, label: () => (s.unlocked.station ? 'Raumstation betreten' : 'Raumstation (gesperrt)'),
    onInteract: () => {
      if (!s.unlocked.station) { hud.toast(map.lockedHint, 3000); return; }
      if (!s.visited.station) { s.visited.station = true; save(); }
      unlockFuture(); hud.toast('Zukunft 1 ist jetzt auf der Karte freigeschaltet!', 3500); refresh();
    } });
  function checkUnlock() { if (!s.unlocked.station && s.upg.length >= 2) { s.unlocked.station = true; save(); applyUnlocks(); hud.toast('Die Raumstation ist freigeschaltet!', 3500); o.onUnlock && o.onUnlock('raumstation'); } }
  function unlockFuture() { if (!s.unlocked.future) { s.unlocked.future = true; save(); o.onUnlock && o.onUnlock('zukunft1'); } applyUnlocks(); }
  function applyUnlocks() {
    if (s.unlocked.station) { map.unlockMarker('raumstation'); field.visible = false; }
    if (s.unlocked.future) { map.unlockMarker('zukunft1'); controller.unblock('zukunft1'); future.visible = true; }
  }
  applyUnlocks();

  // ---------- Anzeige ----------
  const res = document.createElement('div'); res.className = 'ug-res uvt-glass' + (matchMedia('(max-width:600px)').matches ? ' min' : ''); document.body.appendChild(res);
  res.addEventListener('click', (e) => { if (e.target.closest('button')) { res.classList.toggle('min'); refresh(); } });
  function refresh() {
    res.innerHTML = `<div class="row"><span>Holz <b>${s.res.holz}</b></span><span>Felle <b>${s.res.fell}</b></span><span>Ausrüstung <b>${s.upg.length}/${UPG.length}</b></span></div>
      <ul>${QUESTS.map((q) => `<li class="${q.ok(s) ? 'done' : ''}">${q.text}</li>`).join('')}</ul><button type="button">Aufträge ${res.classList.contains('min') ? 'zeigen' : 'ausblenden'}</button>`;
  }
  refresh();

  kit.onUpdate((dt) => {
    const p = player.position;
    if (!s.visited.blick && Math.hypot(p.x - VP.x, p.z - VP.z) < VP.r) { s.visited.blick = true; save(); hud.toast('Aussichtspunkt erreicht – was für ein Blick!'); refresh(); }
    for (const a of animals) {
      if (!a.alive) continue; a.ph += dt * 0.25;
      const dx = p.x - a.g.position.x, dz = p.z - a.g.position.z, near = Math.hypot(dx, dz) < 9;
      const tx = a.home.x + Math.sin(a.ph) * 9 - (near ? dx * 0.8 : 0), tz = a.home.z + Math.cos(a.ph * 0.7) * 9 - (near ? dz * 0.8 : 0);
      const mx = tx - a.g.position.x, mz = tz - a.g.position.z, ml = Math.hypot(mx, mz);
      if (ml > 0.2) { const sp = near ? 6 : 1.4; a.g.position.x += (mx / ml) * sp * dt; a.g.position.z += (mz / ml) * sp * dt; a.g.rotation.y = Math.atan2(mx, mz); }
      a.g.position.y = H(a.g.position.x, a.g.position.z);
    }
    fire.scale.y = 1 + Math.sin(performance.now() / 90) * 0.15; fireLight.intensity = 2.6 + Math.sin(performance.now() / 70) * 0.5;
    for (const n of npcs) n.update && n.update(dt, 0);
    if (future.visible) future.children.forEach((c, i) => { c.rotation.y += dt * (0.3 + i * 0.05); });
  });

  const api = { state: () => s, refresh, openShop, closeShop, animals, trader, unlockFuture, reset() { localStorage.removeItem(SAVE); location.reload(); },
    give(h, f) { s.res.holz += h; s.res.fell += f; save(); refresh(); }, upgrades: UPG, quests: QUESTS };
  if (kit.input && new URLSearchParams(location.search).has('test')) window.__ugame = api;
  return api;
}
function capsule(color) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.0, 4, 10), new THREE.MeshLambertMaterial({ color })); b.position.y = 0.85; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: '#e0c0a0' })); h.position.y = 1.75; g.add(h); return g;
}
