// Hilfen: Zufall, Kugel-Mathe (Spielfeld ist ein kleiner Planet), Rauschen
import * as THREE from 'three';

export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function latLon(lat, lon) { return new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)); }
export function northTangent(p) {
  const n = new THREE.Vector3(0, 1, 0).addScaledVector(p, -p.y);
  if (n.lengthSq() < 1e-6) n.set(1, 0, 0).addScaledVector(p, -p.x);
  return n.normalize();
}
const AX = new THREE.Vector3();
// Bewegung entlang eines Großkreises in Richtung dir (Einheits-Tangente); weitere Tangentenvektoren werden mitgedreht
export function moveDir(st, dir, angle, extras = []) {
  AX.crossVectors(st.pos, dir);
  if (AX.lengthSq() < 1e-10) return;
  AX.normalize();
  st.pos.applyAxisAngle(AX, angle).normalize();
  for (const v of extras) { v.applyAxisAngle(AX, angle); v.addScaledVector(st.pos, -v.dot(st.pos)).normalize(); }
}
export function turnAround(pos, v, a) { v.applyAxisAngle(pos, a); v.addScaledVector(pos, -v.dot(pos)).normalize(); }
const _m4 = new THREE.Matrix4(), _x = new THREE.Vector3();
export function placeOnSphere(obj, pos, fwd, R, lift = 0) {
  obj.position.copy(pos).multiplyScalar(R + lift);
  _x.crossVectors(pos, fwd);
  obj.quaternion.setFromRotationMatrix(_m4.makeBasis(_x, pos, fwd));
}
export function signedAngle(pos, a, b) { // Winkel von a nach b um die Achse pos
  const c = _x.crossVectors(a, b).dot(pos);
  return Math.atan2(c, a.dot(b));
}
export function vnoise(x, y, z) {
  const h = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); const fx = x - xi, fy = y - yi, fz = z - zi;
  const s = (t) => t * t * (3 - 2 * t); const u = s(fx), v = s(fy), w = s(fz); const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
