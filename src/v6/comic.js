// V6 · Comic-Look: Toon-/Cel-Shading und dunkle Konturen. Keine neuen Assets, keine Nachbearbeitungskette.
//  1) Cel-Shading: das Sonnenlicht (Richtungslicht) wird in drei Helligkeitsstufen gerechnet. Umgesetzt als kleine Änderung am
//     gemeinsamen Licht-Baustein von three.js (ShaderChunk), bevor der erste Shader gebaut wird. Gilt für alle beleuchteten
//     Standard-Materialien (Standard, Phong, Lambert), ohne Materialien zu tauschen: 0 zusätzliche Draw-Calls, 0 Dreiecke.
//  2) Konturen: invertierte Hülle (Rückseiten, entlang der Normalen aufgebläht) nur für animierte Figuren (SkinnedMesh),
//     teilt Geometrie und Skelett der Figur. Nur Desktop (Lite: keine Konturen, Budget wie V5): Spielfigur (Körper, Arme, Haare;
//     ohne Augen/Brauen und ohne sehr dichte Ausrüstungsnetze), Begleiter (Pferd, Adler) und die höchstens 6 nächsten Figuren im Umkreis.
//     Wildtiere bekommen keine Kontur.
// Abschalten zum Vergleich: ?comic=0 (beides) oder ?kontur=0 (nur Konturen).
import * as THREE from 'three';

const params = new URLSearchParams(location.search);
export const COMIC = params.get('comic') !== '0';
const KONTUR = COMIC && params.get('kontur') !== '0';

// Stufen (Anteil des Sonnenlichts): hell, mittel, Schatten. Kanten weich über eine schmale Rampe, damit nichts flimmert.
const TOON_GLSL = `
vec3 uToonLicht( vec3 c, vec3 c0, float nl ) {
  float n = clamp( nl, 0.0, 1.0 );
  float s = length( c ) / max( length( c0 ), 1e-4 );
  float k = n * s;
  float b = mix( 0.2, 0.6, smoothstep( 0.10, 0.16, k ) );
  b = mix( b, 1.0, smoothstep( 0.46, 0.54, k ) );
  return c0 * ( b / max( n, 0.06 ) );
}
`;
let patched = false;
/** Cel-Shading einschalten (einmalig, vor dem ersten Rendern). Liefert true, wenn der Licht-Baustein angepasst wurde. */
export function applyCelShading() {
  if (!COMIC || patched) return patched;
  const SC = THREE.ShaderChunk;
  const lb = SC.lights_fragment_begin;
  const i = lb.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
  const call = 'RE_Direct( directLight, geometryPosition';
  const j = i < 0 ? -1 : lb.indexOf(call, i);
  if (j < 0) { console.warn('Comic-Look: Licht-Baustein nicht gefunden, Cel-Shading aus'); return false; }
  SC.lights_fragment_begin = lb.slice(0, j) + 'directLight.color = uToonLicht( directLight.color, directionalLight.color, dot( geometryNormal, directLight.direction ) );\n\t\t' + lb.slice(j);
  SC.lights_pars_begin = SC.lights_pars_begin + TOON_GLSL;
  patched = true;
  return true;
}

const KONTUR_FARBE = new THREE.Color('#17120e');
function konturMaterial(dicke) {
  const m = new THREE.MeshBasicMaterial({ color: KONTUR_FARBE, side: THREE.BackSide, fog: true });
  m.userData.dicke = { value: dicke };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uKontur = m.userData.dicke;
    sh.vertexShader = 'uniform float uKontur;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3( position ) + normalize( normal ) * uKontur;');
  };
  m.customProgramCacheKey = () => 'v6-kontur';
  return m;
}

/**
 * Konturen an animierten Figuren pflegen (alle 0,5 s): neue SkinnedMesh bekommen eine Hülle, Sichtbarkeit nach Abstand.
 * @param {object} kit  Spiel-Kit (scene, camera, player, Q, onUpdate)
 */
export function createKonturen(kit, o = {}) {
  const api = { aktiv: KONTUR, anzahl: 0, sichtbar: 0 };
  if (!KONTUR || kit.Q.lite) return api;
  const RADIUS = o.radius || 30, MAX = o.max || 6; const liste = []; let t = 0; // Desktop: höchstens 6 nächste Figuren (Budget)
  const wp = new THREE.Vector3();
  const sichtbar = (m) => { for (let p = m; p; p = p.parent) { if (!p.visible) return false; if (p === kit.scene) return true; } return false; };
  const gehoertSpieler = (m) => { for (let p = m; p; p = p.parent) if (p === kit.player) return true; return false; };
  function huelle(m) {
    m.userData.v6kontur = true;
    if (!m.geometry || !m.geometry.attributes.normal || !m.skeleton) return;
    const spieler = gehoertSpieler(m), dreiecke = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    if (/eye|brow/i.test(m.name) || dreiecke > 8000) return; // kleine Gesichtsteile und dichte Ausrüstung: keine Hülle (Budget)
    if (!spieler && !/^figur-|pferd|adler/i.test(m.name)) return; // nur Figuren und Begleiter, keine Wildtiere
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const r = (m.geometry.boundingSphere && m.geometry.boundingSphere.radius) || 1;
    const k = new THREE.SkinnedMesh(m.geometry, konturMaterial(Math.min(0.05, Math.max(0.004, r * 0.014))));
    k.name = 'v6-kontur'; k.userData.v6kontur = true; k.castShadow = false; k.receiveShadow = false; k.frustumCulled = m.frustumCulled;
    k.raycast = () => {}; k.renderOrder = m.renderOrder;
    m.add(k); k.bind(m.skeleton, m.bindMatrix);
    liste.push({ m, k, spieler });
  }
  function pflegen() {
    kit.scene.traverse((x) => { if (x.isSkinnedMesh && !x.userData.v6kontur && x.visible !== undefined) huelle(x); });
    const cam = kit.camera.position; let n = 0; const nah = [];
    for (let i = liste.length - 1; i >= 0; i--) {
      const e = liste[i];
      if (!e.m.parent) { liste.splice(i, 1); e.k.material.dispose(); continue; } // Figur entfernt
      e.spieler = e.spieler || gehoertSpieler(e.m);
      e.k.visible = false;
      if (e.spieler) { e.k.visible = true; if (e.m.visible) n++; continue; }
      if (!sichtbar(e.m)) continue;
      e.m.getWorldPosition(wp); const d = wp.distanceTo(cam); if (d < RADIUS) nah.push([d, e]);
    }
    nah.sort((a, b) => a[0] - b[0]);
    // V6: im Angriff (kit.v6kampf) nur die Kontur der Spielfigur (billiger)
    if (!kit.v6kampf) for (const [, e] of nah.slice(0, MAX)) { e.k.visible = true; n++; }
    api.anzahl = liste.length; api.sichtbar = n;
  }
  kit.onUpdate((dt) => { t -= dt; if (t <= 0) { t = 0.5; pflegen(); } }, 'alle');
  api.pflegen = pflegen;
  return api;
}
