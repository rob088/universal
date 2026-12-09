// Karte: Minikarte oben rechts (dreht mit der Kamera) + Vollbildkarte (M / „Karte“) mit Markierungen, Gebieten und Wegpunkt.
// API: addMarker({id,type,label,x,z,locked,hidden}), removeMarker(id), unlockMarker(id), lockMarker(id),
//      addArea({id,label,x,z,r,hidden}), unlockArea(id), setWaypoint(id | {x,z,label} | null), open(), close(), toggle(), on('select'|'waypoint'|'reached'|'open'|'close', fn)
import * as THREE from 'three';
import { svg, path2d, COLORS, TYPE_LABEL } from './icons.js';

export class MapSystem {
  /**
   * @param {{terrain, scene:THREE.Scene, hud:{minimap:HTMLCanvasElement, wp:HTMLElement, overlay:HTMLElement, mapCanvas:HTMLCanvasElement, mapLayer:HTMLElement, info:HTMLElement, closeBtn:HTMLElement}}, lite?:boolean, minimapRange?:number}} o
   */
  constructor(o) {
    this.t = o.terrain; this.hud = o.hud; this.scene = o.scene; this.range = o.minimapRange ?? 70;
    this.markers = new Map(); this.areas = new Map(); this.waypoint = null; this.isOpen = false; this.handlers = {};
    this.lockedHint = 'Gesperrt – erst die Ausrüstung beim Händler aufwerten.';
    this.img = this.renderImage(o.lite ? 192 : 320);
    this.player = { x: 0, z: 0, heading: 0, yaw: 0 };
    // Wegpunkt in der Welt: Lichtsäule + Bodenring (ohne Nebel, damit von weit sichtbar)
    const mat = new THREE.MeshBasicMaterial({ color: COLORS.wegpunkt, transparent: true, opacity: 0.35, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.beam = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 80, 10, 1, true).translate(0, 40, 0), mat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.6, 28).rotateX(-Math.PI / 2).translate(0, 0.15, 0), mat.clone());
    ring.material.opacity = 0.8; this.beam.add(col, ring); this.beam.visible = false; this.beam.name = 'waypoint'; o.scene.add(this.beam);
    this.ring = ring;
    const H = this.hud;
    H.closeBtn.addEventListener('click', () => this.close());
    H.minimap.addEventListener('click', () => this.open());
    H.mapLayer.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mid]');
      if (b) { this.select(b.dataset.mid); return; }
      if (e.target.closest('[data-wpclear]')) { this.setWaypoint(null); return; }
      // freier Wegpunkt per Tippen auf die Karte
      if (e.target === H.mapLayer || e.target === H.mapCanvas) {
        const w = this.screenToWorld(e.clientX, e.clientY); if (w) this.setWaypoint({ x: w.x, z: w.z, label: 'Markierung' });
      }
    });
    addEventListener('resize', () => { if (this.isOpen) this.layout(); });
  }
  on(n, f) { (this.handlers[n] ||= []).push(f); return () => { this.handlers[n] = this.handlers[n].filter((g) => g !== f); }; }
  emit(n, ...a) { for (const f of this.handlers[n] || []) f(...a); }

  // ---------- Markierungen ----------
  addMarker(m) {
    const mk = { id: m.id, type: m.type || 'auftrag', label: m.label || TYPE_LABEL[m.type] || m.id, x: m.x, z: m.z, locked: !!m.locked, hidden: !!m.hidden, data: m.data };
    this.markers.set(mk.id, mk); if (this.isOpen) this.layout(); return mk;
  }
  removeMarker(id) { this.markers.delete(id); if (this.waypoint && this.waypoint.id === id) this.setWaypoint(null); if (this.isOpen) this.layout(); }
  unlockMarker(id) {
    const m = this.markers.get(id) || null; if (m) { m.locked = false; m.hidden = false; }
    if (this.areas.has(id)) this.unlockArea(id);
    if (this.isOpen) this.layout(); this.emit('unlock', id); return m;
  }
  lockMarker(id) { const m = this.markers.get(id); if (m) m.locked = true; if (this.isOpen) this.layout(); }
  addArea(a) { this.areas.set(a.id, { ...a, hidden: a.hidden !== false }); }
  unlockArea(id) { const a = this.areas.get(id); if (a) a.hidden = false; }

  /** @param {string|{x:number,z:number,label?:string}|null} w */
  setWaypoint(w) {
    if (w === null || w === undefined) { this.waypoint = null; this.beam.visible = false; this.hud.wp.hidden = true; this.emit('waypoint', null); if (this.isOpen) this.layout(); return null; }
    let wp;
    if (typeof w === 'string') { const m = this.markers.get(w); if (!m || m.hidden) return null; wp = { id: m.id, x: m.x, z: m.z, label: m.label, type: m.type, locked: m.locked }; }
    else wp = { id: w.id || 'frei', x: w.x, z: w.z, label: w.label || 'Markierung', type: 'wegpunkt' };
    this.waypoint = wp; this.beam.visible = true; this.beam.position.set(wp.x, this.t.getHeightAt(wp.x, wp.z), wp.z);
    this.emit('waypoint', wp); if (this.isOpen) this.layout(); return wp;
  }
  select(id) {
    const m = this.markers.get(id); if (!m || m.hidden) return;
    this.setWaypoint(id);
    this.hud.info.innerHTML = `<b>${esc(m.label)}</b> ${m.locked ? `<span class="uvt-lock">${svg('schloss')} ${esc(this.lockedHint)}</span>` : '<span>Wegpunkt gesetzt.</span>'} <button type="button" data-wpclear>Wegpunkt entfernen</button>`;
    this.emit('select', m);
  }

  // ---------- Vollbildkarte ----------
  open() { if (this.isOpen) return; this.isOpen = true; this.hud.overlay.hidden = false; this.hud.info.textContent = 'Tippe auf ein Symbol oder eine Stelle, um einen Wegpunkt zu setzen.'; this.layout(); this.emit('open'); }
  close() { if (!this.isOpen) return; this.isOpen = false; this.hud.overlay.hidden = true; this.emit('close'); }
  toggle() { this.isOpen ? this.close() : this.open(); }
  layout() {
    const L = this.hud.mapLayer, cv = this.hud.mapCanvas, r = L.getBoundingClientRect();
    const S = Math.floor(Math.max(120, Math.min(r.width, r.height))); this.box = { left: r.left + (r.width - S) / 2, top: r.top + (r.height - S) / 2, S };
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.width = cv.style.height = S + 'px'; cv.style.left = (r.width - S) / 2 + 'px'; cv.style.top = (r.height - S) / 2 + 'px';
    cv.width = cv.height = Math.floor(S * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.drawImage(this.img, 0, 0, S, S);
    const k = S / this.t.size, X = (x) => (x + this.t.half) * k, Zc = (z) => (z + this.t.half) * k;
    // verborgene Gebiete: Wolkendecke
    for (const a of this.areas.values()) {
      c.save(); c.beginPath(); c.arc(X(a.x), Zc(a.z), a.r * k, 0, 6.283);
      if (a.hidden) { c.fillStyle = 'rgba(14,16,28,.82)'; c.fill(); c.fillStyle = '#c8c8d0'; c.font = '600 13px system-ui'; c.textAlign = 'center'; c.fillText('???', X(a.x), Zc(a.z) + 4); }
      else { c.strokeStyle = COLORS.zukunft; c.setLineDash([5, 4]); c.lineWidth = 2; c.stroke(); }
      c.restore();
    }
    // Markierungen als Knöpfe (gut tippbar, 44 px)
    const ox = (r.width - S) / 2, oy = (r.height - S) / 2;
    const html = [];
    // nahe Symbole auseinanderschieben (mind. 50 px), damit jedes tippbar bleibt
    const vis = [...this.markers.values()].filter((m) => !m.hidden).map((m) => ({ m, x: ox + X(m.x), y: oy + Zc(m.z) }));
    for (let it = 0; it < 24; it++) for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
      const a = vis[i], b = vis[j]; let dx = b.x - a.x, dy = b.y - a.y; let d = Math.hypot(dx, dy);
      if (d < 50) { if (d < 0.01) { dx = 1; dy = 0; d = 1; } const push = (50 - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
    }
    for (const { m, x, y } of vis) {
      const sel = this.waypoint && this.waypoint.id === m.id;
      html.push(`<button type="button" class="uvt-mk${m.locked ? ' locked' : ''}${sel ? ' sel' : ''}" data-mid="${esc(m.id)}" data-type="${m.type}" style="left:${x}px;top:${y}px;--c:${COLORS[m.type] || '#fff'}" aria-label="${esc(m.label)}${m.locked ? ' (gesperrt)' : ''}">${svg(m.type)}${m.locked ? svg('schloss', 'lk') : ''}<span>${esc(m.label)}</span></button>`);
    }
    if (this.waypoint && this.waypoint.type === 'wegpunkt') html.push(`<div class="uvt-wpdot" style="left:${ox + X(this.waypoint.x)}px;top:${oy + Zc(this.waypoint.z)}px">${svg('wegpunkt')}</div>`);
    const pl = this.player;
    html.push(`<div class="uvt-me" style="left:${ox + X(pl.x)}px;top:${oy + Zc(pl.z)}px;transform:translate(-50%,-50%) rotate(${(Math.PI - pl.heading) * 57.2958}deg)">${svg('spieler')}</div>`);
    [...this.hud.mapLayer.querySelectorAll('.uvt-mk,.uvt-me,.uvt-wpdot')].forEach((e) => e.remove());
    this.hud.mapLayer.insertAdjacentHTML('beforeend', html.join(''));
  }
  screenToWorld(cx, cy) {
    const b = this.box; if (!b) return null; const u = (cx - b.left) / b.S, v = (cy - b.top) / b.S;
    if (u < 0 || v < 0 || u > 1 || v > 1) return null; return { x: u * this.t.size - this.t.half, z: v * this.t.size - this.t.half };
  }

  // ---------- pro Bild ----------
  /** @param {{x:number,z:number}} pos @param {number} heading Figur @param {number} yaw Kamera */
  update(pos, heading, yaw, dt, drawMini = true) {
    const pl = this.player; pl.x = pos.x; pl.z = pos.z; pl.heading = heading; pl.yaw = yaw;
    const wp = this.waypoint;
    if (wp) {
      const d = Math.hypot(wp.x - pos.x, wp.z - pos.z);
      this.hud.wp.hidden = false; this.hud.wp.textContent = `${wp.label} · ${Math.round(d)} m`;
      this.ring.rotation.y += dt; const s = 1 + 0.12 * Math.sin(performance.now() / 300); this.ring.scale.set(s, 1, s);
      if (d < 4.5) { const w = wp; this.setWaypoint(null); this.emit('reached', w); }
    }
    if (drawMini) this.drawMini();
  }
  drawMini() {
    const cv = this.hud.minimap, S = cv.clientWidth || 120; const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.floor(S * dpr)) { cv.width = cv.height = Math.floor(S * dpr); }
    const c = cv.getContext('2d'), R = S / 2, k = R / this.range, pl = this.player, t = this.t;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, S, S);
    c.save(); c.beginPath(); c.arc(R, R, R - 1, 0, 6.283); c.clip();
    c.fillStyle = '#1a2430'; c.fillRect(0, 0, S, S);
    c.translate(R, R); c.rotate(pl.yaw);
    const ik = this.img.width / t.size;
    c.drawImage(this.img, (pl.x + t.half - this.range * 1.5) * ik, (pl.z + t.half - this.range * 1.5) * ik, this.range * 3 * ik, this.range * 3 * ik,
      -this.range * 1.5 * k, -this.range * 1.5 * k, this.range * 3 * k, this.range * 3 * k);
    for (const a of this.areas.values()) if (a.hidden) { c.beginPath(); c.arc((a.x - pl.x) * k, (a.z - pl.z) * k, a.r * k, 0, 6.283); c.fillStyle = 'rgba(14,16,28,.82)'; c.fill(); }
    c.restore();
    // Symbole aufrecht zeichnen (Positionen gedreht)
    const cs = Math.cos(pl.yaw), sn = Math.sin(pl.yaw);
    const rot = (x, z) => { const dx = (x - pl.x) * k, dz = (z - pl.z) * k; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
    const icon = (type, x, y, col, size, lock) => {
      c.save(); c.translate(R + x - size / 2, R + y - size / 2); c.scale(size / 24, size / 24);
      c.fillStyle = 'rgba(10,12,20,.75)'; c.beginPath(); c.arc(12, 12, 13, 0, 6.283); c.fill();
      c.strokeStyle = col; c.lineWidth = 2.4; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(path2d(type));
      if (lock) { c.translate(12, 12); c.scale(0.55, 0.55); c.strokeStyle = '#ff9a9a'; c.stroke(path2d('schloss')); }
      c.restore();
    };
    for (const m of this.markers.values()) {
      if (m.hidden) continue; const [x, y] = rot(m.x, m.z); if (Math.hypot(x, y) > R - 8) continue;
      icon(m.type, x, y, COLORS[m.type] || '#fff', 16, m.locked);
    }
    if (this.waypoint) {
      let [x, y] = rot(this.waypoint.x, this.waypoint.z); const d = Math.hypot(x, y), lim = R - 10; if (d > lim) { x *= lim / d; y *= lim / d; }
      icon('wegpunkt', x, y, COLORS.wegpunkt, 18);
    }
    // Spieler-Pfeil (Blick der Figur relativ zur Kamera)
    c.save(); c.translate(R, R); c.rotate(pl.yaw - pl.heading + Math.PI); c.fillStyle = '#ffffff'; c.strokeStyle = '#111'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 7); c.lineTo(0, 3.5); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
    // Norden
    const [nx, ny] = [sn * (R - 9), -cs * (R - 9)];
    c.fillStyle = '#fff'; c.font = '700 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', R + nx, R + ny);
    c.beginPath(); c.arc(R, R, R - 1, 0, 6.283); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.stroke();
  }
  renderImage(N) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), img = c.createImageData(N, N), t = this.t;
    const col = new THREE.Color(), step = t.size / N;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -t.half + (i + 0.5) * step, z = -t.half + (j + 0.5) * step; t.colorAt(x, z, col);
      const shade = Math.max(0.55, Math.min(1.25, 1 + (t.getHeightAt(x - step, z - step) - t.getHeightAt(x + step, z + step)) * 0.09));
      const o = (j * N + i) * 4; img.data[o] = Math.min(255, col.r * 255 * shade * 1.1); img.data[o + 1] = Math.min(255, col.g * 255 * shade * 1.1); img.data[o + 2] = Math.min(255, col.b * 255 * shade * 1.1); img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    // Bäume als Punkte
    c.fillStyle = 'rgba(28,48,22,.55)'; const k = N / t.size;
    for (const tr of t.trees.list) { c.fillRect((tr.x + t.half) * k - 0.6, (tr.z + t.half) * k - 0.6, 1.4, 1.4); }
    return cv;
  }
}
function esc(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
