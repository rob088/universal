// Austauschbarer Kartenlader (JSON, Format "universal-karte" v1, siehe logik.pruefeKarte und v12/karten/LIESMICH.md).
// Nur lokale Dateien (gleiche Herkunft). Echte Kartendaten erst, wenn die Lizenz mit Robin geklärt ist.
import * as THREE from './three.js';
import { pruefeKarte, kartenPfadErlaubt, LOD_ABSTAENDE } from './logik.js';
import { mat, kiste, zylinder, fenster, asphalt, schild, an } from './bausteine.js';

export async function ladeKarte(pfad) {
  if (!kartenPfadErlaubt(pfad)) throw new Error('Kartenpfad nicht erlaubt');
  const res = await fetch(pfad, { credentials: 'same-origin' });
  if (!res.ok) throw new Error('Karte nicht gefunden: ' + res.status);
  const r = pruefeKarte(await res.json());
  if (!r.ok) console.warn('Karte mit Fehlern geladen:', r.fehler);
  return r.karte;
}

const fensterTex = new Map();
function wandMat(farbe) {
  if (!fensterTex.has(farbe)) fensterTex.set(farbe, new THREE.MeshStandardMaterial({ map: fenster('#' + farbe.toString(16).padStart(6, '0'), [1, 1]), roughness: 0.85 }));
  return fensterTex.get(farbe);
}

function gebaeudeLOD(g, abst) {
  const lod = new THREE.LOD();
  // Stufe 0: Wände mit Fenstern + Dach
  const hoch = new THREE.Group();
  const m = wandMat(g.farbe || 0xe9d8b4).clone(); m.map = m.map.clone(); m.map.repeat.set(Math.max(1, Math.round(g.b / 3)), Math.max(1, Math.round(g.h / 3))); m.map.needsUpdate = true;
  const w = new THREE.Mesh(new THREE.BoxGeometry(g.b, g.h, g.t), m); w.position.y = g.h / 2; w.castShadow = true; w.receiveShadow = true; hoch.add(w);
  if (g.dach === 'spitz') { const d = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(g.b, g.t) / 2 * 1.02, Math.min(g.b, g.t) * 0.55, 4, 1), mat(0xa0452f)); d.rotation.y = Math.PI / 4; d.scale.set(g.b / Math.hypot(g.b, g.t) * 1.41, 1, g.t / Math.hypot(g.b, g.t) * 1.41); d.position.y = g.h + Math.min(g.b, g.t) * 0.275; d.castShadow = true; hoch.add(d); }
  else hoch.add(an(kiste(g.b + 0.2, 0.3, g.t + 0.2, 0x666666), 0, g.h + 0.15, 0));
  lod.addLevel(hoch, abst[0]);
  // Stufe 1: einfacher Quader mit Dachfarbe oben
  const mittel = new THREE.Mesh(new THREE.BoxGeometry(g.b, g.h, g.t), mat(g.farbe || 0xe9d8b4)); mittel.position.y = g.h / 2; lod.addLevel(mittel, abst[1]);
  // Stufe 2: sehr grob (niedriger Quader)
  const fern = new THREE.Mesh(new THREE.BoxGeometry(g.b, g.h, g.t, 1, 1, 1), new THREE.MeshLambertMaterial({ color: g.farbe || 0xe9d8b4 })); fern.position.y = g.h / 2; lod.addLevel(fern, abst[2]);
  lod.position.set(g.x, 0, g.z);
  return lod;
}

