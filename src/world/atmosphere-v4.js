// V4 · Look: Licht, Nebel, Farbstimmung (Toolbot). Ausgangspunkt: v33/atmosphere.js (Ara), aber mit der Vorgabe NETTO 0:
//   keine zusätzlichen Draw-Calls und keine zusätzlichen Dreiecke. Darum gibt es hier absichtlich KEINE
//   Bergketten-Meshes, KEINE Partikel (Points), KEINE Post-Processing-Passes, KEINEN zweiten Himmel und KEINE neuen Schatten-Passes.
//   Alles läuft über: (1) das vorhandene Himmels-Mesh (nur anderer Shader: Verlauf, Sonne, Wolken, Bergsilhouetten im Shader),
//   (2) Licht- und Nebelparameter, (3) Tonemapping-Belichtung, (4) zwei CSS-Ebenen (Randabdunklung, Farbgrading) – ohne GL-Aufrufe.
// Himmel wird zusätzlich ganz zuletzt gezeichnet (renderOrder hoch): verdeckte Pixel werden vom Tiefentest verworfen → weniger Füllrate.
// Einbau: siehe HANDOVER-V4-LOOK.md. Aufruf: const look = applyLookV4(kit, { preset: 'antike' | 'nordisch', zeit: 'morgen'|'tag'|'abend' })
// Keine neuen Storage-Keys; die Tageszeit kommt aus dem Aufruf oder der URL (?tageszeit=morgen|tag|abend), wird nicht gespeichert.
import * as THREE from 'three';

// ---- Stimmungen: pro Welt und Tageszeit. Alle Werte reine Zahlen/Farben (kein Mehraufwand zur Laufzeit) ----
// hor = Horizont- UND Nebelfarbe (gleich, damit ferne Hänge nahtlos in den Himmel übergehen)
const T = (o) => o;
export const MOODS = {
  antike: {
    morgen: T({ top: '#3f6fae', mid: '#9dbbd6', hor: '#efd9c4', ridge: '#8a8f99', sun: [-0.62, 0.30, 0.48], sunColor: '#ffd6a6', sunI: 2.3,
      hemiSky: '#cfd9ea', hemiGround: '#5e5242', hemiI: 1.05, rim: '#a9bfe0', rimI: 0.28, exposure: 1.02, density: 0.0066, clouds: 0.35, cloudCol: '#fff0e2',
      grade: 'linear-gradient(180deg,rgba(80,110,170,.45) 0%,rgba(230,190,150,.12) 55%,rgba(60,40,30,.40) 100%)', gradeOp: 0.5, vig: 'rgba(30,18,10,.32)' }),
    tag: T({ top: '#2d74c0', mid: '#86b8e2', hor: '#e3e9e5', ridge: '#7f8f93', sun: [0.50, 0.52, 0.34], sunColor: '#fff0d4', sunI: 3.0,
      hemiSky: '#cfe2f6', hemiGround: '#7a6638', hemiI: 0.92, rim: '#b4cdee', rimI: 0.30, exposure: 1.02, density: 0.0042, clouds: 0.30, cloudCol: '#ffffff',
      grade: 'linear-gradient(180deg,rgba(60,120,200,.45) 0%,rgba(255,225,170,.14) 50%,rgba(150,100,30,.38) 100%)', gradeOp: 0.55, vig: 'rgba(40,30,10,.26)' }),
    abend: T({ top: '#34528f', mid: '#c98f86', hor: '#f4cfa0', ridge: '#6d6a7e', sun: [0.78, 0.20, 0.42], sunColor: '#ffae62', sunI: 2.4,
      hemiSky: '#c9b3c6', hemiGround: '#5a3f30', hemiI: 0.95, rim: '#8aa0d0', rimI: 0.32, exposure: 1.0, density: 0.0050, clouds: 0.42, cloudCol: '#ffd9b8',
      grade: 'linear-gradient(180deg,rgba(70,70,150,.45) 0%,rgba(255,170,110,.18) 55%,rgba(60,25,20,.45) 100%)', gradeOp: 0.55, vig: 'rgba(40,16,8,.36)' }),
  },
  nordisch: {
    morgen: T({ top: '#2a5688', mid: '#8fb0ca', hor: '#cbd8de', ridge: '#6f8494', sun: [0.62, 0.30, 0.28], sunColor: '#ffd9ac', sunI: 2.6,
      hemiSky: '#bcd0e4', hemiGround: '#3a4232', hemiI: 1.05, rim: '#9ab8dc', rimI: 0.30, exposure: 1.0, density: 0.0058, clouds: 0.5, cloudCol: '#f4f7fb',
      grade: 'linear-gradient(180deg,rgba(90,130,175,.50) 0%,rgba(120,150,180,.16) 45%,rgba(30,50,70,.42) 100%)', gradeOp: 0.5, vig: 'rgba(10,22,36,.38)' }),
    tag: T({ top: '#2a67ad', mid: '#86b0d6', hor: '#d3dfe5', ridge: '#718797', sun: [0.45, 0.55, 0.30], sunColor: '#fff0d6', sunI: 2.6,
      hemiSky: '#cfe0f0', hemiGround: '#40482f', hemiI: 1.1, rim: '#a8c4e6', rimI: 0.30, exposure: 1.02, density: 0.0044, clouds: 0.4, cloudCol: '#ffffff',
      grade: 'linear-gradient(180deg,rgba(80,125,185,.42) 0%,rgba(150,175,195,.12) 50%,rgba(30,50,60,.36) 100%)', gradeOp: 0.45, vig: 'rgba(10,22,30,.30)' }),
    abend: T({ top: '#2c4a86', mid: '#b88a98', hor: '#efc9a6', ridge: '#5f6580', sun: [0.74, 0.20, 0.40], sunColor: '#ffad66', sunI: 2.3,
      hemiSky: '#b8a8c4', hemiGround: '#3a3430', hemiI: 0.92, rim: '#7c94c8', rimI: 0.32, exposure: 1.0, density: 0.0054, clouds: 0.5, cloudCol: '#ffd6bc',
      grade: 'linear-gradient(180deg,rgba(60,70,150,.46) 0%,rgba(255,160,110,.16) 50%,rgba(40,25,40,.45) 100%)', gradeOp: 0.55, vig: 'rgba(24,12,24,.38)' }),
  },
};
export const DEFAULT_ZEIT = { antike: 'tag', nordisch: 'morgen' };
const ZEITEN = ['morgen', 'tag', 'abend'];

