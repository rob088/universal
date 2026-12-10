// Vegetation V2.1: detaillierte CC0-Bäume in Spielernähe (Instanzen, LOD-Tausch gegen die einfachen Formen),
// Gras und Farn als Ring um den Spieler (Instanzen), Wind über einen Vertex-Shader-Zusatz.
import * as THREE from 'three';
import { loadModel, meshParts, boundsOf } from './assets.js';

export const WIND = { value: 0 };
/** Wind in ein Material einbauen (Ausschlag wächst mit der Höhe im Modell). */
export function addWind(mat, k = 1) {
  if (!mat || mat.userData.wind) return; mat.userData.wind = true;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.17;
      #else
        float ph = 0.0;
      #endif
      float hh = max(position.y, 0.0);
      float sway = hh * hh * ${(0.0035 * k).toFixed(5)};
      transformed.x += sin(uWind * 1.7 + ph) * sway + sin(uWind * 4.3 + ph * 3.0) * sway * 0.25;
      transformed.z += cos(uWind * 1.3 + ph) * sway * 0.8;`);
  };
  const vs = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { vs(sh, r);
    // dunkle Ränder aus den Mip-Stufen (schwarze transparente Pixel) ausgleichen
    if (mat.alphaTest > 0) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb /= max(diffuseColor.a, 0.4);');
  };
  mat.customProgramCacheKey = () => 'wind' + k + (mat.alphaTest > 0 ? 'a' : '');
  mat.needsUpdate = true;
}

// Blätter/Gras: weiche Normalen (nach oben bzw. aus der Krone heraus) statt harter Blatt-Normalen -> keine schwarzen Rückseiten
function softNormals(g, mode) {
  const p = g.attributes.position, n = g.attributes.normal; if (!n) return;
  g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); const v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    if (mode === 'up') v.set(0, 1, 0);
    else { o.set(p.getX(i) - c.x, (p.getY(i) - c.y) * 0.6, p.getZ(i) - c.z).normalize(); v.set(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.25).addScaledVector(o, 0.75); v.y += 0.25; v.normalize(); }
    n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
}

const TREE_MODELS = { fir: ['fichte', 'kiefer'], leaf: ['buche', 'birke'] };

export function createVegetation(kit, o = {}) {
  const { scene, terrain } = kit; const Z = terrain.zones, H = terrain.getHeightAt;
  const st = { lite: !!o.lite, ready: false, near: 0 };
  // Detail-Bäume nur nah am Spieler (je ~5k Dreiecke), weiter weg die einfachen instanzierten Bäume
  const conf = () => (st.lite ? { R: 32, cap: 4, total: 12, cell: 5.5, ring: 26, gmax: 110, fmax: 60 } : { R: 50, cap: 8, total: 20, cell: 4, ring: 34, gmax: 200, fmax: 120 });
  for (const m of terrain.trees.crownMats) addWind(m, 0.6);

  // ---------- detaillierte Bäume ----------
  const models = {}; // name -> {meshes:[InstancedMesh], scale, used}
  async function loadTrees() {
    const names = [...TREE_MODELS.fir, ...TREE_MODELS.leaf];
    const gl = await Promise.all(names.map((n) => loadModel(n)));
    names.forEach((n, i) => {
      const parts = meshParts(gl[i]); const b = boundsOf(gl[i]); const h = b.max.y - b.min.y || 10;
      const cap = 16; const meshes = parts.map((pp) => {
        const mat = pp.material; if (/leav|needle|twig|branch/i.test(mat.name)) addWind(mat, 1); if (mat.alphaTest > 0) softNormals(pp.geometry, 'crown');
        const im = new THREE.InstancedMesh(pp.geometry, mat, cap); im.count = 0; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = true; scene.add(im); return im;
      });
      models[n] = { meshes, h, cap };
    });
    st.ready = true; refresh(true);
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let lastP = new THREE.Vector3(1e9, 0, 0), timer = 0, lastYaw = 0;
  function refresh(force) {
    const p = kit.player.position, c = conf();
    const cy = kit.cam ? kit.cam.yaw : 0; if (!force && p.distanceToSquared(lastP) < 4 && Math.abs(cy - lastYaw) < 0.5) return; lastP.copy(p); lastYaw = cy;
    if (st.ready) {
      const list = terrain.trees.list; const cand = [];
      const yaw = kit.cam ? kit.cam.yaw : 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      for (const t of list) { const dx = t.x - p.x, dz = t.z - p.z, d = dx * dx + dz * dz; if (d < c.R * c.R && t.alive) { const front = (dx * fx + dz * fz) / (Math.sqrt(d) || 1); cand.push([d * (front > 0.2 ? 1 : front > -0.3 ? 2.2 : 5), t]); } }
      cand.sort((a, b) => a[0] - b[0]);
      for (const k in models) models[k].used = 0;
      const chosen = new Set();
      for (const [, t] of cand) {
        const name = TREE_MODELS[t.kind][t.i % 2]; const M = models[name]; if (!M || M.used >= Math.min(M.cap, c.cap)) continue; if (chosen.size >= c.total) break;
        q.setFromAxisAngle(up, t.rot); const sc = (8.6 * t.s) / M.h; sv.set(sc, sc * (0.9 + (t.i % 5) * 0.05), sc); pv.set(t.x, t.y - 0.15, t.z);
        m4.compose(pv, q, sv); for (const im of M.meshes) im.setMatrixAt(M.used, m4); M.used++; chosen.add(t);
      }
      for (const k in models) for (const im of models[k].meshes) { im.count = models[k].used; im.instanceMatrix.needsUpdate = true; im.boundingSphere = null; if (im.count) im.computeBoundingSphere(); }
      for (const t of list) terrain.trees.setNear(t, chosen.has(t));
      st.near = chosen.size;
    }
    placeGround(p, c);
  }
  terrain.trees.onChange = () => refresh(true);

  // ---------- Gras und Farn (Ring um den Spieler) ----------
  let grass = null, fern = null;
  async function loadGround() {
    const [g, f] = await Promise.all([loadModel('gras'), loadModel('farn')]);
    const mk = (gl, cap) => { const pp = meshParts(gl)[0]; softNormals(pp.geometry, 'up'); addWind(pp.material, gl === g ? 50 : 15); const im = new THREE.InstancedMesh(pp.geometry, pp.material, cap); im.count = 0; im.frustumCulled = true; im.receiveShadow = true; scene.add(im); return im; };
    grass = mk(g, 320); fern = mk(f, 180); refresh(true);
  }
  const hsh = (i, j, k) => { let n = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function placeGround(p, c) {
    if (!grass) return;
    let ng = 0, nf = 0; const ci = Math.floor(p.x / c.cell), cj = Math.floor(p.z / c.cell), r = Math.ceil(c.ring / c.cell);
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      const x = (i + hsh(i, j, 1)) * c.cell, z = (j + hsh(i, j, 2)) * c.cell;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 > c.ring * c.ring) continue;
      if ((terrain.clearings || []).some((c) => Math.hypot(x - c.x, z - c.z) < c.r * 0.9) || terrain.inZone(x, z, 'village', 0.55) || terrain.inZone(x, z, 'station', 1.1) || terrain.inZone(x, z, 'future1', 1.2)) continue;
      const y = H(x, z); if (y > 30 || terrain.normalAt(x, z).y < 0.82) continue;
      const forest = terrain.inZone(x, z, 'forest'); const useFern = forest ? hsh(i, j, 3) < 0.55 : hsh(i, j, 3) < 0.08;
      const sc = 0.7 + hsh(i, j, 4) * 0.7; q.setFromAxisAngle(up, hsh(i, j, 5) * 6.283); sv.setScalar(useFern ? sc * 0.8 : sc); pv.set(x, y - 0.05, z); m4.compose(pv, q, sv);
      if (useFern) { if (nf < c.fmax) fern.setMatrixAt(nf++, m4); } else if (ng < c.gmax) grass.setMatrixAt(ng++, m4);
    }
    grass.count = ng; fern.count = nf; grass.instanceMatrix.needsUpdate = fern.instanceMatrix.needsUpdate = true;
    for (const im of [grass, fern]) { im.boundingSphere = null; if (im.count) im.computeBoundingSphere(); }
  }

  loadTrees().catch((e) => console.warn('Bäume (Detail) nicht geladen', e));
  loadGround().catch((e) => console.warn('Gras nicht geladen', e));
  kit.onUpdate((dt) => { WIND.value += dt; timer -= dt; if (timer <= 0) { timer = 0.35; refresh(false); } });
  return {
    state: st,
    setLite(on) { st.lite = on; for (const k in models) for (const im of models[k].meshes) im.castShadow = false; refresh(true); },
    counts: () => ({ nearTrees: st.near, grass: grass ? grass.count : 0, fern: fern ? fern.count : 0 }),
  };
}
