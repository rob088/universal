// Eigenes Haus: offener Wohnraum mit Möbeln (im Code gezeichnet). Lampe schalten, Möbel drehen (R), hinsetzen, Tür zur Garderobe.
import { mat, kiste, zylinder, kugel, dielen, fliesen, schild, an } from '../bausteine.js';
import { gehen, folgeKamera, naechsteAktion } from '../steuerung.js';

export function erstelle(ctx) {
  const { THREE, stand, hud, eingabe, kamera } = ctx;
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0x9cc8e8);
  szene.add(new THREE.HemisphereLight(0xffffff, 0x8a7060, 1.1));
  const sonne = new THREE.DirectionalLight(0xfff0dd, 1.6); sonne.position.set(-8, 14, 10); sonne.castShadow = true; sonne.shadow.mapSize.set(1024, 1024);
  Object.assign(sonne.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); szene.add(sonne);
  const B = 20, T = 14, H = 3.2;
  // Außen: Rasen
  const rasen = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0x6aa354)); rasen.rotation.x = -Math.PI / 2; rasen.position.y = -0.02; rasen.receiveShadow = true; szene.add(rasen);
  // Boden: Holz, Küche gefliest
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(B, T), new THREE.MeshStandardMaterial({ map: dielen([4, 3]), roughness: 0.7 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; szene.add(boden);
  const kueBoden = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshStandardMaterial({ map: fliesen([4, 3]) })); kueBoden.rotation.x = -Math.PI / 2; kueBoden.position.set(-7, 0.005, -4.5); kueBoden.receiveShadow = true; szene.add(kueBoden);
  // Wände (vorne offen = Puppenhaus-Ansicht), Fenster
  const wand = mat(0xf2ebe0);
  const waende = [];
  const w = (x, z, b, t, h = H) => { const m = kiste(b, h, t, wand); m.position.set(x, h / 2, z); szene.add(m); waende.push({ x, z, b, t }); return m; };
  w(0, -T / 2, B, 0.25); w(-B / 2, 0, 0.25, T); w(B / 2, -3.5, 0.25, 7); w(B / 2, 5, 0.25, 4);
  w(3, T / 2, B - 6, 0.25, 0.9); // niedrige Vorderwand
  w(2, -2.5, 0.2, 5); // Zwischenwand Schlafbereich
  for (const x of [-4, 4]) { const f = kiste(2.4, 1.4, 0.05, mat(0xaee4ff, { emissive: 0x335577, emissiveIntensity: 0.4, roughness: 0.1 })); f.position.set(x, 1.8, -T / 2 + 0.14); szene.add(f); }
  // Tür zur Garderobe (rechts) und Ausgang (vorne links)
  const tuer = kiste(0.12, 2.3, 1.4, mat(0x8a5a33)); tuer.position.set(B / 2 - 0.1, 1.15, 2.2); szene.add(tuer);
  const tSchild = schild('Garderobe'); tSchild.position.set(B / 2 - 0.4, 2.9, 2.2); szene.add(tSchild);
  const aSchild = schild('Raumhafen'); aSchild.position.set(-7.5, 1.6, T / 2 + 0.6); szene.add(aSchild);
  const fussmatte = kiste(2, 0.03, 1.2, mat(0x8a3a2a)); fussmatte.position.set(-7.5, 0.015, T / 2 - 0.4); szene.add(fussmatte);

  // ---------- Möbel ----------
  const moebel = [];
  const neu = (id, name, x, z, bauen, kb, kt) => { const g = new THREE.Group(); bauen(g); g.position.set(x, 0, z); g.rotation.y = ((stand.moebelDreh[id] || 0) * Math.PI) / 2; szene.add(g); const m = { id, name, g, x, z, kb, kt }; moebel.push(m); return m; };
  const sofa = neu('sofa', 'Sofa', 3, 3.6, (g) => {
    const s = mat(0x3a7bd5); g.add(an(kiste(3.4, 0.45, 1.1, s), 0, 0.35, 0), an(kiste(3.4, 0.8, 0.25, s), 0, 0.8, -0.45), an(kiste(0.25, 0.65, 1.1, s), -1.7, 0.55, 0), an(kiste(0.25, 0.65, 1.1, s), 1.7, 0.55, 0));
    for (const x of [-0.8, 0.8]) g.add(an(kiste(1.5, 0.15, 0.9, mat(0x5a95e5)), x, 0.65, 0.05));
  }, 3.6, 1.3);
  sofa.g.rotation.y += Math.PI;
  neu('teppich', 'Teppich', 3, 1.4, (g) => { g.add(an(kiste(4.2, 0.02, 2.8, mat(0xc4a882)), 0, 0.01, 0)); g.add(an(kiste(3.8, 0.025, 2.4, mat(0xd9473b)), 0, 0.012, 0)); }, 0, 0);
  neu('couchtisch', 'Couchtisch', 3, 1.6, (g) => { g.add(an(kiste(1.6, 0.08, 0.9, mat(0x6b4426)), 0, 0.45, 0)); for (const [x, z] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) g.add(an(kiste(0.07, 0.42, 0.07, mat(0x4a2f1a)), x, 0.21, z)); g.add(an(zylinder(0.12, 0.1, 0.2, mat(0xffffff), 12), 0.3, 0.6, 0)); }, 1.6, 0.9);
  neu('fernseher', 'Fernseher', 3, -1.2, (g) => { g.add(an(kiste(2.6, 0.5, 0.5, mat(0x2b2f3a)), 0, 0.25, 0)); g.add(an(kiste(1.9, 1.1, 0.08, mat(0x101218, { emissive: 0x1a3a66, emissiveIntensity: 0.6 })), 0, 1.15, 0)); }, 2.6, 0.5);
  neu('esstisch', 'Esstisch', -5, 1.8, (g) => {
    g.add(an(kiste(2, 0.08, 1.1, mat(0xc49a6c)), 0, 0.76, 0)); for (const [x, z] of [[-0.9, -0.45], [0.9, -0.45], [-0.9, 0.45], [0.9, 0.45]]) g.add(an(kiste(0.08, 0.74, 0.08, mat(0x8a5a33)), x, 0.37, z));
    for (const [x, z, r] of [[-0.5, -0.9, 0], [0.5, -0.9, 0], [-0.5, 0.9, Math.PI], [0.5, 0.9, Math.PI]]) { const c = new THREE.Group(); c.add(an(kiste(0.45, 0.06, 0.45, mat(0x8a5a33)), 0, 0.46, 0), an(kiste(0.45, 0.5, 0.06, mat(0x8a5a33)), 0, 0.72, -0.2)); for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) c.add(an(kiste(0.05, 0.45, 0.05, mat(0x6b4426)), a, 0.22, b)); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); }
    g.add(an(zylinder(0.18, 0.12, 0.25, mat(0x3fa34d), 12), 0, 0.92, 0));
  }, 2.2, 2.6);
  neu('kueche', 'Küchenzeile', -7, -6.3, (g) => {
    g.add(an(kiste(5, 0.9, 0.7, mat(0xe8e8f0)), 0, 0.45, 0), an(kiste(5.1, 0.06, 0.75, mat(0x2b2f3a)), 0, 0.93, 0));
    for (let i = 0; i < 4; i++) g.add(an(zylinder(0.15, 0.15, 0.02, mat(0x111111), 16), -1.6 + (i % 2) * 0.45, 0.97, -0.12 + Math.floor(i / 2) * 0.3));
    g.add(an(kiste(1.3, 0.7, 0.4, mat(0xe8e8f0)), 1.4, 2.0, -0.12), an(kiste(1.3, 0.7, 0.4, mat(0xe8e8f0)), -0.6, 2.0, -0.12));
  }, 5, 0.8);
  neu('kuehlschrank', 'Kühlschrank', -9.1, -4.3, (g) => { g.add(an(kiste(0.8, 2, 0.75, mat(0xd8dde4, { metalness: 0.4 })), 0, 1, 0), an(kiste(0.04, 0.5, 0.04, mat(0x666666)), 0.35, 1.3, 0.39)); }, 0.8, 0.8);
  neu('bett', 'Bett', 6.3, -4.5, (g) => {
    g.add(an(kiste(2, 0.4, 2.6, mat(0x6b4426)), 0, 0.2, 0), an(kiste(1.9, 0.25, 2.5, mat(0xf4f4f4)), 0, 0.52, 0), an(kiste(1.95, 0.08, 1.7, mat(0xf07cae)), 0, 0.68, 0.4));
    g.add(an(kiste(2, 1.1, 0.12, mat(0x6b4426)), 0, 0.55, -1.3), an(kiste(0.7, 0.18, 0.4, mat(0xffffff)), -0.45, 0.72, -0.95), an(kiste(0.7, 0.18, 0.4, mat(0xffffff)), 0.45, 0.72, -0.95));
  }, 2, 2.7);
  neu('nachttisch', 'Nachttisch', 8.1, -5.5, (g) => { g.add(an(kiste(0.6, 0.55, 0.5, mat(0x8a5a33)), 0, 0.28, 0), an(zylinder(0.08, 0.12, 0.3, mat(0xf2b134), 10), 0, 0.7, 0)); }, 0.6, 0.5);
  neu('regal', 'Bücherregal', -2, -6.5, (g) => {
    g.add(an(kiste(2.2, 2.2, 0.4, mat(0x8a5a33)), 0, 1.1, 0));
    const farben = [0xd9473b, 0x3a7bd5, 0x3fa34d, 0xf2b134, 0x8e5bd6, 0xe8e8f0];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) g.add(an(kiste(0.16, 0.36 + ((i * 7 + r) % 3) * 0.04, 0.3, mat(farben[(i + r) % 6])), -0.85 + i * 0.21, 0.35 + r * 0.52, 0.06));
  }, 2.2, 0.5);
  neu('pflanze', 'Pflanze', -0.6, 5.6, (g) => { g.add(an(zylinder(0.3, 0.22, 0.5, mat(0xb0553a), 12), 0, 0.25, 0)); for (let i = 0; i < 6; i++) { const b = kugel(0.35, mat(0x3f8a3d), 8); b.position.set(Math.sin(i) * 0.25, 0.8 + (i % 3) * 0.25, Math.cos(i) * 0.25); g.add(b); } }, 0.6, 0.6);
  const lampe = neu('lampe', 'Stehlampe', 0.7, 3.6, (g) => { g.add(an(zylinder(0.25, 0.25, 0.05, mat(0x2b2f3a), 16), 0, 0.03, 0), an(zylinder(0.03, 0.03, 1.7, mat(0x2b2f3a), 8), 0, 0.85, 0)); g.add(an(new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 20, 1, true), mat(0xfff3c0, { emissive: 0xfff0b0, emissiveIntensity: 0.8, side: THREE.DoubleSide })), 0, 1.8, 0)); }, 0.5, 0.5);
  const licht = new THREE.PointLight(0xffd9a0, 6, 9, 1.6); licht.position.set(0.7, 1.9, 3.6); szene.add(licht);
  const schalteLampe = () => { stand.lampe = !stand.lampe; licht.visible = stand.lampe; lampe.g.children[2].material.emissiveIntensity = stand.lampe ? 0.8 : 0; ctx.speichern(); };
  licht.visible = stand.lampe;

  const moebelKisten = () => moebel.filter((m) => m.kb).map((m) => { const quer = (stand.moebelDreh[m.id] || 0) % 2 === 1; return { x: m.g.position.x, z: m.g.position.z, b: quer ? m.kt : m.kb, t: quer ? m.kb : m.kt }; });
  let kollision = [...waende, ...moebelKisten()];
  const dreheMoebel = (m) => { stand.moebelDreh[m.id] = ((stand.moebelDreh[m.id] || 0) + 1) % 4; m.g.rotation.y += Math.PI / 2; kollision = [...waende, ...moebelKisten()]; ctx.speichern(); hud.meldung(m.name + ' gedreht'); };

  const spieler = ctx.figur.erstelleFigur(ctx); szene.add(spieler);
  const k = { x: -7.5, y: 0, z: 5.5, vy: 0, amBoden: true, blick: Math.PI * 0.85 };
  let sitzt = false;
  const plattformen = [{ x: 0, z: 0, b: 80, t: 80, oben: 0 }];
  const aktionen = [
    { x: lampe.x, z: lampe.z, r: 1.6, text: 'Lampe schalten', tun: schalteLampe },
    { x: sofa.x, z: sofa.z + 1.2, r: 1.6, text: 'Hinsetzen', tun: () => { sitzt = true; k.x = sofa.x; k.z = sofa.z - 0.1; k.blick = Math.PI; hud.meldung('Gemütlich! W zum Aufstehen.'); } },
    { x: B / 2 - 1, z: 2.2, r: 1.6, text: 'Zur Garderobe', tun: () => ctx.wechsel('garderobe') },
    { x: -7.5, z: T / 2 - 0.4, r: 1.4, text: 'Zum Raumhafen', tun: () => ctx.wechsel('hub'), aktiv: true },
  ];
  let zeitImHaus = 0;
  return {
    szene, hilfe: 'W/S gehen · A/D drehen · E benutzen · R Möbel drehen (in der Nähe)',
    betreten(von) { kamera.fov = 55; kamera.updateProjectionMatrix(); zeitImHaus = 0; if (von === 'garderobe') { k.x = B / 2 - 1.5; k.z = 2.2; k.blick = -Math.PI / 2; } else { k.x = -7.5; k.z = 4.6; k.blick = Math.PI * 0.85; } sitzt = false; folgeKamera(kamera, k, k.blick, 0, { abstand: 7, hoehe: 5 }); hud.info('Möbel: ' + moebel.length); },
    update(dt, t) {
      zeitImHaus += dt;
      if (sitzt) { k.zustand = 'sitzen'; k.y = 0.35; if (eingabe.halten('w', 's', 'ArrowUp', 'ArrowDown')) { sitzt = false; k.y = 0; k.z = sofa.z - 1.2; } }
      else gehen(k, eingabe, dt, plattformen, { waende: kollision, grenze: 30 });
      spieler.position.set(k.x, k.y, k.z); spieler.rotation.y = k.blick; spieler.userData.animiere(k.zustand, t);
      folgeKamera(kamera, k, k.blick, dt, { abstand: 7, hoehe: 5, blickHoehe: 1 });
      const a = zeitImHaus > 0.8 ? naechsteAktion(aktionen, k) : null;
      let nahM = null, nd = 2.2; for (const m of moebel) { if (!m.kb) continue; const d = Math.hypot(k.x - m.g.position.x, k.z - m.g.position.z); if (d < nd) { nd = d; nahM = m; } }
      hud.aktion(a ? a.text + (nahM ? ' · R: ' + nahM.name + ' drehen' : '') : nahM ? 'R: ' + nahM.name + ' drehen' : null);
      if (a && eingabe.gedrueckt('e', 'Enter')) a.tun();
      if (nahM && eingabe.gedrueckt('r')) dreheMoebel(nahM);
    },
  };
}