// ---- Himmel: Verlauf, Sonne mit Hof, Dunstband, Wolken (nur Voll), Bergsilhouetten in 3 Staffeln (nur Voll) – alles im Shader ----
const SKY_VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }';
const SKY_FS = (full) => `${full ? '#define FULL 1' : ''}
uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 ridge; uniform vec3 cloudCol; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 camPos; uniform float time; uniform float clouds;
varying vec3 vW;
#ifdef FULL
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*n2(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return v; }
float ridgeH(float a, float s, float amp, float base){ return base + amp*(0.5+0.30*sin(a*3.0+s)+0.18*sin(a*7.0+s*2.1)+0.10*sin(a*17.0+s*3.7)+0.05*sin(a*41.0+s)); }
#endif
void main(){
  vec3 d = normalize(vW - camPos); float y = d.y;
  float s = max(dot(d, sunDir), 0.0);
  vec3 c = mix(hor, mid, pow(clamp(y*2.4, 0.0, 1.0), 0.55));
  c = mix(c, top, pow(clamp(y*1.3 - 0.06, 0.0, 1.0), 0.9));
  c = mix(c, sunCol, pow(s, 3.0) * exp(-max(y,0.0)*5.0) * 0.28);          // warmer Schein zur Sonne am Horizont
  c += sunCol * (pow(s, 1400.0)*4.0 + pow(s, 48.0)*0.30 + pow(s, 6.0)*0.10);   // Scheibe, Hof, weiter Schein
#ifdef FULL
  if (clouds > 0.0 && y > 0.0) {
    vec2 uv = d.xz / (y + 0.14) * 1.3 + vec2(time*0.010, time*0.004);
    float n = fbm(uv*1.3); float cl = smoothstep(0.54 - clouds*0.2, 0.88, n) * smoothstep(0.0, 0.20, y);
    vec3 cc = cloudCol * (0.80 + 0.28*fbm(uv*3.0 + 4.0)); cc = mix(cc, cc*vec3(0.78,0.82,0.92), 0.5*(1.0 - s));
    cc += sunCol * pow(s, 10.0) * 0.5 * (1.0 - cl);
    c = mix(c, cc, cl * clouds * 1.2);
  }
  if (y < 0.2) {            // drei Bergstaffeln: je ferner, desto näher an der Horizontfarbe (Luftperspektive)
    float a = atan(d.z, d.x);
    float h3 = ridgeH(a, 5.1, 0.050, 0.004), h2 = ridgeH(a, 2.9, 0.070, 0.006), h1 = ridgeH(a, 1.3, 0.090, 0.008);
    c = mix(c, mix(ridge, hor, 0.80), smoothstep(h3 + 0.004, h3 - 0.003, y));
    c = mix(c, mix(ridge, hor, 0.62), smoothstep(h2 + 0.004, h2 - 0.003, y));
    c = mix(c, mix(ridge, hor, 0.42), smoothstep(h1 + 0.004, h1 - 0.003, y));
  }
#endif
  if (y < 0.0) c = hor;
  gl_FragColor = vec4(c, 1.0);
}`;

