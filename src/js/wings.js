// Gefiederte Flügel mit eigenem Rig (Schulter → Ellbogen → Handgelenk je Seite), Federn als Alpha-Flächen
// mit im Code gemalter Federtextur. Zusammengelegt in Ruhe, ausgebreitet beim Springen und Zaubern, Flügelschlag in der Luft.
import * as THREE from 'three';

let featherTex = null;
function makeFeatherTexture() {
  if (featherTex) return featherTex;
  const W = 64, H = 256; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  // Fahne: zwei Hälften mit feinen Ästen, oben spitz, unten am Kiel schmal
  for (let y = 6; y < H - 10; y++) {
    const t = y / H; const half = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) * (1 - Math.pow(Math.max(0, t - 0.75) / 0.25, 2) * 0.6) * (W * 0.46);
    const shade = 236 - t * 40; const tip = 1 - t;
    for (let s = -1; s <= 1; s += 2) {
      g.strokeStyle = `rgba(${shade},${shade - 6},${shade - 18},${0.9 - Math.random() * 0.25})`; g.lineWidth = 1;
      g.beginPath(); g.moveTo(W / 2, y); g.lineTo(W / 2 + s * half, y - 6 * tip - 2); g.stroke();
    }
  }
  g.strokeStyle = 'rgba(200,185,150,1)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, 2); g.lineTo(W / 2, H); g.stroke();
  featherTex = new THREE.CanvasTexture(c); featherTex.colorSpace = THREE.SRGBColorSpace; featherTex.anisotropy = 4;
  return featherTex;
}

export function buildWings({ lite = false } = {}) {
  const tex = makeFeatherTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, color: '#fffaf0', emissive: '#3a2f1a', emissiveIntensity: 0.15 });
  const matD = mat.clone(); matD.color.set('#efe6d6');
  const feather = (len, wid, m) => { const geo = new THREE.PlaneGeometry(wid, len); geo.translate(0, -len / 2, 0); const f = new THREE.Mesh(geo, m); f.castShadow = !lite; return f; };
  const root = new THREE.Group(); root.name = 'wings'; const sides = [];
  const nP = lite ? 6 : 10, nS = lite ? 6 : 11, nC = lite ? 5 : 9;
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(s * 0.09, 0, 0); root.add(shoulder);
    const elbow = new THREE.Group(); elbow.position.set(s * 0.34, 0, 0); shoulder.add(elbow);
    const wrist = new THREE.Group(); wrist.position.set(s * 0.36, 0, 0); elbow.add(wrist);
    const bones = [shoulder, elbow, wrist]; const feathers = [];
    // Knochen-Hülle (Flügelbug)
    const bm = new THREE.MeshStandardMaterial({ color: '#f7f0e2', roughness: 0.85 });
    [[shoulder, 0.34], [elbow, 0.36], [wrist, 0.2]].forEach(([b, l]) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, l, 3, 8).rotateZ(Math.PI / 2).translate(s * l / 2, 0, 0), bm); c.castShadow = !lite; b.add(c); });
    // Handschwingen am Handgelenk
    for (let i = 0; i < nP; i++) { const k = i / (nP - 1); const f = feather(0.95 - k * 0.3, 0.16, i % 2 ? mat : matD); f.position.set(s * (0.2 - k * 0.04), 0, -0.004 * i); f.userData.base = s * (0.25 + k * 0.65); f.userData.spread = s * 0.9; wrist.add(f); f.userData.chain = [shoulder, elbow, wrist]; f.userData.k = k; feathers.push(f); }
    // Armschwingen am Unterarm
    for (let i = 0; i < nS; i++) { const k = i / (nS - 1); const f = feather(0.8 - k * 0.12, 0.16, i % 2 ? matD : mat); f.position.set(s * (0.36 - k * 0.36), 0, 0.003 * i); f.userData.base = s * (0.02 - k * 0.08); f.userData.spread = s * 0.12; elbow.add(f); f.userData.chain = [shoulder, elbow]; f.userData.k = k; feathers.push(f); }
    // Deckfedern (kürzer, oben) an Oberarm und Unterarm
    for (let i = 0; i < nC; i++) { const k = i / (nC - 1); const b = k < 0.5 ? shoulder : elbow; const x = k < 0.5 ? 0.34 * (1 - k * 2) : 0.36 * (1 - (k - 0.5) * 2); const f = feather(0.36 - k * 0.06, 0.12, mat); f.position.set(s * x, 0.02, 0.012); f.userData.base = s * -0.05; f.userData.spread = 0; b.add(f); f.userData.chain = k < 0.5 ? [shoulder] : [shoulder, elbow]; f.userData.k = k; feathers.push(f); }
    sides.push({ s, bones, feathers });
  }
  root.userData = { sides, open: 0.1, flap: 0 };
  setWingPose(root, 0.1, 0);
  return root;
}

const L = (a, b, k) => a + (b - a) * k;
// open: 0 = angelegt, 1 = ausgebreitet; flap: -1..1 Schlagphase
export function setWingPose(w, open, flap) {
  for (const { s, bones: [sh, el, wr], feathers } of w.userData.sides) {
    sh.rotation.set(0, s * L(-0.45, -0.12, open) + s * flap * 0.2, s * L(1.15, 0.32, open) + s * flap * 0.6);
    el.rotation.set(0, 0, s * L(-2.55, -0.12, open) - s * flap * 0.25);
    wr.rotation.set(0, 0, s * L(-0.35, -0.05, open) + s * flap * 0.2);
    for (const f of feathers) {
      let acc = 0; for (const b of f.userData.chain) acc += b.rotation.z;
      const folded = -acc + s * (0.05 + f.userData.k * 0.12); // angelegt: Federn hängen nach unten, leicht gefächert
      f.rotation.z = L(folded, f.userData.base, open);
    }
  }
}
export function animateWings(w, t, dt, { air = false, speed = 0, cast = false } = {}) {
  const d = w.userData; const want = cast ? 1 : air ? 0.95 : speed > 4 ? 0.3 : 0.1;
  d.open += (want - d.open) * Math.min(1, dt * 4);
  const flap = air ? Math.sin(t * 9) : cast ? Math.sin(t * 5) * 0.5 : Math.sin(t * 1.9) * 0.06;
  d.flap += (flap - d.flap) * Math.min(1, dt * 12);
  setWingPose(w, d.open, d.flap);
}
