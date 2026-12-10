// V6 · Monster (Platzhalter aus eigenen Grundformen, kein Blut): die einzigen Ziele des Bändigens (kein PvP, Robin 10.12.2026).
// Je Welt wenige Monster als EIN InstancedMesh (Körper) + EIN InstancedMesh (Augen) = 2 Draw-Calls. Getroffen: schrumpfen, bei 0 Leben lösen sie sich in Luft auf.
import * as THREE from 'three';
import FIGUREN from './figuren.json' with { type: 'json' };

const M = FIGUREN.monster;
export function createMonster(kit, o = {}) {
  const welten = {}; const api = { welten, liste: () => (welten[kit.welt || 'erde'] || { liste: [] }).liste, treffer };
  const geo = new THREE.SphereGeometry(0.9, 12, 8); geo.scale(1, 0.75, 1);
  const auge = new THREE.SphereGeometry(0.13, 6, 4);
  function bauen(welt, parent, orte) {
    const n = orte.length;
    const koerper = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#3b2a52' }), n); koerper.name = 'v6-monster';
    const augen = new THREE.InstancedMesh(auge, new THREE.MeshBasicMaterial({ color: '#ffd84d' }), n * 2); augen.name = 'v6-monster-augen';
    koerper.frustumCulled = augen.frustumCulled = false; koerper.castShadow = !kit.Q.lite;
    parent.add(koerper, augen);
    const liste = orte.map((p, i) => ({ id: 'monster:' + welt + ':' + i, i, heim: p, x: p.x, z: p.z, y: 0, leben: M.leben, weg: 0, phase: i * 1.7, s: 1 }));
    welten[welt] = { koerper, augen, liste };
  }
  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  function treffer(id, schaden) {
    for (const w of Object.values(welten)) for (const m of w.liste) if (m.id === id && m.leben > 0) {
      m.leben = Math.max(0, m.leben - schaden); m.wackeln = 0.3;
      kit.events.emit('monster:getroffen', { id, schaden, leben: m.leben });
      if (m.leben === 0) { m.weg = M.wiederSekunden; kit.events.emit('monster:besiegt', { id }); }
      return true;
    }
    return false;
  }
  kit.onUpdate((dt) => {
    const w = welten[kit.welt || 'erde']; if (!w) return;
    const T = kit.terrain, pp = kit.player.position;
    // Nur in der Nähe zeichnen (Budget an den Messpunkten unverändert)
    const nah = w.liste.some((m) => Math.hypot(m.x - pp.x, m.z - pp.z) < 70); w.koerper.visible = w.augen.visible = nah; if (!nah) return;
    for (const m of w.liste) {
      m.phase += dt;
      if (m.weg > 0) { m.weg -= dt; m.s = Math.max(0, m.s - dt * 2); if (m.weg <= 0) { m.leben = M.leben; m.x = m.heim.x; m.z = m.heim.z; } }
      else { m.s = Math.min(1, m.s + dt); const dx = pp.x - m.x, dz = pp.z - m.z, d = Math.hypot(dx, dz);
        if (d < 22 && d > 3) { m.x += (dx / d) * dt * 1.4; m.z += (dz / d) * dt * 1.4; } else if (d >= 22) { m.x += (m.heim.x - m.x) * dt * 0.3; m.z += (m.heim.z - m.z) * dt * 0.3; } }
      m.y = T.getHeightAt(m.x, m.z) + 0.6 + Math.abs(Math.sin(m.phase * 3)) * 0.25;
      const k = (m.wackeln = Math.max(0, (m.wackeln || 0) - dt)) > 0 ? 1 + Math.sin(m.phase * 40) * 0.12 : 1;
      const g = (0.6 + 0.4 * (m.leben / M.leben)) * m.s;
      const ry = Math.atan2(pp.x - m.x, pp.z - m.z); q.setFromAxisAngle(v.set(0, 1, 0), ry);
      mat.compose(v.set(m.x, m.y, m.z), q, sc.set(g * k, g / k, g * k)); w.koerper.setMatrixAt(m.i, mat);
      for (const s of [-1, 1]) { const ox = Math.cos(ry) * 0.3 * s * g, oz = -Math.sin(ry) * 0.3 * s * g;
        mat.compose(v.set(m.x + ox + Math.sin(ry) * 0.75 * g, m.y + 0.25 * g, m.z + oz + Math.cos(ry) * 0.75 * g), q, sc.set(g, g, g)); w.augen.setMatrixAt(m.i * 2 + (s > 0 ? 1 : 0), mat); }
    }
    w.koerper.instanceMatrix.needsUpdate = true; w.augen.instanceMatrix.needsUpdate = true;
  }, 'alle');
  api.bauen = bauen;
  return api;
}
