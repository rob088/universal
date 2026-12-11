// Universal V12 · Platzhalter-Spielfigur (im Code gezeichnet) + Haken für die echten 3D-Figuren.
// Die richtigen Figuren (UniCharakter3D) liefert Ara separat und hängt sie so ein:
//   window.UniV12.setCharacterBuilder(({ THREE, outfit, edition }) => object3D)
// Das Objekt steht mit den Füßen auf y = 0 und schaut in +z. Optional: object3D.userData.animiere(zustand, zeit)
// mit zustand = 'stehen' | 'gehen' | 'rennen' | 'springen' | 'sitzen' | 'fahren'.
import * as THREE from './three.js';
import { mat, kiste, kugel, zylinder } from './bausteine.js';

const HAUT = 0xe0b48f, HAAR = 0x4a3020;
let fremderBauer = null;
const huellen = new Set();

export function setzeBauer(fn) {
  fremderBauer = typeof fn === 'function' ? fn : null;
  for (const h of huellen) h.userData.neuBauen();
  return !!fremderBauer;
}
export const hatFremdenBauer = () => !!fremderBauer;

function platzhalter(outfit) {
  const g = new THREE.Group(); g.name = 'platzhalter-figur';
  const oben = mat(outfit.farbeOben), unten = mat(outfit.farbeUnten), schuh = mat(outfit.farbeSchuhe), haut = mat(HAUT);
  // Beine (Pivot an der Hüfte)
  const beine = [];
  for (const s of [-1, 1]) {
    const bein = new THREE.Group(); bein.position.set(s * 0.13, 0.9, 0);
    const kurz = outfit.hose === 'shorts' || outfit.hose === 'rock';
    const ob = kiste(0.2, kurz ? 0.35 : 0.8, 0.22, outfit.hose === 'rock' ? haut : unten); ob.position.y = kurz ? -0.18 : -0.4; bein.add(ob);
    if (kurz) { const ub = kiste(0.16, 0.45, 0.18, haut); ub.position.y = -0.58; bein.add(ub); }
    const sh = kiste(0.22, outfit.schuhe === 'stiefel' ? 0.28 : 0.12, 0.34, outfit.schuhe === 'sandale' ? mat(0x8a5a33) : schuh);
    sh.position.set(0, outfit.schuhe === 'stiefel' ? -0.76 : -0.84, 0.05); bein.add(sh);
    g.add(bein); beine.push(bein);
  }
  if (outfit.hose === 'rock') { const r = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.5, 16, 1, true), new THREE.MeshStandardMaterial({ color: outfit.farbeUnten, side: THREE.DoubleSide, roughness: 0.8 })); r.position.y = 0.72; g.add(r); }
  // Rumpf
  const rumpf = kiste(0.52, 0.65, 0.3, outfit.hose === 'anzug' ? unten : oben); rumpf.position.y = 1.22; g.add(rumpf);
  if (outfit.oberteil === 'jacke') { const kragen = kiste(0.56, 0.12, 0.34, mat(0xd9473b)); kragen.position.y = 1.5; g.add(kragen); const zip = kiste(0.03, 0.6, 0.02, mat(0xcccccc)); zip.position.set(0, 1.22, 0.16); g.add(zip); }
  if (outfit.oberteil === 'pulli') { const kap = kugel(0.2, oben, 12); kap.scale.set(1.2, 0.7, 0.8); kap.position.set(0, 1.5, -0.16); g.add(kap); }
  if (outfit.oberteil === 'hemd') { for (let i = 0; i < 4; i++) { const k = kugel(0.025, mat(0xffffff), 6); k.position.set(0, 1.42 - i * 0.13, 0.16); g.add(k); } }
  // Arme (Pivot an der Schulter)
  const arme = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.34, 1.5, 0);
    const kurzarm = outfit.oberteil === 'shirt';
    const oa = kiste(0.15, kurzarm ? 0.25 : 0.6, 0.16, outfit.hose === 'anzug' ? unten : oben); oa.position.y = kurzarm ? -0.12 : -0.3; arm.add(oa);
    if (kurzarm) { const ua = kiste(0.13, 0.4, 0.14, haut); ua.position.y = -0.45; arm.add(ua); }
    const hand = kugel(0.08, haut, 8); hand.position.y = -0.68; arm.add(hand);
    g.add(arm); arme.push(arm);
  }
  // Kopf
  const hals = zylinder(0.07, 0.07, 0.1, haut, 8); hals.position.y = 1.58; g.add(hals);
  const kopf = kugel(0.22, haut, 18); kopf.position.y = 1.82; g.add(kopf);
  for (const s of [-1, 1]) { const a = kugel(0.03, mat(0x1b1b22), 6); a.position.set(s * 0.08, 1.85, 0.2); g.add(a); }
  const haar = kugel(0.23, mat(HAAR), 16); haar.scale.set(1, 0.6, 1); haar.position.set(0, 1.94, -0.02); g.add(haar);
  const kopfMat = mat(outfit.farbeKopf);
  if (outfit.kopf === 'kappe') { const k = zylinder(0.24, 0.24, 0.1, kopfMat, 18); k.position.y = 2.0; g.add(k); const s = kiste(0.3, 0.03, 0.2, kopfMat); s.position.set(0, 1.96, 0.25); g.add(s); }
  if (outfit.kopf === 'muetze') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.4, 16), kopfMat); m.position.y = 2.15; g.add(m); const b = kugel(0.06, mat(0xffffff), 8); b.position.y = 2.36; g.add(b); }
  if (outfit.kopf === 'helm') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshStandardMaterial({ color: 0xaee4ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 })); h.position.y = 1.85; g.add(h); const r = zylinder(0.3, 0.3, 0.08, kopfMat, 18); r.position.y = 1.55; g.add(r); }
  g.userData.animiere = (zustand, t) => {
    const amp = zustand === 'rennen' ? 0.9 : zustand === 'gehen' ? 0.5 : 0, f = zustand === 'rennen' ? 11 : 7;
    const w = Math.sin(t * f) * amp;
    beine[0].rotation.x = w; beine[1].rotation.x = -w; arme[0].rotation.x = -w * 0.8; arme[1].rotation.x = w * 0.8;
    if (zustand === 'springen') { beine[0].rotation.x = -0.5; beine[1].rotation.x = 0.3; arme[0].rotation.x = arme[1].rotation.x = -2.6; }
    if (zustand === 'sitzen' || zustand === 'fahren') { beine[0].rotation.x = beine[1].rotation.x = -1.5; arme[0].rotation.x = arme[1].rotation.x = -0.6; }
  };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Eine Hülle pro Szene; der Inhalt wird bei Outfit- oder Bauer-Wechsel ersetzt.
export function erstelleFigur(ctx) {
  const huelle = new THREE.Group(); huelle.name = 'spieler';
  let innen = null;
  huelle.userData.neuBauen = () => {
    if (innen) huelle.remove(innen);
    innen = null;
    if (fremderBauer) {
      try { innen = fremderBauer({ THREE, outfit: { ...ctx.stand.outfit }, edition: ctx.ed.id }); } catch (e) { console.warn('Figuren-Bauer fehlgeschlagen, nutze Platzhalter', e); innen = null; }
      if (!(innen && innen.isObject3D)) innen = null;
    }
    if (!innen) innen = platzhalter(ctx.stand.outfit);
    huelle.add(innen);
  };
  huelle.userData.animiere = (z, t) => { const f = innen && innen.userData && innen.userData.animiere; if (typeof f === 'function') { try { f(z, t); } catch { /* fremde Animation */ } } };
  huelle.userData.entsorgen = () => huellen.delete(huelle);
  huelle.userData.neuBauen(); huellen.add(huelle);
  return huelle;
}
export function alleNeuBauen() { for (const h of huellen) h.userData.neuBauen(); }
