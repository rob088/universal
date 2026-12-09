import * as THREE from 'three';
import { northTangent } from '../util.js';

// Transporter-Ring (Tor zu einer anderen Stufe). key: 'gate' (weiter) oder 'back' (zurück)
export function portal(W, key, label, target, color, locked = false) {
  const { S } = W; const def = W.era[key]; if (!def) return null;
  const pos = W.extra[key], fwd = northTangent(pos);
  const g = new THREE.Group();
  g.add(S.vcMesh([
    { g: new THREE.CylinderGeometry(3.4, 3.7, 0.5, 20), c: '#8c97b3', p: [0, 0.25, 0] },
    { g: new THREE.CylinderGeometry(2.7, 2.7, 0.12, 20), c: '#2a3350', p: [0, 0.55, 0] },
    { g: new THREE.BoxGeometry(0.5, 6, 0.5), c: '#6a7390', p: [-2.6, 3.2, 0] }, { g: new THREE.BoxGeometry(0.5, 6, 0.5), c: '#6a7390', p: [2.6, 3.2, 0] },
  ], true, 0.06));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 8, 32), S.basic(color)); ring.position.y = 3.2; g.add(ring);
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 28), m); disc.position.y = 3.2; g.add(disc);
  const lab = S.labelSprite(label, '#bfe8ff', 3.6); lab.position.y = 7.4; g.add(lab);
  if (!W.lite) { const gs = S.glowSprite(color, 9, 0.35); gs.position.y = 3.2; g.add(gs); }
  W.put(g, pos, fwd, 0, 0, 0, 0, 3.4);
  const P = { disc, ring, mat: m, active: !locked };
  const set = (on) => { P.active = on; const c = on ? color : '#ff5a5a'; m.color.set(c); ring.material.color.set(c); m.opacity = on ? 0.7 : 0.3; };
  set(!locked);
  W.tick.push((dt, t) => { disc.scale.setScalar(1 + Math.sin(t * 3 + (key === 'gate' ? 0 : 2)) * 0.05); });
  if (key === 'gate') W.setGate = set;
  W.addInteract({ id: key, kind: 'gate', pos, range: 6.5, label, target, forward: key === 'gate' });
  return P;
}
