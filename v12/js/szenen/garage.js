// Garagen + Auto-Gameplay: Halle mit vier Garagen (Rolltore), Autos auswählen, auf der Teststrecke fahren, Wagen für die Stadt wählen.
import { AUTOS } from '../logik.js';
import { mat, kiste, zylinder, asphalt, schild, autoModell, an } from '../bausteine.js';
import { gehen, folgeKamera, naechsteAktion } from '../steuerung.js';
import { erstelleFahrer } from '../fahren.js';

export function erstelle(ctx) {
  const { THREE, stand, hud, eingabe, kamera } = ctx;
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0x9cc8e8); szene.fog = new THREE.Fog(0x9cc8e8, 80, 220);
  szene.add(new THREE.HemisphereLight(0xffffff, 0x556644, 1.0));
  const sonne = new THREE.DirectionalLight(0xfff0dd, 2); sonne.position.set(30, 40, 20); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); szene.add(sonne);
  const gras = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(0x6aa354)); gras.rotation.x = -Math.PI / 2; gras.position.y = -0.03; gras.receiveShadow = true; szene.add(gras);
  // Vorplatz + Rundkurs
  const platz = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), new THREE.MeshStandardMaterial({ map: asphalt([8, 5]) })); platz.rotation.x = -Math.PI / 2; platz.position.set(0, 0, 4); platz.receiveShadow = true; szene.add(platz);
  const kurs = new THREE.Mesh(new THREE.RingGeometry(38, 48, 96), new THREE.MeshStandardMaterial({ map: asphalt([20, 2]) })); kurs.rotation.x = -Math.PI / 2; kurs.position.set(0, 0.005, 50); kurs.receiveShadow = true; szene.add(kurs);
  const zufahrt = new THREE.Mesh(new THREE.PlaneGeometry(10, 16), new THREE.MeshStandardMaterial({ map: asphalt([2, 3]) })); zufahrt.rotation.x = -Math.PI / 2; zufahrt.position.set(0, 0.004, 21); szene.add(zufahrt);
  for (let i = 0; i < 48; i++) { const w = (i / 48) * Math.PI * 2; const s = kiste(1.6, 0.02, 0.3, mat(0xffffff)); s.position.set(Math.sin(w) * 43, 0.012, 50 + Math.cos(w) * 43); s.rotation.y = w + Math.PI / 2; szene.add(s); }
  const huetchen = [];
  for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 12), mat(0xff7a3d)); h.position.set(-12 + i * 4.8, 0.4, 12); h.castShadow = true; szene.add(h); huetchen.push({ x: h.position.x, z: 12, b: 0.6, t: 0.6 }); }

  // Halle mit 4 Garagen
  const hallenMat = mat(0xd8d2c4), dachMat = mat(0x6b3a2a);
  const hindernisse = [];
  const block = (x, z, b, t, h, m = hallenMat) => { const k = kiste(b, h, t, m); k.position.set(x, h / 2, z); szene.add(k); hindernisse.push({ x, z, b, t }); return k; };
  const BREITE = 6, N = 4, X0 = -((N * BREITE) / 2);
  block(0, -14.6, N * BREITE + 1, 0.4, 4.2);
  for (let i = 0; i <= N; i++) block(X0 + i * BREITE, -10, 0.4, 9.6, 4.2);
  const dach = kiste(N * BREITE + 1.6, 0.4, 10.4, dachMat); dach.position.set(0, 4.4, -10); szene.add(dach);
  const tore = [];
  const autos = AUTOS.map((w, i) => {
    const x = X0 + BREITE / 2 + i * BREITE;
    const boden = kiste(BREITE - 0.4, 0.04, 9.4, mat(0x9a9a9a)); boden.position.set(x, 0.02, -10); szene.add(boden);
    const tor = kiste(BREITE - 0.5, 3.6, 0.12, mat(0xb8c4d0, { metalness: 0.4 })); tor.position.set(x, 1.8, -5.3); szene.add(tor);
    for (let r = 0; r < 6; r++) { const l = kiste(BREITE - 0.5, 0.03, 0.14, mat(0x8a96a2)); l.position.set(0, -1.6 + r * 0.6, 0); tor.add(l); }
    tore.push({ obj: tor, offen: 0, x });
    const nr = schild('Garage ' + (i + 1) + ' · ' + w.name, { groesse: 0.9 }); nr.position.set(x, 4.2, -4.9); szene.add(nr);
    const m = autoModell(w); m.position.set(x, 0, -10.5); m.rotation.y = 0; szene.add(m);
    return { w, x, m };
  });
  // Werkbank
  szene.add(an(kiste(2.4, 0.9, 0.8, mat(0x8a5a33)), -16, 0.45, -8), an(kiste(0.4, 1.4, 0.4, mat(0xd9473b)), -17, 0.7, -6.5));
  const sTafel = schild('In die Stadt', { groesse: 1.1 }); sTafel.position.set(18, 2.5, 6); szene.add(sTafel);
  const pfosten = zylinder(0.08, 0.08, 2, mat(0x555555), 8); pfosten.position.set(18, 1, 6); szene.add(pfosten);
  for (let i = 0; i < 30; i++) { const w = Math.random() * Math.PI * 2, d = 70 + Math.random() * 60; const b = new THREE.Group(); b.add(an(zylinder(0.25, 0.3, 2, mat(0x6b4426), 6), 0, 1, 0)); b.add(an(new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 8), mat(0x2f7a3a)), 0, 3.8, 0)); b.position.set(Math.sin(w) * d, 0, 50 + Math.cos(w) * d); szene.add(b); }

  const spieler = ctx.figur.erstelleFigur(ctx); szene.add(spieler);
  const k = { x: 0, y: 0, z: 2, vy: 0, amBoden: true, blick: Math.PI };
  const plattformen = [{ x: 0, z: 0, b: 400, t: 400, oben: 0 }];
  const fahrer = erstelleFahrer(ctx, szene);
  let gewaehlt = null;
  const waehle = (a) => {
    if (gewaehlt) gewaehlt.m.visible = true;
    gewaehlt = a; a.m.visible = false; stand.auto = a.w.id; ctx.speichern();
    fahrer.setzeWagen(a.w.id, a.x, -10.5, 0); fahrer.einsteigen(spieler);
  };
  const aktionen = [
    ...autos.map((a) => ({ x: a.x, z: -5, r: 2.4, text: 'Einsteigen: ' + a.w.name + ' (Garage ' + (autos.indexOf(a) + 1) + ')', tun: () => waehle(a) })),
    { x: 18, z: 6, r: 2.5, text: 'In die Stadt (mit gewähltem Auto)', tun: () => ctx.wechsel('stadt') },
  ];
  return {
    szene, hilfe: 'Zu einem Garagentor gehen · E einsteigen · W/S Gas/Bremse · A/D lenken · E aussteigen',
    betreten(param) {
      kamera.fov = 60; kamera.updateProjectionMatrix();
      const pos = autos.find((a) => a.w.id === stand.auto) || autos[0];
      k.x = pos.x; k.z = 1; k.blick = Math.PI; spieler.visible = true;
      if (param === 'fahren' || ctx.url.get('fahren') === '1') { waehle(pos); fahrer.z.z = 4; fahrer.z.winkel = 0; }
      folgeKamera(kamera, k, k.blick, 0, { abstand: 8, hoehe: 4 });
      hud.info('Garagen: ' + N + ' · Auto: ' + (autos.find((a) => a.w.id === stand.auto) || autos[0]).w.name);
    },
    verlassen() { if (fahrer.faehrt) fahrer.aussteigen(spieler, k); },
    update(dt, t) {
      for (const tor of tore) {
        const nah = (fahrer.faehrt && Math.abs(fahrer.z.x - tor.x) < 3 && fahrer.z.z > -16 && fahrer.z.z < 2) || (!fahrer.faehrt && Math.abs(k.x - tor.x) < 3 && k.z > -7 && k.z < 2.5);
        tor.offen += ((nah ? 1 : 0) - tor.offen) * Math.min(1, dt * 4);
        tor.obj.position.y = 1.8 + tor.offen * 2.3; tor.obj.scale.y = 1 - tor.offen * 0.8;
      }
      const toreZu = tore.filter((t) => t.offen < 0.6).map((t) => ({ x: t.x, z: -5.3, b: BREITE - 0.5, t: 0.4 }));
      if (fahrer.faehrt) {
        fahrer.update(dt, [...hindernisse, ...toreZu, ...huetchen]);
        if (eingabe.gedrueckt('e')) { fahrer.aussteigen(spieler, k); }
        if (Math.hypot(fahrer.z.x - 18, fahrer.z.z - 6) < 4 && Math.abs(fahrer.z.v) < 3) hud.aktion('Halt: E aussteigen · dann „In die Stadt“'); else hud.aktion(null);
        return;
      }
      fahrer.update(dt);
      gehen(k, eingabe, dt, plattformen, { waende: [...hindernisse, ...toreZu, ...(fahrer.modell ? [{ x: fahrer.z.x, z: fahrer.z.z, b: 2.2, t: 4.4 }] : [])], grenze: 190 });
      spieler.position.set(k.x, k.y, k.z); spieler.rotation.y = k.blick; spieler.userData.animiere(k.zustand, t);
      folgeKamera(kamera, k, k.blick, dt, { abstand: 7, hoehe: 3.5 });
      const nahAuto = fahrer.nah(k, 3.2);
      const a = nahAuto ? { text: 'Wieder einsteigen: ' + fahrer.wagen.name, tun: () => fahrer.einsteigen(spieler) } : naechsteAktion(aktionen, k);
      hud.aktion(a && a.text);
      if (a && eingabe.gedrueckt('e', 'Enter')) a.tun();
    },
  };
}
