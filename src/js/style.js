// Stil: Toon-Material mit Verlaufskarte + warmes Randlicht, Toon-Kanten (Outline), Glow, Beschriftungen, einfache Bauteile
import * as THREE from 'three';

export const Q = { lite: false };

const GRAD = (() => {
  const t = new THREE.DataTexture(new Uint8Array([84, 150, 214, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})();
export function toon(color, o = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, toneMapped: false, ...o });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      'float rimF = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);\n' +
      'outgoingLight += vec3(1.0, 0.62, 0.30) * rimF * 0.45;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'toonrim2';
  return m;
}
export const mat = (c, o = {}) => toon(c, o);
export const glowMat = (c, o = {}) => toon(c, { emissive: c, emissiveIntensity: 0.95, ...o });
export const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
let _VC = null;
export const VC = () => (_VC ||= toon('#ffffff', { vertexColors: true }));
export function mesh(geo, m, x = 0, y = 0, z = 0) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = !Q.lite; return me; }

// ---- Formen zusammenfassen (Vertexfarben, "handgemalter" Verlauf) ----
const _m4 = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export function merge(parts) {
  const pos = [], nor = [], col = [];
  parts.forEach(({ g, c, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], grad = 0.4 }) => {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.computeBoundingBox(); const bb = geo.boundingBox; const h = (bb.max.y - bb.min.y) || 1;
    _m4.compose(_p.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2]));
    _nm.getNormalMatrix(_m4);
    const pa = geo.attributes.position, na = geo.attributes.normal; const base = new THREE.Color(c);
    for (let i = 0; i < pa.count; i++) {
      const t = (pa.getY(i) - bb.min.y) / h; const k = 1 - grad / 2 + grad * t;
      _p.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(_m4); pos.push(_p.x, _p.y, _p.z);
      _p.set(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(_nm).normalize(); nor.push(_p.x, _p.y, _p.z);
      _c.copy(base).multiplyScalar(k); col.push(_c.r, _c.g, _c.b);
    }
    geo.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export function vcMesh(parts, shadow = true, outline = 0.05) {
  const m = new THREE.Mesh(merge(parts), VC()); m.castShadow = shadow && !Q.lite;
  if (outline && !Q.lite) { const g = new THREE.Group(); g.add(m); addOutline(m, outline); return g; }
  return m;
}

// ---- Toon-Kanten: Rückseiten-Hülle entlang geglätteter Normalen ----
const _olCache = new Map();
export function outlineMaterial(width = 0.05, color = '#1b1033') {
  const key = width + color; if (_olCache.has(key)) return _olCache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uW = { value: width };
    sh.vertexShader = 'uniform float uW;\nattribute vec3 onormal;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( onormal );')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n transformed += normalize(objectNormal) * uW;\n#else\n transformed += normalize(onormal) * uW;\n#endif');
  };
  m.customProgramCacheKey = () => 'ol' + key;
  _olCache.set(key, m); return m;
}
export function smoothNormals(geo) {
  if (geo.attributes.onormal) return geo;
  const p = geo.attributes.position, n = geo.attributes.normal; const map = new Map(); const key = (i) => Math.round(p.getX(i) * 2000) + ',' + Math.round(p.getY(i) * 2000) + ',' + Math.round(p.getZ(i) * 2000);
  for (let i = 0; i < p.count; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const a = map.get(key(i)); const l = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; }
  geo.setAttribute('onormal', new THREE.BufferAttribute(out, 3)); return geo;
}
export function addOutline(m, width = 0.05, color) {
  if (Q.lite || !m.isMesh || m.userData.noOutline) return null;
  smoothNormals(m.geometry);
  const om = outlineMaterial(width, color);
  let o;
  if (m.isSkinnedMesh) { o = new THREE.SkinnedMesh(m.geometry, om); o.bind(m.skeleton, m.bindMatrix); o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); (m.parent || m).add(o); }
  else { o = new THREE.Mesh(m.geometry, om); m.add(o); }
  o.userData.noOutline = true; o.frustumCulled = false; o.castShadow = false; o.name = 'outline';
  return o;
}

