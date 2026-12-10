// Zeichenaufrufe sparen: Teile mit gleichem Material zu einem Netz verschmelzen (Budget der Antike, siehe ITERATION-1.md Abschnitt 4).
// - mergeSkinned(model): Hautnetze einer Figur mit demselben Skelett und Material -> je ein Netz (Knochen und Animation bleiben gleich).
// - mergeStatic(group): feste Einzelteile (Köcher, Bogen, Schmuck) -> ein Netz mit Eckenfarben.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';

const sameMatrix = (a, b) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < 1e-5);
const commonAttrs = (geos) => { const names = Object.keys(geos[0].attributes).filter((n) => geos.every((g) => g.attributes[n])); return names; };
// Eckdaten in gleiche Form bringen (keine verschränkten oder quantisierten Puffer): Fließkomma, skinIndex als 16 Bit
function plain(a, asIndex) {
  const n = a.count, k = a.itemSize, arr = asIndex ? new Uint16Array(n * k) : new Float32Array(n * k);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) arr[i * k + j] = [a.getX, a.getY, a.getZ, a.getW][j].call(a, i);
  return new THREE.BufferAttribute(arr, k);
}
function unify(geos) {
  const names = commonAttrs(geos);
  const list = geos.map((g) => { const c = new THREE.BufferGeometry(); for (const n of names) c.setAttribute(n, plain(g.attributes[n], n === 'skinIndex')); if (g.index) c.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1)); return c; });
  const idx = list.filter((g) => g.index).length;
  return idx === 0 || idx === list.length ? list : list.map((g) => (g.index ? g.toNonIndexed() : g));
}

/** Hautnetze mit gleichen Knochen und gleichem Material zusammenlegen. Jedes Teil bringt seine eigenen Umkehrmatrizen mit:
 *  das gemeinsame Skelett hängt die Knochenliste jedes Teils hintereinander (gleiche Knochen mehrfach), so bleibt die Haut exakt wie vorher.
 *  Gibt die Anzahl eingesparter Zeichenaufrufe zurück. */
export function mergeSkinned(model) {
  model.updateMatrixWorld(true);
  const groups = new Map();
  model.traverse((o) => {
    if (!o.isSkinnedMesh || Array.isArray(o.material) || !o.visible || !o.skeleton) return;
    if (o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) return;
    const k = o.skeleton.bones.length + '|' + o.skeleton.bones[0].uuid + '|' + o.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o);
  });
  let saved = 0;
  for (const list0 of groups.values()) {
    const first = list0[0];
    const list = list0.filter((o) => o.skeleton.bones.every((bn, i) => bn === first.skeleton.bones[i]) && sameMatrix(o.bindMatrix, first.bindMatrix) && sameMatrix(o.matrixWorld, first.matrixWorld));
    if (list.length < 2) continue;
    const nb = first.skeleton.bones.length, bones = [], inv = [];
    const geos = unify(list.map((o) => o.geometry)).map((g, k) => {
      const si = g.attributes.skinIndex, n = si.count, arr = new Uint16Array(n * 4);
      for (let i = 0; i < n * 4; i++) arr[i] = si.array[i] + k * nb;
      g.setAttribute('skinIndex', new THREE.BufferAttribute(arr, 4));
      bones.push(...list[k].skeleton.bones); inv.push(...list[k].skeleton.boneInverses.map((m) => m.clone())); return g;
    });
    const merged = mergeGeometries(geos, false); if (!merged) continue;
    const m = new THREE.SkinnedMesh(merged, first.material); m.name = 'v4-' + first.name; m.frustumCulled = false;
    m.castShadow = list.some((o) => o.castShadow); m.receiveShadow = first.receiveShadow; m.renderOrder = first.renderOrder;
    m.position.copy(first.position); m.quaternion.copy(first.quaternion); m.scale.copy(first.scale); m.updateMatrixWorld(true);
    first.parent.add(m); m.updateMatrixWorld(true);
    m.bind(new THREE.Skeleton(bones, inv), first.bindMatrix);
    for (const o of list) o.parent.remove(o);
    saved += list.length - 1;
  }
  return saved;
}

/** Alle festen Netze unter group (außer skip) zu einem Netz mit Eckenfarben verschmelzen; Linien und Punkte bleiben. */
export function mergeStatic(group, skip = []) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const parts = [];
  group.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !skip.includes(o) && !Array.isArray(o.material) && o.geometry) parts.push(o); });
  if (parts.length < 2) return 0;
  const geos = parts.map((o) => {
    const g = o.geometry.clone(); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const c = o.material.color || new THREE.Color('#fff'), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  });
  const merged = mergeGeometries(unify(geos), false); if (!merged) return 0;
  const p0 = parts[0].material;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p0.roughness ?? 0.7, metalness: p0.metalness ?? 0, side: THREE.DoubleSide, emissive: new THREE.Color('#000'), flatShading: !!p0.flatShading });
  const m = new THREE.Mesh(merged, mat); m.name = 'v4-fest'; m.castShadow = parts.some((o) => o.castShadow);
  for (const o of parts) o.parent.remove(o);
  group.add(m);
  return parts.length - 1;
}
