// Händler-Bildschirm V2.1: filmischer Ausrüstungs-Bildschirm mit drehender 3D-Vorschau, weichen Übergängen.
// Nur Spielwährung (Gold-Münzen, Holz, Felle, Federn). Kein echtes Geld.
import * as THREE from 'three';

const CSS = `
.ug-shop{position:fixed;inset:0;z-index:45;display:flex;flex-direction:column;color:#f3efe6;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
 background:radial-gradient(ellipse at 35% 45%,rgba(40,34,24,.55),rgba(4,5,8,.94) 70%);opacity:0;transition:opacity .35s;pointer-events:none}
.ug-shop.on{opacity:1;pointer-events:auto}
.ug-shop[hidden]{display:none}
.ug-shop::before,.ug-shop::after{content:"";position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s ease;z-index:2;pointer-events:none}
.ug-shop::before{top:0}.ug-shop::after{bottom:0}.ug-shop.on::before,.ug-shop.on::after{height:min(5vh,34px)}
.ug-shop .stage{position:relative;flex:1;min-height:0;display:flex}
.ug-shop canvas{position:absolute;top:0;left:0;bottom:0;right:min(420px,46vw);width:calc(100% - min(420px,46vw));height:100%;transition:opacity .3s}
.ug-shop canvas.fade{opacity:0}
.ug-shop .side{position:relative;z-index:3;margin-left:auto;width:min(400px,46vw);display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 46px) 18px 46px 10px;gap:10px;overflow:auto}
.ug-shop h2{margin:0;font:600 13px/1 system-ui;letter-spacing:.32em;text-transform:uppercase;color:#d8b86a}
.ug-shop .name{font:700 clamp(22px,3.4vw,34px)/1.1 Georgia,"Times New Roman",serif;letter-spacing:.02em;transition:opacity .25s,transform .25s}
.ug-shop .name.fade{opacity:0;transform:translateY(8px)}
.ug-shop .desc{font-size:14px;color:#cfc8b8;min-height:2.6em}
.ug-shop .wallet,.ug-shop .cost{display:flex;gap:8px;flex-wrap:wrap}
.ug-shop .chip{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(216,184,106,.35);font-size:13px}
.ug-shop .chip.miss{border-color:#c46a5a;color:#ffb3a6}
.ug-shop .chip svg{width:15px;height:15px}
.ug-shop .list{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.ug-shop .card{position:relative;text-align:left;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02));color:inherit;font:inherit;font-size:13px;cursor:pointer;transition:transform .2s,border-color .2s,background .2s}
.ug-shop .card b{display:block;font-size:14px;margin-bottom:2px}.ug-shop .card small{color:#b9b2a2}
.ug-shop .card.sel{border-color:#d8b86a;background:linear-gradient(160deg,rgba(216,184,106,.22),rgba(216,184,106,.05));transform:translateY(-2px)}
.ug-shop .card.own::after{content:"✓";position:absolute;right:8px;top:6px;color:#8fd07a;font-weight:700}
.ug-shop .buy{height:48px;border-radius:10px;border:0;font:700 15px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#1a1408;background:linear-gradient(90deg,#c9a24e,#f3d98b,#c9a24e);background-size:200% 100%;animation:ugShine 3s linear infinite;cursor:pointer}
.ug-shop .buy[disabled]{animation:none;background:rgba(255,255,255,.12);color:#9b968c;cursor:default}
@keyframes ugShine{0%{background-position:0 0}100%{background-position:200% 0}}
.ug-shop .row{display:flex;gap:8px}.ug-shop .row button{flex:1}
.ug-shop .ghost{height:42px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;font:600 14px system-ui;cursor:pointer}
.ug-shop .flash{position:absolute;inset:0;z-index:4;pointer-events:none;background:radial-gradient(circle at 35% 50%,rgba(255,226,140,.55),transparent 60%);opacity:0;transition:opacity .5s}
.ug-shop .flash.on{opacity:1;transition:opacity .08s}
@media (max-width:700px){.ug-shop .stage{flex-direction:column}.ug-shop canvas{right:0;width:100%;height:40%}
 .ug-shop .side{width:100%;margin:38vh 0 0;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 40px);background:linear-gradient(180deg,rgba(4,5,8,0),rgba(4,5,8,.92) 14%)}}
`;
const ICON = {
  gold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#e7c25a" stroke="#8a6a1e" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#8a6a1e" stroke-width="1.5"/></svg>',
  holz: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="7" rx="3.5" fill="#9a6a3a" stroke="#5a3a1a" stroke-width="1.5"/><circle cx="6.5" cy="12.5" r="2.2" fill="#d9b07a"/></svg>',
  fell: '<svg viewBox="0 0 24 24"><path d="M5 6c3 1 11 1 14 0l-1 5 2 7c-4-1-12-1-16 0l2-7z" fill="#a8743f" stroke="#5a3a1a" stroke-width="1.5"/></svg>',
  pfeile: '<svg viewBox="0 0 24 24"><path d="M4 20L20 4M20 4l-5 1M20 4l-1 5M4 20l1-3M4 20l3-1" fill="none" stroke="#b08a5a" stroke-width="2" stroke-linecap="round"/></svg>',
  oliven: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="5" ry="7" fill="#6d7a3a" stroke="#2d3416" stroke-width="1.5"/></svg>',
  federn: '<svg viewBox="0 0 24 24"><path d="M19 4C11 5 6 11 5 20c4-6 9-9 14-16z" fill="#cfd6df" stroke="#55606e" stroke-width="1.5"/></svg>',
};
export const RES_ICON = ICON;
const NAMES = { gold: 'Gold', holz: 'Holz', pfeile: 'Pfeile', fell: 'Felle', federn: 'Federn' };

