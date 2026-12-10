// V4 · Waffen: Axt, Schwert, Bogen (echtes Zielen). Umschalten mit 1 / 2 / 3 oder den Knöpfen; gleiche Taste noch einmal = wegstecken.
// Bogen: Maus halten (Handy: Knopf „Zielen“ halten), loslassen schießt. Fadenkreuz in der Bildmitte, Pfeil fliegt im Bogen (Schwerkraft).
// Axt: schlägt Bäume (Holz). Schwert: Schlag gegen Tiere in Reichweite. Pfeile kosten Vorrat (Händler verkauft Nachschub).
import * as THREE from 'three';
import { buildBow } from '../js/chars.js';
import { previewAxe, previewSword } from '../tech/shop.js';
import { mergeStatic } from '../js/bake.js';

const NAMES = { axt: 'Axt', schwert: 'Schwert', bogen: 'Bogen' };
const KEYS = { Digit1: 'axt', Digit2: 'schwert', Digit3: 'bogen' };
const CSS = `
#v4-cross{position:fixed;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;z-index:12;pointer-events:none;opacity:0;transition:opacity .15s,transform .15s}
#v4-cross.on{opacity:.55}#v4-cross.aim{opacity:1;transform:scale(.8)}
#v4-cross svg{width:100%;height:100%;filter:drop-shadow(0 0 2px rgba(0,0,0,.8))}
#v4-cross .ring{transform-origin:center;transform:scale(var(--k,1));transition:transform .08s}
.v4-w{min-width:44px;height:44px;border-radius:20px;padding:0 12px;font-size:12px}
.v4-w.on{border-color:#c9a75a;background:rgba(80,62,20,.88);color:#ffe9a8}
.v4-w[disabled],.v4-w.lock{opacity:.5}
#v4-act{position:absolute;right:calc(var(--sar,0px) + 16px);bottom:calc(var(--sab,0px) + 250px);width:76px;height:76px;border-radius:50%;pointer-events:auto;touch-action:none;display:none;align-items:center;justify-content:center;font:700 13px system-ui;color:#fff;letter-spacing:.04em;user-select:none;-webkit-user-select:none}
#v4-act.show{display:flex}#v4-act.aim{border-color:#ffd24a;background:rgba(110,80,10,.9)}
.uvt-desk #v4-act{display:none!important}
.uvt-acts .uvt-bow{display:none!important}
@media (max-height:500px) and (orientation:landscape){#v4-act{right:calc(var(--sar,0px) + 214px)} /* quer: links neben der Waffenreihe, nicht über Bogen/Minikarte */}
@media (max-height:500px){#v4-act{bottom:calc(var(--sab,0px) + 196px);width:64px;height:64px}}
`;

