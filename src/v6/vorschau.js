// V6 · 3D-Vorschau der Figurwahl: dreht die gewählte Figur langsam im Leerlauf (Idle). Desktop: Quaternius-Figur (wie im Spiel),
// Leichtmodus: KayKit-Modell aus models/ (figuren.json liteModell). Eigener kleiner Renderer nur solange die Auswahl offen ist; danach freigegeben.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';
import { Figure } from '../js/chars.js';
import FIGUREN from './figuren.json' with { type: 'json' };

export function createVorschau(box, o = {}) {
  let canvas = null, renderer = null, raf = 0, last = 0, aktuell = null, figur = null, mixer = null, root = null, token = 0;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 20); cam.position.set(0, 1.15, 4.1); cam.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight('#fff6e8', '#4a4036', 1.6));
  const sonne = new THREE.DirectionalLight('#ffffff', 1.8); sonne.position.set(2, 4, 3); scene.add(sonne);
  const halter = new THREE.Group(); scene.add(halter);
  const loader = new GLTFLoader();
  const api = { get figur() { return aktuell; }, geladen: false, quelle: null };
  function start() {
    if (!renderer) {
      canvas = document.createElement('canvas'); canvas.className = 'sel-vorschau-cv'; box.appendChild(canvas);
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !o.lite });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, o.lite ? 1 : 1.5));
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(t) {
    raf = requestAnimationFrame(tick); const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const w = canvas.clientWidth || 200, h = canvas.clientHeight || 260;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    halter.rotation.y += dt * 0.7;
    if (figur) figur.update(dt, 0, false); if (mixer) mixer.update(dt);
    renderer.render(scene, cam);
  }
  function leeren() { halter.clear(); figur = null; mixer = null; root = null; api.geladen = false; }
  async function zeige(id) {
    start(); if (id === aktuell) return; aktuell = id; const my = ++token; leeren();
    try {
      if (o.lite) {
        const name = (FIGUREN.figuren[id] || {}).liteModell || 'rogue';
        const [g, a] = await Promise.all([loader.loadAsync(`models/${name}.glb`), loader.loadAsync('models/anims.glb')]);
        if (my !== token) return;
        root = SkeletonUtils.clone(g.scene); halter.add(root);
        const clip = a.animations.find((c) => c.name === 'Idle'); if (clip) { mixer = new THREE.AnimationMixer(root); mixer.clipAction(clip).play(); }
        api.quelle = 'KayKit · ' + name;
      } else {
        const f = new Figure(); await f.set({ figure: id, style: o.styleFor ? o.styleFor(id) : undefined, hood: true });
        if (my !== token) return;
        figur = f; halter.add(f.group); api.quelle = 'Quaternius';
      }
      api.geladen = true;
    } catch (e) { console.warn('Vorschau nicht geladen', e); }
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf); raf = 0; leeren(); aktuell = null;
    if (renderer) { renderer.dispose(); renderer.forceContextLoss(); renderer = null; } if (canvas) { canvas.remove(); canvas = null; }
  }
  api.zeige = zeige; api.stop = stop;
  return api;
}