export function createShop(o) {
  // o: { kit, state(): s, upgrades:[{id,name,what,need:{gold,holz,fell,federn}}], buy(id), sell(kind), preview(id) => Promise<Object3D>|Object3D }
  if (!document.getElementById('ug-shop-css')) { const st = document.createElement('style'); st.id = 'ug-shop-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'ug-shop'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Händler');
  el.innerHTML = `<div class="stage"><canvas></canvas><div class="flash"></div><div class="side">
    <h2>Händler · Tausch</h2><div class="wallet"></div>
    <div class="name"></div><div class="desc"></div><div class="cost"></div>
    <button type="button" class="buy">Tauschen</button>
    <div class="list"></div>
    <div class="row"><button type="button" class="ghost" data-sell="fell">Felle verkaufen</button><button type="button" class="ghost" data-sell="federn">Federn verkaufen</button></div>
    <button type="button" class="ghost ug-close">Zurück ins Spiel</button></div></div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s), canvas = $('canvas');
  let renderer = null, scene, camera, holder, stage, lastW = 0, lastH = 0, raf = 0, sel = o.upgrades[0].id, t0 = 0, spin = 0, swapT = 1;
  function setup() {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
    scene.add(new THREE.HemisphereLight('#fff3dc', '#201810', 1.1));
    const key = new THREE.DirectionalLight('#ffe2b0', 2.6); key.position.set(3, 4, 3); scene.add(key);
    const rim = new THREE.DirectionalLight('#8fb4ff', 2.2); rim.position.set(-3, 2.5, -3); scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a2218', roughness: 0.6, metalness: 0.2 }));
    scene.add(floor); stage = new THREE.Group(); scene.add(stage); scene.remove(floor); stage.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.05, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d8b86a', transparent: true, opacity: 0.6 }));
    ring.position.y = 0.005; stage.add(ring);
    holder = new THREE.Group(); scene.add(holder);
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  const cache = {};
  async function show(id) {
    sel = id; renderInfo(true); canvas.classList.add('fade');
    const obj = await (cache[id] ||= Promise.resolve(o.preview(id)).catch(() => null));
    if (sel !== id) return;
    holder.clear(); if (obj) { holder.add(obj); fitObj(obj); }
    swapT = 0; canvas.classList.remove('fade');
  }
  function fitObj(obj) {
    obj.position.set(0, 0, 0); obj.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(obj), s = new THREE.Vector3(); b.getSize(s); const c = new THREE.Vector3(); b.getCenter(c);
    const h = Math.max(s.y, s.x * 0.8, 0.3); obj.userData.fitH = h; obj.position.y = -b.min.y; obj.position.x = -c.x; obj.position.z = -c.z;
    stage.scale.setScalar(Math.max(0.45, h * 0.6)); camera.userData.target = new THREE.Vector3(0, h * 0.5, 0); camera.userData.dist = h * 2.6 + 1.2;
  }
  function loop(t) {
    raf = requestAnimationFrame(loop); if (canvas.clientWidth !== lastW || canvas.clientHeight !== lastH) { lastW = canvas.clientWidth; lastH = canvas.clientHeight; resize(); }
    const dt = Math.min(0.05, (t - (t0 || t)) / 1000); t0 = t;
    spin += dt * 0.6; swapT = Math.min(1, swapT + dt * 2.2);
    const e = 1 - Math.pow(1 - swapT, 3); holder.rotation.y = spin; holder.scale.setScalar(0.85 + 0.15 * e); holder.position.y = (1 - e) * -0.15;
    const tg = camera.userData.target || new THREE.Vector3(0, 0.8, 0), d = (camera.userData.dist || 4) * (1.08 - 0.08 * e);
    camera.position.set(Math.sin(t / 4000) * 0.4, tg.y + d * 0.22, d); camera.lookAt(tg);
    for (const c of holder.children) if (c.userData.update) c.userData.update(dt);
    renderer.render(scene, camera);
  }
  const isOwn = (u, s) => !u.repeat && s.upg.includes(u.gives || u.id);
  const has = (k, n) => (o.state().res[k] || 0) >= n;
  function renderInfo(anim) {
    const s = o.state(), u = o.upgrades.find((x) => x.id === sel), own = isOwn(u, s);
    $('.wallet').innerHTML = Object.keys(NAMES).map((k) => `<span class="chip" data-res="${k}">${ICON[k]}<b>${s.res[k] || 0}</b> ${NAMES[k]}</span>`).join('');
    const nm = $('.name'); if (anim) { nm.classList.add('fade'); setTimeout(() => nm.classList.remove('fade'), 160); }
    nm.textContent = u.name; $('.desc').textContent = u.what;
    $('.cost').innerHTML = Object.entries(u.need).filter(([, n]) => n > 0).map(([k, n]) => `<span class="chip${has(k, n) ? '' : ' miss'}">${ICON[k]}${n} ${NAMES[k]}</span>`).join('');
    const b = $('.buy'); b.disabled = own || !afford(u); b.textContent = own ? 'Im Besitz' : afford(u) ? (u.repeat ? 'Kaufen' : 'Tauschen') : 'Zu wenig Material';
    $('.list').innerHTML = o.upgrades.map((x) => `<button type="button" class="card${x.id === sel ? ' sel' : ''}${isOwn(x, s) ? ' own' : ''}" data-id="${x.id}"><b>${x.name}</b><small>${Object.entries(x.need).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${NAMES[k]}`).join(' · ')}</small></button>`).join('');
    $('[data-sell="fell"]').disabled = !(s.res.fell > 0); $('[data-sell="federn"]').disabled = !(s.res.federn > 0);
  }
  const afford = (u) => Object.entries(u.need).every(([k, n]) => has(k, n));
  el.addEventListener('click', (e) => {
    const c = e.target.closest('[data-id]'); if (c) { show(c.dataset.id); return; }
    if (e.target.closest('.buy')) { const u = o.upgrades.find((x) => x.id === sel); if (afford(u) && o.buy(u.id)) { const f = $('.flash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 120); swapT = 0; renderInfo(false); } return; }
    const sl = e.target.closest('[data-sell]'); if (sl) { o.sell(sl.dataset.sell); renderInfo(false); return; }
    if (e.target.closest('.ug-close')) close();
  });
  addEventListener('resize', () => { if (renderer && isOpen) resize(); });
  let isOpen = false;
  function open() {
    if (!renderer) setup(); isOpen = true; el.hidden = false; document.body.classList.add('ug-shop-open');
    requestAnimationFrame(() => { el.classList.add('on'); resize(); });
    const s = o.state(); sel = (o.upgrades.find((x) => !isOwn(x, s)) || o.upgrades[0]).id; show(sel);
    cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(loop);
  }
  function close() { isOpen = false; el.classList.remove('on'); document.body.classList.remove('ug-shop-open'); cancelAnimationFrame(raf); setTimeout(() => { if (!isOpen) el.hidden = true; }, 350); o.onClose && o.onClose(); }
  return { open, close, get isOpen() { return isOpen; }, el, refresh: () => isOpen && renderInfo(false) };
}

// ---------- einfache Vorschau-Modelle (im Code gebaut) ----------
export function previewAxe() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#7a4f2a', roughness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.25, metalness: 0.9 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.1, 10), wood); h.position.y = 0.55; g.add(h);
  const shape = new THREE.Shape(); shape.moveTo(0, -0.12); shape.quadraticCurveTo(0.32, -0.22, 0.36, 0.02); shape.quadraticCurveTo(0.32, 0.24, 0, 0.14); shape.lineTo(-0.08, 0.06); shape.lineTo(-0.08, -0.05); shape.closePath();
  const head = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), steel); head.position.set(0.03, 0.95, -0.025); g.add(head);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10), new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 0.9 })); wrap.position.y = 0.16; g.add(wrap);
  g.rotation.z = 0.12; return g;
}
export function previewBow() {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.45, metalness: 0.05 });
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24 - 0.5; pts.push(new THREE.Vector3((1 - Math.cos(t * 2.4)) * 0.28 - Math.sign(t) * Math.pow(Math.abs(t * 2), 6) * 0.08, t * 1.6 + 0.85, 0)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.022, 8), wood));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 10), new THREE.MeshStandardMaterial({ color: '#2b1d14', roughness: 0.9 })); grip.position.y = 0.85; g.add(grip);
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([pts[0], pts[pts.length - 1]]), new THREE.LineBasicMaterial({ color: '#efe8d6' })));
  const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b08a5a' })); arrow.position.set(0.15, 0.85, 0.02); g.add(arrow);
  return g;
}
export function previewCloak() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#3a3f4a', roughness: 0.7, side: THREE.DoubleSide });
  const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.55, 1.2, 24, 1, true, Math.PI * 0.15, Math.PI * 1.7), m); cl.position.y = 0.6; g.add(cl);
  const fm = new THREE.MeshStandardMaterial({ color: '#d7dde6', roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < 22; i++) { const a = Math.PI * 0.2 + (i / 21) * Math.PI * 1.6; const f = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.32), fm); f.position.set(Math.sin(a) * 0.46, 0.25 + (i % 3) * 0.07, Math.cos(a) * 0.46); f.rotation.y = a; f.rotation.x = 0.2; g.add(f); }
  return g;
}

