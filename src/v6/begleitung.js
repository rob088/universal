// V6 · Mayas Katze (Robin, 10.12.2026, 10:16/10:18): Maya hat ihre Katze (ohne Namen, bändigt nicht). Keine feste Gruppe, keine Wahl-Abfrage.
// Ist Maya die Spielfigur, folgt ihr die Katze. Ereignis begleitung:gewaehlt { figur: 'maya', wahl: 'katze' | 'andere' } (Zustände allein_mit_katze | mit_anderen; heute immer Katze).
// Katze: Platzhalter aus eigenen Grundformen bis zur Modell-Lieferung (Kandidat in figuren.json begleiter.katze).
import * as THREE from 'three';

export function createBegleitung(kit, o) {
  const { figur } = o; const api = { wahl: 'katze', katze: null };
  // Katze (Platzhalter): Körper, Kopf, Ohren, Schwanz als EIN Netz; folgt der Figur
  function bauKatze() {
    const teile = [];
    const add = (g, x, y, z) => { g.translate(x, y, z); teile.push(g); };
    const k = new THREE.SphereGeometry(0.18, 10, 8); k.scale(1, 0.8, 1.6); add(k, 0, 0.22, 0);
    add(new THREE.SphereGeometry(0.12, 10, 8), 0, 0.36, 0.28);
    for (const s of [-1, 1]) { const ohr = new THREE.ConeGeometry(0.04, 0.09, 4); add(ohr, s * 0.06, 0.48, 0.28); }
    const sw = new THREE.CylinderGeometry(0.025, 0.02, 0.32, 5); sw.rotateX(-0.9); add(sw, 0, 0.36, -0.36);
    for (const [x, z] of [[-0.08, 0.15], [0.08, 0.15], [-0.08, -0.15], [0.08, -0.15]]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 5), x, 0.08, z);
    const geo = mergeGeos(teile);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#8a7a6a' })); m.name = 'v6-katze'; m.castShadow = !kit.Q.lite; m.userData.weltUebergreifend = true;
    return m;
  }
  function mergeGeos(gs) {
    const pos = [], nor = [], idx = []; let off = 0;
    for (const g of gs) { const gi = g.index ? g : g; const p = gi.attributes.position, n = gi.attributes.normal;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
      if (gi.index) for (let i = 0; i < gi.index.count; i++) idx.push(gi.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
      off += p.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  }
  function katzeZeigen() {
    const an = figur() === 'maya';
    if (an && !api.katze) { api.katze = bauKatze(); kit.scene.add(api.katze); const p = kit.player.position; api.katze.position.set(p.x + 1.2, kit.terrain.getHeightAt(p.x + 1.2, p.z), p.z); }
    if (api.katze) api.katze.visible = an;
  }
  kit.onUpdate((dt) => {
    const c = api.katze; if (!c || !c.visible) return; const p = kit.player.position; const dx = p.x - c.position.x, dz = p.z - c.position.z, d = Math.hypot(dx, dz);
    if (d > 30) { c.position.set(p.x - 1, 0, p.z - 1); } else if (d > 1.6) { const v = Math.min(d - 1.6, dt * Math.max(2.5, d * 1.5)); c.position.x += (dx / d) * v; c.position.z += (dz / d) * v; c.rotation.y = Math.atan2(dx, dz); }
    c.position.y = kit.terrain.getHeightAt(c.position.x, c.position.z);
  }, 'alle');
  /** Nach der Figurwahl aufrufen: Maya bekommt ihre Katze. */
  let zuletzt = null;
  api.figurGewaehlt = () => { katzeZeigen(); const f = figur(); if (f === 'maya' && zuletzt !== 'maya') kit.events.emit('begleitung:gewaehlt', { figur: 'maya', wahl: 'katze' }); zuletzt = f; };
  return api;
}