export function createWeapons(kit, o) {
  const { hero, game } = o; const { camera, player, bow, cam } = kit; const st = () => game.state();
  if (!document.getElementById('v4w-css')) { const e = document.createElement('style'); e.id = 'v4w-css'; e.textContent = CSS; document.head.appendChild(e); }
  const cross = document.createElement('div'); cross.id = 'v4-cross'; cross.setAttribute('aria-hidden', 'true');
  cross.innerHTML = '<svg viewBox="0 0 46 46"><g fill="none" stroke="#fff3c0" stroke-width="2" stroke-linecap="round"><g class="ring"><circle cx="23" cy="23" r="13"/></g><path d="M23 3v9M23 34v9M3 23h9M34 23h9"/></g><circle cx="23" cy="23" r="1.8" fill="#ffd24a"/></svg>';
  document.body.appendChild(cross);
  let equipped = null, aiming = false, aimT = 0, saved = null, swingCd = 0, model = null, props = null;
  const baseSpeed = () => (st().upg.includes('bogen') ? 62 : 48);
  const owned = (w) => w === 'axt' || w === 'bogen' || (w === 'schwert' && st().upg.includes('schwert'));

  // ---------- Waffen in der Hand (Bogen der Figur oder eigener Bogen, Axt, Schwert; je ein verschmolzenes Netz) ----------
  function buildProps(m) {
    const a = m.userData.anchors || {}; props = { axt: null, schwert: null, bogen: null };
    const mk = (g, anchor, y, s) => { if (!anchor) return null; g.scale.setScalar(s); g.position.y = y; const h = new THREE.Group(); h.add(g); anchor.add(h); mergeStatic(h); h.visible = false; return h; };
    props.axt = mk(previewAxe(), a.r, -0.5, 0.95); props.schwert = mk(previewSword(), a.r, -0.3, 0.9);
    const nat = m.userData.weapon;
    if (nat && nat.userData.kind === 'bow') props.bogen = nat; else if (a.l) { const b = buildBow(); b.userData.own = true; a.l.add(b); b.visible = false; mergeStatic(b); props.bogen = b; }
    model = m; showEquipped();
  }
  function showEquipped() {
    if (!props || !model) return; const nat = model.userData.weapon;
    for (const k of ['axt', 'schwert']) if (props[k]) props[k].visible = equipped === k;
    if (props.bogen) props.bogen.visible = equipped === 'bogen' || (props.bogen === nat && equipped === null);
    if (nat && nat !== props.bogen) nat.visible = equipped === null;
  }
  kit.onUpdate((dt) => { if (hero.model && hero.model !== model) buildProps(hero.model); tick(dt); }, 'alle'); // V5: in beiden Welten

  // ---------- Umschalten ----------
  const buttons = [];
  function equip(w, silent) {
    if (w && !owned(w)) { kit.toast('Noch kein Schwert – beim Händler tauschen.'); return false; }
    if (aiming) cancelAim();
    equipped = equipped === w ? null : w; kit.suppressTap = !!equipped;
    kit.setBowMode(equipped === 'bogen', true);
    showEquipped(); paintUi();
    if (!silent) kit.toast(equipped ? `${NAMES[equipped]} in der Hand${equipped === 'bogen' ? ' · Maus halten zum Spannen, loslassen schießt' : ''}` : 'Waffe weggesteckt', 2200);
    kit.events.emit('weapon', equipped); return true;
  }
  function paintUi() {
    for (const b of buttons) { const w = b.dataset.v4w; b.classList.toggle('on', equipped === w); b.setAttribute('aria-pressed', String(equipped === w)); b.classList.toggle('lock', !owned(w)); }
    cross.classList.toggle('on', equipped === 'bogen'); cross.classList.remove('aim');
    act.classList.toggle('show', equipped === 'bogen' || equipped === 'axt' || equipped === 'schwert'); act.textContent = equipped === 'bogen' ? 'Zielen' : 'Schlagen'; act.classList.remove('aim');
  }
  const acts = document.querySelector('.uvt-acts');
  const row = document.createElement('div'); row.className = 'uvt-row v4-acts v4-weapons';
  row.innerHTML = ['axt', 'schwert', 'bogen'].map((w, i) => `<button type="button" class="uvt-glass v4-btn v4-w" data-v4w="${w}" aria-label="${NAMES[w]} (${i + 1})" aria-pressed="false">${NAMES[w]}</button>`).join('');
  if (acts) acts.insertBefore(row, acts.firstChild);
  buttons.push(...row.querySelectorAll('[data-v4w]'));
  row.addEventListener('click', (e) => { const b = e.target.closest('[data-v4w]'); if (b) equip(b.dataset.v4w); });
  const act = document.createElement('button'); act.type = 'button'; act.id = 'v4-act'; act.className = 'uvt-glass'; act.setAttribute('aria-label', 'Zielen oder Schlagen');
  (document.querySelector('.uvt-root') || document.body).appendChild(act);
  addEventListener('keydown', (e) => { if (e.repeat || !kit.input.enabled || e.ctrlKey || e.metaKey || e.altKey) return; if (KEYS[e.code]) equip(KEYS[e.code]); });
  kit.onBowKey = () => equip('bogen');

  // ---------- Bogen: Spannen und Loslassen ----------
  const _o = new THREE.Vector3(), _d = new THREE.Vector3();
  function startAim() {
    if (aiming || equipped !== 'bogen' || !kit.input.enabled) return;
    if ((st().res.pfeile || 0) <= 0) { kit.toast('Keine Pfeile mehr – tausche welche beim Händler.', 2400); return; }
    aiming = true; aimT = 0; saved = { d: cam.distance, s: cam.shoulder }; cam.distance = Math.min(cam.distance, 3.2); cam.shoulder = 0.85;
    hero.aim = true; cross.classList.add('aim'); act.classList.add('aim'); kit.events.emit('aimStart');
  }
  function cancelAim() { if (!aiming) return; aiming = false; if (saved) { cam.distance = saved.d; cam.shoulder = saved.s; saved = null; } hero.aim = false; cross.classList.remove('aim'); act.classList.remove('aim'); cross.style.setProperty('--k', 1); }
  function releaseAim() {
    if (!aiming) return; const charge = Math.min(1, aimT / 0.7); cancelAim();
    const s = st(); if ((s.res.pfeile || 0) <= 0) return;
    // Zielpunkt: Bildmitte (Gelände oder 100 m weit), leichte Zielhilfe zum nächsten Tier nahe am Fadenkreuz
    const r = cam.aimRay(); let aim = null;
    for (let t = 2; t < 140; t += 1) { _o.copy(r.origin).addScaledVector(r.dir, t); if (_o.y < kit.terrain.getHeightAt(_o.x, _o.z)) { aim = _o.clone(); break; } }
    if (!aim) aim = r.origin.clone().addScaledVector(r.dir, 100);
    const from = player.position.clone(); from.y += 1.45;
    const dir = aim.sub(from).normalize();
    const A = kit.animals; if (A && A.list) { let best = null, bc = Math.cos(0.075); const v = new THREE.Vector3(), q = new THREE.Vector3();
      for (const a of A.list) { if (!a.alive || !a.g.visible) continue; v.copy(a.g.position); v.y += a.K.y * a.K.scale; q.copy(v).sub(from); const dist = q.length(); if (dist > 90 || dist < 2) continue; q.divideScalar(dist); const c = q.dot(dir); if (c > bc) { bc = c; best = q.clone(); } }
      for (const t of bow.targets.values()) { if (!t.assist || !t.object.visible) continue; t.object.getWorldPosition(v); v.y += t.offsetY; q.copy(v).sub(from); const dist = q.length(); if (dist > 90 || dist < 2) continue; q.divideScalar(dist); const c = q.dot(dir); if (c > bc) { bc = c; best = q.clone(); } }
      if (best) dir.lerp(best, 0.85).normalize(); }
    player.rotation.y = kit.controller.heading = Math.atan2(dir.x, dir.z);
    bow.cooldown = 0; const sp = baseSpeed(); bow.speed = sp * (0.62 + 0.38 * charge);
    if (bow.fire(from, dir)) { s.res.pfeile -= 1; game.give(0, 0); kit.events.emit('bow', from, dir); } bow.speed = sp;
  }
  const cv = kit.renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0 && equipped === 'bogen') startAim(); else if (e.pointerType === 'mouse' && e.button === 0 && equipped && kit.input.enabled) swing(); });
  addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && aiming) releaseAim(); });
  act.addEventListener('pointerdown', (e) => { e.preventDefault(); try { act.setPointerCapture(e.pointerId); } catch (_) { /* */ } if (equipped === 'bogen') startAim(); else swing(); });
  const upAct = () => { if (aiming) releaseAim(); };
  act.addEventListener('pointerup', upAct); act.addEventListener('pointercancel', () => cancelAim());
  addEventListener('blur', () => cancelAim());

  // ---------- Axt und Schwert ----------
  function swing() {
    if (swingCd > 0 || !kit.input.enabled) return; if (equipped !== 'axt' && equipped !== 'schwert') return;
    swingCd = 0.65; hero.play('Chop');
    const pp = player.position, fx = Math.sin(player.rotation.y), fz = Math.cos(player.rotation.y);
    setTimeout(() => {
      if (equipped === 'axt') {
        let best = null, bd = 3.4; for (const t of kit.terrain.trees.near(pp.x, pp.z, 3.6)) { if (!t.alive) continue; const d = Math.hypot(t.x - pp.x, t.z - pp.z); if (d < bd) { bd = d; best = t; } }
        const it = best && kit.interact.items.get('baum' + best.i); if (it && it.enabled !== false) it.onInteract(); else kit.toast('Hier gibt es nichts zu schlagen.', 1200);
      } else if (kit.animals) {
        let hit = null, bd = 2.8; for (const a of kit.animals.list) { if (!a.alive || !a.g.visible) continue; const dx = a.g.position.x - pp.x, dz = a.g.position.z - pp.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.2) { bd = d; hit = a; } }
        if (hit) { kit.v4sword = true; kit.animals.kill(hit); kit.v4sword = false; }
      }
    }, 280);
  }
  function tick(dt) {
    swingCd = Math.max(0, swingCd - dt);
    if (aiming) { aimT += dt; cross.style.setProperty('--k', String(1 - 0.4 * Math.min(1, aimT / 0.7))); player.rotation.y = kit.controller.heading = Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw)); }
  }
  paintUi();
  return { equip, get equipped() { return equipped; }, get aiming() { return aiming; }, startAim, releaseAim, swing, cross };
}
