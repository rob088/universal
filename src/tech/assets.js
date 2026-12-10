// Modell-Lader für V2.1 (CC0-Modelle aus models/v21/, KTX2-Texturen + Meshopt-Geometrie).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from '../vendor/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from '../vendor/jsm/libs/meshopt_decoder.module.js';

let loader = null; const cache = {};
export const BASE = './models/v21/';
export function initAssets(renderer) {
  if (loader) return loader;
  const ktx2 = new KTX2Loader().setTranscoderPath('./vendor/basis/').detectSupport(renderer);
  loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
  return loader;
}
/** @returns {Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF>} */
export function loadModel(name) {
  if (!loader) throw new Error('initAssets(renderer) zuerst aufrufen');
  return (cache[name] ||= loader.loadAsync(BASE + name + '.glb').then((g) => { simplify(g.scene); return g; }));
}
/** Physikalische Materialien -> einfache Standard-Materialien (schneller auf Handys). Blätter/Gras ohne Normal-Map
 *  (verhindert dunkle Flecken auf Rückseiten und spart Rechenzeit). */
function simplify(root) {
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const conv = (m) => {
      if (done.has(m)) return done.get(m);
      const leaf = m.alphaTest > 0 || m.side === THREE.DoubleSide;
      const n = new THREE.MeshStandardMaterial({ name: m.name, map: m.map || null, color: m.color, roughness: Math.max(0.6, m.roughness ?? 0.8), metalness: 0,
        normalMap: leaf ? null : m.normalMap || null, alphaTest: m.alphaTest || 0, side: m.side, transparent: false, vertexColors: m.vertexColors });
      if (leaf) n.shadowSide = THREE.DoubleSide;
      done.set(m, n); return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
}
/** Alle Meshes eines Modells als {geometry, material} (Weltmatrix eingerechnet) – für InstancedMesh. */
export function meshParts(gltf) {
  const parts = []; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) { const g = toFloat(o.geometry.clone()); g.applyMatrix4(o.matrixWorld); parts.push({ geometry: g, material: o.material }); } });
  return parts;
}
// quantisierte Attribute (Int16/Int8, normalisiert) in Float32 umwandeln, sonst schneidet applyMatrix4 die Werte bei ±1 ab
function toFloat(g) {
  for (const k of ['position', 'normal', 'tangent']) {
    const a = g.attributes[k]; if (!a || a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const n = a.count, s = a.itemSize, out = new Float32Array(n * s);
    for (let i = 0; i < n; i++) { out[i * s] = a.getX(i); if (s > 1) out[i * s + 1] = a.getY(i); if (s > 2) out[i * s + 2] = a.getZ(i); if (s > 3) out[i * s + 3] = a.getW(i); }
    g.setAttribute(k, new THREE.BufferAttribute(out, s));
  }
  return g;
}
export function boundsOf(gltf) { return new THREE.Box3().setFromObject(gltf.scene); }
