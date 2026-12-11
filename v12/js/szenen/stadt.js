// Heidelberg (Platzhalter): Stadt aus austauschbarer JSON-Karte, zu Fuß oder mit dem gewählten Auto, Minikarte, Verkehr.
// Keine Kriminalität, keine Waffen (in beiden Editionen); Kids zusätzlich mit gedrosseltem Tempo.
import { filtere } from '../logik.js';
import { mat, kiste, zylinder, autoModell, schild, an } from '../bausteine.js';
import { gehen, folgeKamera } from '../steuerung.js';
import { erstelleFahrer } from '../fahren.js';
import { ladeKarte, baueKarte } from '../karte.js';
import { AUTOS } from '../logik.js';

export async function erstelle(ctx) {
  const { THREE, stand, hud, eingabe, kamera } = ctx;
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0xa8d0f0); szene.fog = new THREE.Fog(0xa8d0f0, 120, 420);
  szene.add(new THREE.HemisphereLight(0xffffff, 0x6a7a5a, 1.0));
  const sonne = new THREE.DirectionalLight(0xfff0dd, 2.1); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 300 }); szene.add(sonne, sonne.target);
  let karte;
  try { karte = await ladeKarte(ctx.kartenPfad); } catch (e) { console.warn(e); karte = await ladeKarte('./karten/heidelberg-platzhalter.json'); }
  const welt = baueKarte(karte, ctx.qualitaet); szene.add(welt.grp);
  // Berge im Hintergrund (Neckartal, schematisch)
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(60 + (i % 3) * 20, 50 + (i % 4) * 15, 7), mat(0x4f7a46, { flatShading: true })); const w = (i / 14) * Math.PI * 2; b.position.set(Math.cos(w) * 300, 10, Math.sin(w) * 260); szene.add(b); }
  // Bäume entlang der Uferstraße
  for (let x = -190; x < 190; x += 14) { const t = new THREE.Group(); t.add(an(zylinder(0.2, 0.3, 2.4, mat(0x6b4426), 6), 0, 1.2, 0), an(new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), mat(0x3f8a3d)), 0, 3.4, 0)); t.position.set(x, 0, -8); szene.add(t); }

  // Verkehr: einfache Autos pendeln auf langen Straßen (ohne Kriminalität, ohne Unfälle)
  const verkehr = filtere(ctx.ed.id, karte.strassen.filter((s) => Math.hypot(s.bis[0] - s.von[0], s.bis[1] - s.von[1]) > 120 && s.breite >= 8).map((s, i) => ({ s, i }))).map(({ s, i }) => {
    const m = autoModell(AUTOS[i % AUTOS.length]); m.scale.setScalar(0.95); szene.add(m);
    return { s, m, t: (i * 0.37) % 1, rtg: i % 2 ? 1 : -1, v: 8 + (i % 3) * 2 };
  });

  const spieler = ctx.figur.erstelleFigur(ctx); szene.add(spieler);
  const [sx, sz] = karte.spawn;
  const k = { x: sx, y: 0, z: sz, vy: 0, amBoden: true, blick: Math.PI / 2 };
  const plattformen = [{ x: 0, z: 0, b: 2000, t: 2000, oben: 0 }];
  const fahrer = erstelleFahrer(ctx, szene);

  // Minikarte
  const mini = document.createElement('canvas'); mini.width = 220; mini.height = 180;
  Object.assign(mini.style, { position: 'fixed', right: '10px', bottom: '50px', zIndex: 20, borderRadius: '12px', border: '1px solid rgba(255,255,255,.2)', background: 'rgba(8,10,24,.7)', width: '220px', height: '180px' });
  const mg = mini.getContext('2d'); const [KB, KT] = karte.groesse;
  const zuMini = (x, z) => [(x / KB + 0.5) * 220, (z / KT + 0.5) * 180];
  const basis = document.createElement('canvas'); basis.width = 220; basis.height = 180; const bg = basis.getContext('2d');
  bg.fillStyle = '#7a9a5a'; bg.fillRect(0, 0, 220, 180);
  bg.fillStyle = '#3a78b0'; for (const w of karte.wasser) { const [x, z] = zuMini(w.x - w.b / 2, w.z - w.t / 2); bg.fillRect(x, z, (w.b / KB) * 220, (w.t / KT) * 180); }
  bg.strokeStyle = '#3a3d44'; for (const s of karte.strassen) { bg.lineWidth = Math.max(1, (s.breite / KB) * 220); bg.beginPath(); bg.moveTo(...zuMini(...s.von)); bg.lineTo(...zuMini(...s.bis)); bg.stroke(); }
  bg.fillStyle = '#d8b48a'; for (const g of karte.gebaeude) { const [x, z] = zuMini(g.x - g.b / 2, g.z - g.t / 2); bg.fillRect(x, z, Math.max(1, (g.b / KB) * 220), Math.max(1, (g.t / KT) * 180)); }
  bg.fillStyle = '#b4553f'; for (const w of karte.wahrzeichen) { if (w.typ === 'platz') continue; const [x, z] = zuMini(w.x, w.z); bg.fillRect(x - 3, z - 3, 6, 6); }

  return {
    szene, hilfe: 'W/S gehen · A/D drehen · E ins Auto · im Auto: W/S Gas/Bremse, A/D lenken, E aussteigen · Karte: ' + karte.name,
    betreten(param) {
      kamera.fov = 60; kamera.far = 1200; kamera.updateProjectionMatrix(); document.body.appendChild(mini);
      k.x = sx; k.z = sz; k.blick = Math.PI / 2; spieler.visible = true;
      fahrer.setzeWagen(stand.auto, sx + 4, sz + 3, Math.PI / 2);
      if (param === 'fahren' || ctx.url.get('fahren') === '1') fahrer.einsteigen(spieler);
      folgeKamera(kamera, k, k.blick, 0);
      hud.info('Heidelberg · Platzhalter\nKeine echten Kartendaten');
    },
    verlassen() { mini.remove(); kamera.far = 2000; kamera.updateProjectionMatrix(); if (fahrer.faehrt) fahrer.aussteigen(spieler, k); },
    update(dt, t) {
      for (const v of verkehr) {
        const dx = v.s.bis[0] - v.s.von[0], dz = v.s.bis[1] - v.s.von[1], L = Math.hypot(dx, dz);
        v.t += (v.rtg * v.v * dt) / L; if (v.t > 1) { v.t = 1; v.rtg = -1; } if (v.t < 0) { v.t = 0; v.rtg = 1; }
        const quer = v.rtg > 0 ? 2 : -2, nx = -dz / L, nz = dx / L;
        v.m.position.set(v.s.von[0] + dx * v.t + nx * quer, 0, v.s.von[1] + dz * v.t + nz * quer);
        v.m.rotation.y = Math.atan2(dx * v.rtg, dz * v.rtg);
      }
      let px, pz, winkel;
      if (fahrer.faehrt) {
        fahrer.update(dt, welt.hindernisse, welt.befahrbar);
        if (eingabe.gedrueckt('e')) fahrer.aussteigen(spieler, k);
        px = fahrer.z.x; pz = fahrer.z.z; winkel = fahrer.z.winkel; hud.aktion(null);
      } else {
        fahrer.update(dt);
        const ax = k.x, az = k.z;
        gehen(k, eingabe, dt, plattformen, { waende: welt.hindernisse, grenze: 400 });
        if (!welt.befahrbar(k.x, k.z)) { k.x = ax; k.z = az; }
        spieler.position.set(k.x, k.y, k.z); spieler.rotation.y = k.blick; spieler.userData.animiere(k.zustand, t);
        folgeKamera(kamera, k, k.blick, dt, { abstand: 6.5, hoehe: 3.4 });
        px = k.x; pz = k.z; winkel = k.blick;
        const nah = fahrer.nah(k, 3.5); hud.aktion(nah ? 'Einsteigen: ' + fahrer.wagen.name : null);
        if (nah && eingabe.gedrueckt('e', 'Enter')) fahrer.einsteigen(spieler);
      }
      sonne.position.set(px + 40, 80, pz + 30); sonne.target.position.set(px, 0, pz);
      mg.drawImage(basis, 0, 0);
      mg.fillStyle = '#ffffff'; for (const v of verkehr) { const [x, z] = zuMini(v.m.position.x, v.m.position.z); mg.fillRect(x - 1.5, z - 1.5, 3, 3); }
      const [mx, mz] = zuMini(px, pz); mg.save(); mg.translate(mx, mz); mg.rotate(-winkel + Math.PI); mg.fillStyle = '#ffd040'; mg.beginPath(); mg.moveTo(0, -7); mg.lineTo(5, 5); mg.lineTo(-5, 5); mg.closePath(); mg.fill(); mg.restore();
    },
  };
}
