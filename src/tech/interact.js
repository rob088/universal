// Interaktion: Annäherungs-Hinweis („E“ / Knopf) für registrierte Objekte (Händler, Baum, Tier ...), mit Rückrufen.
import * as THREE from 'three';

export class InteractionSystem {
  /** @param {{prompt:HTMLElement, button?:HTMLElement, touch?:boolean}} o */
  constructor(o) {
    this.o = o; this.suspended = false; this.items = new Map(); this.current = null; this.handlers = {}; this.n = 0;
  }
  on(n, f) { (this.handlers[n] ||= []).push(f); }
  emit(n, ...a) { for (const f of this.handlers[n] || []) f(...a); }
  /**
   * @param {{id?:string, type?:string, x?:number, z?:number, object?:THREE.Object3D, radius?:number, label:string|Function,
   *          enabled?:()=>boolean, onInteract:(item)=>void, data?:any}} it
   * @returns {{id, remove():void, setLabel(s):void}}
   */
  register(it) {
    const item = { radius: 2.6, type: 'objekt', enabled: () => true, ...it, id: it.id || 'i' + (++this.n) };
    this.items.set(item.id, item);
    return { id: item.id, item, remove: () => this.items.delete(item.id), setLabel: (s) => { item.label = s; } };
  }
  unregister(id) { this.items.delete(id); }
  pos(item, out = new THREE.Vector3()) { return item.object ? item.object.getWorldPosition(out) : out.set(item.x, item.y || 0, item.z); }
  /** Nächstes Objekt in Reichweite suchen und Hinweis zeigen. */
  update(playerPos) {
    let best = null, bd = Infinity; const v = new THREE.Vector3();
    for (const it of this.suspended ? [] : this.items.values()) {
      if (!it.enabled()) continue; this.pos(it, v);
      const d = Math.hypot(v.x - playerPos.x, v.z - playerPos.z);
      if (d < it.radius && d < bd) { bd = d; best = it; }
    }
    if (best !== this.current) { this.current = best; this.emit('focus', best); }
    const lab = best ? (typeof best.label === 'function' ? best.label(best) : best.label) : '';
    const P = this.o.prompt;
    if (best) { const html = `<span class="uvt-kbd">E</span>${esc(lab)}`; if (P.dataset.l !== lab) { P.innerHTML = html; P.dataset.l = lab; } P.hidden = false; }
    else { P.hidden = true; P.dataset.l = ''; }
    if (this.o.button) { this.o.button.classList.toggle('ready', !!best); const s = this.o.button.querySelector('span'); if (s) s.textContent = best ? lab : 'Interagieren'; }
    return best;
  }
  /** Aktuelles Objekt (oder ein bestimmtes) auslösen. */
  interact(item = this.current) {
    if (!item || !item.enabled()) return false;
    item.onInteract(item); this.emit('interact', item); return true;
  }
  /** Objekt nahe einem Bodenpunkt bzw. Bildschirmpunkt finden (für Tippen/Klicken). */
  pick(ground, screen, camera) {
    let best = null, bs = Infinity; const v = new THREE.Vector3();
    for (const it of this.items.values()) {
      if (!it.enabled()) continue; this.pos(it, v);
      let score = Infinity;
      if (ground) { const d = Math.hypot(v.x - ground.x, v.z - ground.z); if (d < Math.max(1.6, it.radius * 0.9)) score = d; }
      if (screen && camera) {
        v.y += it.pickHeight ?? 1.0; v.project(camera);
        if (v.z < 1) { const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight, ds = Math.hypot(sx - screen.x, sy - screen.y); if (ds < 46) score = Math.min(score, ds / 20); }
      }
      if (score < bs) { bs = score; best = it; }
    }
    return best;
  }
}
function esc(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