// ---- Glow, Beschriftung ----
let _glowTex = null;
export function glowTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  _glowTex = new THREE.CanvasTexture(c); _glowTex.colorSpace = THREE.SRGBColorSpace; return _glowTex;
}
export function glowSprite(color, size, opacity = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.scale.setScalar(size); return sp;
}
export function labelSprite(text, color = '#f1d98a', w = 3.4) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = 'rgba(8,16,30,0.86)'; x.strokeStyle = color; x.lineWidth = 4;
  x.beginPath(); x.moveTo(16, 5); x.lineTo(304, 5); x.lineTo(316, 40); x.lineTo(304, 75); x.lineTo(16, 75); x.lineTo(4, 40); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = color; x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 43, 290);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sp.scale.set(w, w * 0.25, 1); sp.renderOrder = 5; return sp;
}
export function hitSphere(r, y = 0) { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); h.position.y = y; return h; }

// Atmosphäre: weicher Glow am Horizont des Planeten
export function atmosphere(R, color, k = 1.14) {
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float d = abs(dot(vN, vV)); float f = pow(1.0 - d, 3.0); gl_FragColor = vec4(c * f * 1.5, f); }',
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(R * k, 40, 24), m); s.renderOrder = -1; return s;
}

// ---- Bauteile ----
export function buildTree(r, pal = null) {
  const s = 0.9 + r() * 0.8; const blossom = r() < 0.16;
  const hue = blossom ? 0.9 + r() * 0.06 : 0.27 + r() * 0.14;
  const col = (l) => new THREE.Color().setHSL(hue % 1, 0.58, l);
  const lean = (r() - 0.5) * 0.08; const can = (rad) => new THREE.IcosahedronGeometry(rad, 1);
  const m = vcMesh([
    { g: new THREE.CylinderGeometry(0.22, 0.42, 2.4, 7), c: '#8a5a38', p: [0, 1.2, 0], r: [0, 0, lean], grad: 0.5 },
    { g: can(1.45), c: col(0.36), p: [0, 3.4, 0], s: [1, 0.9, 1], grad: 0.55 },
    { g: can(1.1), c: col(0.44), p: [0.95, 3.7, 0.3], grad: 0.5 },
    { g: can(1.0), c: col(0.4), p: [-0.9, 3.6, -0.4], grad: 0.5 },
    { g: can(0.95), c: col(0.52), p: [0.1, 4.45, 0.1], grad: 0.5 },
  ], true, 0.07);
  m.scale.setScalar(s); m.userData.radius = 0.7 * s; return m;
}
export function buildRock(r, hue = 0.66) {
  const s = 0.5 + r() * 1.1;
  const parts = [{ g: new THREE.DodecahedronGeometry(1, 0), c: new THREE.Color().setHSL(hue + r() * 0.06, 0.18, 0.46 + r() * 0.12), s: [1 + r() * 0.5, 0.75, 1 + r() * 0.4], r: [0, r() * 6, 0], grad: 0.6 }];
  if (r() < 0.5) parts.push({ g: new THREE.IcosahedronGeometry(0.75, 0), c: new THREE.Color().setHSL(0.3, 0.6, 0.45), p: [0, 0.55, 0], s: [1.1, 0.35, 1.1], r: [0, r() * 6, 0], grad: 0.2 });
  const m = vcMesh(parts, true, 0.06); m.position.y = 0.2 * s; m.scale.setScalar(s);
  const g = new THREE.Group(); g.add(m); g.userData.radius = 1.0 * s; return g;
}
export function buildHouse(r) {
  const w = 3.2 + r() * 1.6, d = 3 + r() * 1.4, h = 2.4 + r() * 1.2;
  const wall = new THREE.Color().setHSL(r() * 0.12 + 0.05, 0.35, 0.78), roof = new THREE.Color().setHSL([0.0, 0.58, 0.07][Math.floor(r() * 3)], 0.5, 0.42);
  const parts = [
    { g: new THREE.BoxGeometry(w, h, d), c: wall, p: [0, h / 2, 0], grad: 0.3 },
    { g: new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.8, 4), c: roof, p: [0, h + 0.9, 0], r: [0, Math.PI / 4, 0], s: [w / Math.max(w, d), 1, d / Math.max(w, d)], grad: 0.4 },
    { g: new THREE.BoxGeometry(0.7, 1.3, 0.12), c: '#6a4a38', p: [0, 0.65, d / 2 + 0.03] },
    { g: new THREE.BoxGeometry(0.8, 0.7, 0.1), c: '#ffe29a', p: [w * 0.28, h * 0.62, d / 2 + 0.03] },
    { g: new THREE.BoxGeometry(0.8, 0.7, 0.1), c: '#ffe29a', p: [-w * 0.28, h * 0.62, d / 2 + 0.03] },
    { g: new THREE.BoxGeometry(0.5, 1.4, 0.5), c: '#a05a4a', p: [w * 0.25, h + 1.2, -d * 0.15] },
  ];
  const m = vcMesh(parts, true, 0.06); const g = new THREE.Group(); g.add(m); g.userData.radius = Math.max(w, d) * 0.62; return g;
}
export function buildLamp(color = '#ffe9a8') {
  const g = new THREE.Group();
  g.add(vcMesh([{ g: new THREE.CylinderGeometry(0.09, 0.14, 3.2, 6), c: '#3c4458', p: [0, 1.6, 0] }, { g: new THREE.CylinderGeometry(0.28, 0.2, 0.3, 8), c: '#3c4458', p: [0, 3.3, 0] }], false, 0.04));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), basic(color)); b.position.y = 3.6; g.add(b);
  if (!Q.lite) { const s = glowSprite(color, 2.6, 0.7); s.position.y = 3.6; g.add(s); }
  g.userData.radius = 0.3; return g;
}
export function buildGem(color, size = 0.55) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(size), basic(color)); m.scale.y = 1.4; g.add(m);
  const w = new THREE.Mesh(new THREE.OctahedronGeometry(size * 1.18), basic('#ffffff', { wireframe: true, transparent: true, opacity: 0.45 })); w.scale.y = 1.4; g.add(w);
  if (!Q.lite) g.add(glowSprite(color, size * 5, 0.8));
  g.userData = { core: m, wire: w }; return g;
}
// Missions-Standort (Runen, Ring, Strahl, Kristall)
let _rune = null;
function runeTexture() {
  if (_rune) return _rune;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.translate(128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 120, 0, 7); x.stroke();
  x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 78, 0, 7); x.stroke(); x.lineWidth = 5;
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i / 12 * Math.PI * 2); x.beginPath(); x.moveTo(0, -112); x.lineTo(7, -98); x.lineTo(-5, -88); x.stroke(); x.restore(); }
  x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; x.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); } x.closePath(); x.stroke();
  _rune = new THREE.CanvasTexture(c); _rune.colorSpace = THREE.SRGBColorSpace; return _rune;
}
export function buildSiteMarker(accent) {
  const g = new THREE.Group(); const tints = [];
  const runeMat = new THREE.MeshBasicMaterial({ map: runeTexture(), color: accent, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const runes = new THREE.Mesh(new THREE.CircleGeometry(2.3, 28), runeMat); runes.rotation.x = -Math.PI / 2; runes.position.y = 0.06; g.add(runes); tints.push(runeMat);
  const beamMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.9, 9, 16, 1, true), beamMat); beam.position.y = 4.5; g.add(beam); tints.push(beamMat);
  const gemMat = basic(accent); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), gemMat); gem.scale.y = 1.4; gem.position.y = 5.6; g.add(gem); tints.push(gemMat);
  let sprite = null; if (!Q.lite) { sprite = glowSprite(accent, 4.2, 0.85); sprite.position.y = 5.6; g.add(sprite); tints.push(sprite.material); }
  g.userData = { runes, beam, gem, sprite, tints }; return g;
}
export function tint(marker, hex) { marker.userData.tints.forEach((m) => m.color.set(hex)); }
export function animateMarker(marker, t, i = 0) {
  const u = marker.userData; u.gem.rotation.y = t * 1.6; u.gem.position.y = 5.6 + Math.sin(t * 2 + i) * 0.25; if (u.sprite) u.sprite.position.y = u.gem.position.y;
  u.runes.rotation.z = t * 0.3; u.runes.material.opacity = 0.7 + Math.sin(t * 2.4 + i) * 0.2;
}