const MIX_KEYS = ['top', 'mid', 'hor', 'ridge', 'sunColor', 'hemiSky', 'hemiGround', 'rim', 'cloudCol'];
const NUM_KEYS = ['sunI', 'hemiI', 'rimI', 'exposure', 'density', 'clouds'];
let ACTIVE = null;

/**
 * @param {object} kit Spiel-Kit (createGameKit): scene, env, renderer, camera, perf, Q, onUpdate
 * @param {{preset?:'antike'|'nordisch', zeit?:'morgen'|'tag'|'abend'}} o
 */
export function applyLookV4(kit, o = {}) {
  if (ACTIVE) { try { ACTIVE.dispose(); } catch (_) { /* alt */ } }
  const world = MOODS[o.preset] ? o.preset : 'nordisch';
  const urlZeit = (() => { try { return new URLSearchParams(location.search).get('tageszeit'); } catch (_) { return null; } })();
  let zeit = ZEITEN.includes(o.zeit) ? o.zeit : ZEITEN.includes(urlZeit) ? urlZeit : DEFAULT_ZEIT[world];
  const { scene, env, renderer, camera, Q } = kit;
  const M = MOODS[world];
  // Zustandswerte (werden beim Zeitwechsel weich überblendet)
  const cur = {}; for (const k of MIX_KEYS) cur[k] = new THREE.Color(M[zeit][k]); for (const k of NUM_KEYS) cur[k] = M[zeit][k]; cur.sun = new THREE.Vector3(...M[zeit].sun).normalize();
  let from = null, to = null, k = 1, dur = 1;

  // ---- Himmel: vorhandenes Mesh behalten, nur Material tauschen (Voll- und Leicht-Variante teilen sich die Uniforms) ----
  const uni = { top: { value: cur.top }, mid: { value: cur.mid }, hor: { value: cur.hor }, ridge: { value: cur.ridge }, cloudCol: { value: cur.cloudCol },
    sunDir: { value: env.sunDir }, sunCol: { value: cur.sunColor }, camPos: { value: new THREE.Vector3() }, time: { value: 0 }, clouds: { value: cur.clouds } };
  const mkMat = (full) => new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS(full), uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false });
  const matFull = mkMat(true), matLite = mkMat(false);
  const oldMat = env.sky.material, oldOrder = env.sky.renderOrder;
  const useLite = (on) => { env.sky.material = on ? matLite : matFull; };
  useLite(!!Q.lite);
  env.sky.renderOrder = 10000; // zuletzt zeichnen: nur noch sichtbare Himmelspixel werden gefüllt (Tiefe = 1.0 am Fernplan, Tiefentest verwirft den Rest)
  // ---- Nebel: exponentiell statt linear (weiche Tiefenstaffelung, kein harter Rand); Farbe = Horizontfarbe ----
  const oldFog = scene.fog, oldBg = scene.background;
  const fog = new THREE.FogExp2(cur.hor.clone(), cur.density);
  scene.fog = fog; scene.background = cur.hor.clone();
  const fogMul = () => (Q.lite ? 1.25 : 1); // Leicht: etwas dichter, damit nahe Kulisse reicht
  // ---- Licht (nur vorhandene Lichter + ein schattenloses Gegenlicht nur Voll; keine neuen Schatten-Passes) ----
  const sun = env.sun, hemi = env.hemi; const old = { sunC: sun.color.clone(), sunI: sun.intensity, hemiC: hemi.color.clone(), hemiG: hemi.groundColor.clone(), hemiI: hemi.intensity, exp: renderer.toneMappingExposure, bias: sun.shadow.bias, nb: sun.shadow.normalBias, ms: sun.shadow.mapSize.clone() };
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  if (!Q.lite && sun.shadow.mapSize.x < 2048) { sun.shadow.mapSize.set(2048, 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } // gleiche Ausdehnung/Objekte → gleiche Draw-Calls, nur schärfer
  const rim = new THREE.DirectionalLight(cur.rim, cur.rimI); rim.castShadow = false; rim.visible = !Q.lite; scene.add(rim);
  function apply() {
    uni.clouds.value = Q.lite ? 0 : cur.clouds;
    env.sunDir.copy(cur.sun);
    sun.color.copy(cur.sunColor); sun.intensity = cur.sunI;
    hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiI;
    rim.color.copy(cur.rim); rim.intensity = cur.rimI; rim.position.set(-cur.sun.x, 0.35, -cur.sun.z).multiplyScalar(60);
    renderer.toneMappingExposure = cur.exposure;
    fog.color.copy(cur.hor); fog.density = cur.density * fogMul(); scene.background.copy(cur.hor);
    if (vig) vig.style.background = `radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,${M[zeit].vig} 100%)`;
    if (grade) { grade.style.background = M[zeit].grade; grade.style.opacity = String(M[zeit].gradeOp); }
  }
  // ---- CSS-Ebenen (keine GL-Last): Randabdunklung + weiches Farbgrading (Leicht: nur Randabdunklung) ----
  const host = document.getElementById('game');
  const mkLayer = (id, css) => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; host && host.parentNode ? host.parentNode.insertBefore(e, host.nextSibling) : document.body.appendChild(e); } e.style.cssText = css; return e; };
  const vig = mkLayer('v4look-vignette', 'position:fixed;inset:0;pointer-events:none;z-index:1');
  const grade = mkLayer('v4look-grade', `position:fixed;inset:0;pointer-events:none;z-index:1;mix-blend-mode:soft-light;display:${Q.lite ? 'none' : 'block'}`);
  apply();

  let dead = false;
  kit.perf.onLite((on) => { if (dead) return; useLite(on); rim.visible = !on; grade.style.display = on ? 'none' : 'block'; apply(); }, 'alle');
  let t = 0;
  kit.onUpdate((dt) => {
    if (dead) return; t += dt; uni.time.value = t;
    if (k < 1 && to) {
      k = Math.min(1, k + dt / dur); const e = k * k * (3 - 2 * k);
      for (const key of MIX_KEYS) cur[key].copy(from[key]).lerp(to[key], e);
      for (const key of NUM_KEYS) cur[key] = from[key] + (to[key] - from[key]) * e;
      cur.sun.copy(from.sun).lerp(to.sun, e).normalize(); apply();
    }
  }, 'alle'); // V5: Look gilt in der aktiven Welt (neuer Aufruf je Welt, alter ist dann dead)
  // camPos setzt env.update() jedes Bild auf env.sky.material.uniforms – beide Himmels-Materialien teilen sich diese Uniforms.

  const api = {
    get zeit() { return zeit; }, get world() { return world; }, zeiten: ZEITEN, moods: M, sky: env.sky, rim, fog, vignette: vig, grade,
    /** Tageszeit wechseln (Sekunden = weiche Überblendung; 0 = sofort). Wird nicht gespeichert. */
    setZeit(z, sec = 0) {
      if (!ZEITEN.includes(z)) return false; zeit = z;
      from = { sun: cur.sun.clone() }; to = { sun: new THREE.Vector3(...M[z].sun).normalize() };
      for (const key of MIX_KEYS) { from[key] = cur[key].clone(); to[key] = new THREE.Color(M[z][key]); }
      for (const key of NUM_KEYS) { from[key] = cur[key]; to[key] = M[z][key]; }
      dur = Math.max(0.001, sec); k = 0;
      if (sec <= 0) { for (const key of MIX_KEYS) cur[key].copy(to[key]); for (const key of NUM_KEYS) cur[key] = to[key]; cur.sun.copy(to.sun); k = 1; apply(); }
      kit.events && kit.events.emit && kit.events.emit('look:zeit', { zeit: z });
      return true;
    },
    dispose() {
      dead = true;
      scene.remove(rim); env.sky.material = oldMat; env.sky.renderOrder = oldOrder; matFull.dispose(); matLite.dispose();
      scene.fog = oldFog; scene.background = oldBg; sun.color.copy(old.sunC); sun.intensity = old.sunI; hemi.color.copy(old.hemiC); hemi.groundColor.copy(old.hemiG); hemi.intensity = old.hemiI;
      renderer.toneMappingExposure = old.exp; sun.shadow.bias = old.bias; sun.shadow.normalBias = old.nb; vig.remove(); grade.remove();
      if (ACTIVE === api) ACTIVE = null;
    },
  };
  ACTIVE = api;
  return api;
}
