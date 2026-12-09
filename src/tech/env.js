// Himmel, Nebel, Licht. Sonne mit Schatten folgt dem Spieler (kleiner Schattenbereich = schnell).
import * as THREE from 'three';

const SKY_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`;
const SKY_FS = `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 camPos; varying vec3 vW;
void main(){ vec3 d = normalize(vW - camPos); float t = clamp(d.y*1.6, 0.0, 1.0); vec3 c = mix(hor, top, pow(t, 0.7));
 float s = max(dot(d, sunDir), 0.0); c += vec3(1.0,0.9,0.7) * (pow(s, 600.0)*1.4 + pow(s, 8.0)*0.18); gl_FragColor = vec4(c,1.0); }`;

export function createEnvironment(scene, o = {}) {
  const horizon = new THREE.Color(o.horizon ?? '#c9d6dc'), top = new THREE.Color(o.top ?? '#5f8fbf');
  const lite = !!o.lite;
  scene.background = horizon.clone();
  scene.fog = new THREE.Fog(horizon, lite ? 45 : 70, lite ? 190 : 290);
  const sunDir = new THREE.Vector3(0.45, 0.62, 0.35).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), new THREE.ShaderMaterial({
    vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: top }, hor: { value: horizon }, sunDir: { value: sunDir }, camPos: { value: new THREE.Vector3() } },
  }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const hemi = new THREE.HemisphereLight('#dbe8f5', '#4a4632', 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
  sun.castShadow = !lite;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  return {
    sky, sun, hemi, sunDir,
    update(focus, camera) {
      sky.position.copy(camera.position); sky.material.uniforms.camPos.value.copy(camera.position);
      sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 80);
    },
    setLite(on) { sun.castShadow = !on; scene.fog.near = on ? 45 : 70; scene.fog.far = on ? 190 : 290; },
  };
}
