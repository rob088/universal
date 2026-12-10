// V4 · Weltwandel „Antike“: dieselbe Karte wird mediterran (Umgebungspaket von Toolbot, src/world/antike-wandel.js).
// Auslöser: kit.events 'welt:wandel' { ziel: 'antike' | 'erde' } (dieses Modul sendet es; HUD und Paket hören darauf). Danach 'welt:gewandelt'.
// Dieses Modul ergänzt nur das Spiel: Überblendung, Look-Umschaltung, „Oliven pflücken“ an den Olivenbäumen des Pakets,
// Weltzustand im Dokument (data-welt).
import { MISSION as TX } from './mission-texts.js';

export function createWandel(kit, o) {
  const { terrain } = kit;
  const st = () => o.game.state();
  let on = false; const oliveItems = [];
  // ---- Oliven pflücken (auch für Pakete): { x, z, r?, onPick? } ----
  function registerOlives(points) {
    for (const pt of points) {
      const it = { id: 'olive' + oliveItems.length, type: 'baum', x: pt.x, z: pt.z, radius: 2.6, pickHeight: 2, ripe: true,
        label: () => (it.ripe ? 'Oliven pflücken' : 'Der Baum ist leer'), enabled: () => true,
        onInteract: () => {
          if (!it.ripe) { kit.toast(TX.oliveEmpty, 1800); return; }
          const s = st(), n = s.upg.includes('korb') ? 3 : 2; it.ripe = false; s.res.oliven = (s.res.oliven || 0) + n; s.total.oliven = (s.total.oliven || 0) + n; o.game.give(0, 0);
          kit.toast(`+${n} ${TX.olivePick}`, 1800); kit.player.userData.play && kit.player.userData.play('PickUp'); kit.events.emit('olive', n);
          if (s.total.oliven >= 5 && !s.visited.oliven) { s.visited.oliven = true; o.game.give(0, 0); setTimeout(() => kit.toast(TX.olivesDone, 3000), 1800); }
          setTimeout(() => { it.ripe = true; }, 45000); pt.onPick && pt.onPick(n);
        } };
      kit.interact.register(it); oliveItems.push(it); if (pt.r) kit.controller.colliders.push({ x: pt.x, z: pt.z, r: pt.r });
    }
    if (points.length) kit.addMarker({ id: 'olivenhain', type: 'holz', label: 'Olivenbäume', x: points[0].x, z: points[0].z });
  }

  function flash(show) { return new Promise((res) => { let f = document.querySelector('.v4-flash'); if (!f) { f = document.createElement('div'); f.className = 'v4-flash'; document.body.appendChild(f); } f.classList.toggle('off', !show); void f.offsetWidth; f.classList.toggle('on', show); setTimeout(res, show ? 950 : 1500); }); }
  function pickOliveTrees() {
    const V = terrain.zones.village, H = terrain.getHeightAt, list = [], cand = terrain.trees.list.filter((t) => t.alive && t.kind !== 'fir');
    const want = kit.Q.lite ? 12 : 18;
    cand.sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z));
    for (const t of cand) {
      if (list.length >= want) break; const d = Math.hypot(t.x - V.x, t.z - V.z); if (d < 12 || d > 90) continue;
      if (H(t.x, t.z) < 1 || list.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < 7)) continue;
      if (o.avoid && o.avoid.some((k) => Math.hypot(k.x - t.x, k.z - t.z) < k.r)) continue;
      list.push({ x: t.x, z: t.z });
    }
    return list;
  }
  async function apply({ animated = true } = {}) {
    if (on) return; on = true; if (animated) await flash(true);
    o.setLook('antike');
    kit.events.emit('welt:wandel', { ziel: 'antike', nach: 'antike', von: 'erde', quelle: 'spiel' });
    document.body.dataset.welt = 'antike'; document.body.classList.add('v4-antike');
    if (!oliveItems.length) registerOlives(pickOliveTrees());
    kit.events.emit('wandel', 'antike');
    if (animated) await flash(false);
  }
  return { apply, registerOlives, get active() { return on; }, get items() { return oliveItems; } };
}