export function previewSword() {
  const g = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: '#d4d8de', roughness: 0.2, metalness: 0.95 }), gold = new THREE.MeshStandardMaterial({ color: '#c9a24e', roughness: 0.35, metalness: 0.8 });
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.018), steel); bl.position.y = 0.95; g.add(bl);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0636, 0.14, 4).rotateY(Math.PI / 4).scale(1, 1, 0.28), steel); tip.position.y = 1.52; g.add(tip);
  const cg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.06), gold); cg.position.y = 0.43; g.add(cg);
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 0.9 })); gr.position.y = 0.3; g.add(gr);
  const po = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), gold); po.position.y = 0.17; g.add(po); g.rotation.z = 0.15; return g;
}
export function previewArrows() {
  const g = new THREE.Group(); const sh = new THREE.MeshStandardMaterial({ color: '#b08a5a', roughness: 0.6 }), fe = new THREE.MeshStandardMaterial({ color: '#efe9da', side: THREE.DoubleSide }), tipM = new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 0.9, roughness: 0.3 });
  for (let i = 0; i < 5; i++) { const a = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.0, 6), sh); s.position.y = 0.5; a.add(s);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 6), tipM); t.position.y = 1.05; a.add(t);
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.18), fe); f.position.y = 0.1; f.rotation.y = (k / 3) * Math.PI; a.add(f); }
    a.position.set((i - 2) * 0.06, 0, (i % 2) * 0.03); a.rotation.z = (i - 2) * 0.04; g.add(a); }
  return g;
}