function wahrzeichen(w) {
  const g = new THREE.Group(); g.position.set(w.x, 0, w.z); g.rotation.y = w.drehung || 0;
  const stein = mat(0xb4553f, { roughness: 0.95 }), hell = mat(0xd8c0a0);
  if (w.typ === 'burg') {
    const h = w.hoehe || 14;
    g.add(an(kiste(48, 8, 30, mat(0x5f8a4a)), 0, 4, 0)); // Hügel
    g.add(an(kiste(30, h, 4, stein), 0, 8 + h / 2, -9), an(kiste(4, h, 18, stein), -13, 8 + h / 2, 0), an(kiste(4, h * 0.6, 18, stein), 13, 8 + h * 0.3, 0));
    for (const [x, z] of [[-14, -10], [14, -10], [-14, 9], [14, 9]]) { g.add(an(zylinder(2.6, 2.8, h + 6, stein, 16), x, 8 + (h + 6) / 2, z)); g.add(an(new THREE.Mesh(new THREE.ConeGeometry(3.2, 5, 16), mat(0x4a5a6a)), x, 8 + h + 8.5, z)); }
    g.add(an(kiste(10, h + 4, 8, stein), 2, 8 + (h + 4) / 2, -2));
    for (let i = 0; i < 6; i++) g.add(an(kiste(1.4, 2.2, 0.3, mat(0x22252c)), -10 + i * 4, 8 + h * 0.6, -6.9));
  } else if (w.typ === 'bruecke') {
    const L = w.laenge || 40;
    g.add(an(kiste(7.6, 0.5, L, hell), 0, -0.24, 0));
    for (const s of [-1, 1]) { g.add(an(kiste(0.5, 1.1, L, stein), s * 3.7, 0.55, 0)); for (let i = 0; i <= 8; i++) g.add(an(kiste(0.8, 1.5, 0.8, stein), s * 3.7, 0.75, -L / 2 + i * (L / 8))); }
    for (let i = 0; i < 5; i++) { const z = -L / 2 + (i + 0.5) * (L / 5); g.add(an(kiste(8.4, 3, 2, stein), 0, -1.6, z)); }
  } else if (w.typ === 'kirche') {
    g.add(an(kiste(10, 9, 22, stein), 0, 4.5, 0));
    const d = new THREE.Mesh(new THREE.ConeGeometry(8, 6, 4), mat(0x4a5a6a)); d.rotation.y = Math.PI / 4; d.scale.set(0.9, 1, 1.9); d.position.y = 12; g.add(d);
    g.add(an(kiste(5, 22, 5, stein), 0, 11, -12), an(new THREE.Mesh(new THREE.ConeGeometry(3.6, 10, 8), mat(0x3f6a5a)), 0, 27, -12));
  } else if (w.typ === 'turm') {
    for (const s of [-1, 1]) { g.add(an(zylinder(1.8, 2, 12, hell, 12), s * 4.6, 6, 0)); g.add(an(new THREE.Mesh(new THREE.ConeGeometry(2.4, 4, 12), mat(0x3a3a44)), s * 4.6, 14, 0)); }
    g.add(an(kiste(7.4, 3, 3, hell), 0, 8.5, 0));
  } else if (w.typ === 'platz') {
    g.add(an(kiste(24, 0.06, 20, mat(0xbcb2a0)), 0, 0.03, 0));
    g.add(an(zylinder(1.6, 1.8, 0.8, hell, 20), 0, 0.4, 0), an(zylinder(0.3, 0.3, 2.4, hell, 10), 0, 1.6, 0));
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const s = schild(w.name || w.typ, { groesse: 2.2 }); s.position.y = w.typ === 'burg' ? 40 : w.typ === 'kirche' ? 36 : 12; g.add(s);
  return g;
}

export function baueKarte(karte, qualitaet = 'hoch') {
  const grp = new THREE.Group(); const abst = LOD_ABSTAENDE[qualitaet] || LOD_ABSTAENDE.hoch;
  const [B, T] = karte.groesse;
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(B + 200, T + 200), mat(0x7a9a5a)); boden.rotation.x = -Math.PI / 2; boden.position.y = -0.05; boden.receiveShadow = true; grp.add(boden);
  const pflaster = new THREE.Mesh(new THREE.PlaneGeometry(B, T), mat(0xc9bfae)); pflaster.rotation.x = -Math.PI / 2; pflaster.position.y = -0.03; pflaster.receiveShadow = true; grp.add(pflaster);
  // Wasser liegt knapp über dem Boden, Straßen (auch über Brücken) knapp über dem Wasser
  for (const g of karte.gruen) { const m = new THREE.Mesh(new THREE.PlaneGeometry(g.b, g.t), mat(0x5f9a4a)); m.rotation.x = -Math.PI / 2; m.position.set(g.x, -0.01, g.z); m.receiveShadow = true; grp.add(m); }
  const wasserMat = new THREE.MeshStandardMaterial({ color: 0x3a78b0, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.92 });
  const wasser = karte.wasser.map((w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w.b, w.t, 20, 4), wasserMat); m.rotation.x = -Math.PI / 2; m.position.set(w.x, 0.004, w.z); grp.add(m); return m; });
  const strMat = new THREE.MeshStandardMaterial({ map: asphalt([1, 1]), roughness: 0.9 });
  for (const s of karte.strassen) {
    const dx = s.bis[0] - s.von[0], dz = s.bis[1] - s.von[1], L = Math.hypot(dx, dz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.breite, L), strMat); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(dx, dz) + Math.PI;
    m.position.set((s.von[0] + s.bis[0]) / 2, 0.01, (s.von[1] + s.bis[1]) / 2); m.receiveShadow = true; grp.add(m);
    if (s.breite >= 8) { const n = Math.floor(L / 6); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 2.4), mat(0xf4f4f4)); l.rotation.x = -Math.PI / 2; l.rotation.z = m.rotation.z; l.position.set(s.von[0] + dx * t, 0.02, s.von[1] + dz * t); grp.add(l); } }
  }
  const hindernisse = [];
  for (const g of karte.gebaeude) { grp.add(gebaeudeLOD(g, abst)); hindernisse.push({ x: g.x, z: g.z, b: g.b, t: g.t }); }
  for (const w of karte.wahrzeichen) { grp.add(wahrzeichen(w)); if (w.typ === 'burg') hindernisse.push({ x: w.x, z: w.z, b: 48, t: 30 }); if (w.typ === 'kirche') hindernisse.push({ x: w.x, z: w.z - 3, b: 10, t: 28 }); }
  const aufStrasse = (x, z) => karte.strassen.some((s) => {
    const dx = s.bis[0] - s.von[0], dz = s.bis[1] - s.von[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - s.von[0]) * dx + (z - s.von[1]) * dz) / L2));
    return Math.hypot(x - (s.von[0] + dx * t), z - (s.von[1] + dz * t)) <= s.breite / 2 + 0.5;
  });
  const imWasser = (x, z) => karte.wasser.some((w) => Math.abs(x - w.x) < w.b / 2 && Math.abs(z - w.z) < w.t / 2);
  const befahrbar = (x, z) => Math.abs(x) < B / 2 && Math.abs(z) < T / 2 && (!imWasser(x, z) || aufStrasse(x, z));
  return { grp, hindernisse, befahrbar, wasser, aufStrasse };
}
