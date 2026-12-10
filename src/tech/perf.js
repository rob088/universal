// Leistung: Renderer mit DPR-Grenze, Leichtmodus (?lite=1 / ?lite=0), Auto-Leicht bei langsamen Geräten, Zähler.
import * as THREE from 'three';

const params = new URLSearchParams(location.search);
export const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
// V4: Handy/Tablet (grober Zeiger) starten immer im Leichtmodus (?lite=0 erzwingt den vollen Modus)
const COARSE = matchMedia('(pointer: coarse)').matches;
const weak = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
  || (navigator.deviceMemory && navigator.deviceMemory <= 2)
  || (navigator.connection && navigator.connection.saveData);

export const Q = {
  lite: params.get('lite') === '1' || (params.get('lite') !== '0' && (!!weak || COARSE)),
  autoLite: params.get('lite') === null,   // nur umschalten, wenn nichts per URL erzwungen wurde
  dprCap: TOUCH ? 1.5 : 2,
  test: params.has('test'),
};

export function dprNow() { return Math.min(window.devicePixelRatio || 1, Q.lite ? 1 : Q.dprCap); }

/**
 * Erzeugt Renderer + Größenanpassung.
 * @param {HTMLCanvasElement} canvas
 * @param {{camera: THREE.PerspectiveCamera, onLite?: Function}} o
 */
export function createRenderer(canvas, o = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !Q.lite && !TOUCH, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = !Q.lite;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.info.autoReset = true;
  const liteListeners = [];
  if (o.onLite) liteListeners.push(o.onLite);

  function fit() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(dprNow());
    renderer.setSize(w, h, false);
    if (o.camera) { o.camera.aspect = w / h; o.camera.fov = w / h < 0.8 ? 68 : 58; o.camera.updateProjectionMatrix(); }
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 200));
  fit();

  // Auto-Leicht: echte Bildzeit zwischen Frame 30 und 90 messen (nach Shader-Aufbau). Über 40 ms im Schnitt -> Leichtmodus.
  let frames = 0, t0 = 0, fps = 0, fpsT = performance.now(), fpsN = 0;
  function setLite(on) {
    if (Q.lite === on) return;
    Q.lite = on;
    renderer.shadowMap.enabled = !on;
    fit();
    for (const f of liteListeners) f(on);
  }
  function tick() {
    frames++; fpsN++;
    const now = performance.now();
    if (now - fpsT >= 1000) { fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now; }
    if (Q.autoLite && !Q.lite && !document.hidden) {
      if (frames === 30) t0 = now;
      else if (frames === 90 && (now - t0) / 60 > 40) setLite(true);
    }
  }
  function stats() {
    const r = renderer.info.render;
    return { triangles: r.triangles, drawCalls: r.calls, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      dpr: renderer.getPixelRatio(), lite: Q.lite, fps, frames };
  }
  return { renderer, fit, tick, stats, setLite, onLite: (f) => liteListeners.push(f) };
}
