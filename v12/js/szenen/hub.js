// Raumhafen (Hub): Deck im All, Raumschiff, Sternenkarte, Portale zu Haus, Outfits, Garagen und Heidelberg.
import { PLANETEN, LOD_ABSTAENDE } from '../logik.js';
import { mat, kiste, zylinder, kugel, sterne, planetLOD, raumschiff, portal, schild, an } from '../bausteine.js';
import { gehen, folgeKamera, naechsteAktion } from '../steuerung.js';

export function erstelle(ctx) {
  const { THREE, stand, hud, eingabe, kamera } = ctx;
  const szene = new THREE.Scene();
  szene.background = new THREE.Color(0x050816); szene.fog = new THREE.Fog(0x050816, 120, 600);
  szene.add(sterne());
  szene.add(new THREE.HemisphereLight(0xaaccff, 0x202040, 0.9));
  const sonne = new THREE.DirectionalLight(0xfff1dd, 2.2); sonne.position.set(20, 30, 10); sonne.castShadow = true;
  sonne.shadow.mapSize.set(1024, 1024); Object.assign(sonne.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 }); szene.add(sonne);

  // Deck
  const deck = zylinder(18, 18.5, 1, 0x4a5272, 64, { metalness: 0.6, roughness: 0.45 }); deck.position.y = -0.5; deck.receiveShadow = true; szene.add(deck);
  const ringe = new THREE.Mesh(new THREE.RingGeometry(17.2, 17.6, 64), new THREE.MeshBasicMaterial({ color: 0x66ccff })); ringe.rotation.x = -Math.PI / 2; ringe.position.y = 0.02; szene.add(ringe);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(4 + i * 4, 4.08 + i * 4, 64), new THREE.MeshBasicMaterial({ color: 0x3a4766 })); r.rotation.x = -Math.PI / 2; r.position.y = 0.015; szene.add(r); }
  const plattformen = [{ x: 0, z: 0, b: 40, t: 40, oben: 0 }];

  // Ferne Planeten mit LOD
  PLANETEN.forEach((p, i) => { const l = planetLOD(p.radius * 8, p.farbe, LOD_ABSTAENDE[ctx.qualitaet]); l.position.set(p.pos[0] * 14, p.pos[1] * 10 - 20, p.pos[2] * 14 - (i % 2 ? 80 : 0)); szene.add(l); });

  // Raumschiff an der Andockstelle
  const schiff = raumschiff(); schiff.position.set(12, 1.6, 2); schiff.rotation.y = -Math.PI / 2; szene.add(schiff);
  const steg = kiste(3, 0.2, 5, 0x3a4766); steg.position.set(8, 0.1, 2); steg.rotation.y = Math.PI / 2; szene.add(steg);
  const sSchild = schild('Raumschiff', { groesse: 1.2 }); sSchild.position.set(12, 5, 2); szene.add(sSchild);

  // Sternenkarte (Holo-Tisch)
  const tisch = new THREE.Group(); an(tisch, -8, 0, 2);
  tisch.add(an(zylinder(1.4, 1.6, 1, 0x30364a, 32), 0, 0.5, 0));
  const holo = new THREE.Group(); holo.position.y = 1.9; tisch.add(holo);
  holo.add(kugel(0.18, 0xffe08a, 16, { emissive: 0xffc040, emissiveIntensity: 1.5 }));
  PLANETEN.forEach((p) => { const k = kugel(0.1 + p.radius * 0.03, p.farbe, 12, { emissive: p.farbe, emissiveIntensity: 0.8 }); k.position.set(p.pos[0] * 0.07, p.pos[1] * 0.05, p.pos[2] * 0.07); holo.add(k); });
  const kegel = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.3, 1.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.12, side: THREE.DoubleSide })); kegel.position.y = 1.6; tisch.add(kegel);
  const tSchild = schild('Sternenkarte'); tSchild.position.y = 3.3; tisch.add(tSchild);
  szene.add(tisch);

  // Portale
  const ziele = [
    { szene: 'haus', text: 'Eigenes Haus', farbe: 0xffb84d, winkel: Math.PI + 0.9 },
    { szene: 'garderobe', text: 'Outfits anprobieren', farbe: 0xf07cae, winkel: Math.PI + 0.3 },
    { szene: 'garage', text: 'Garagen', farbe: 0x7be08a, winkel: Math.PI - 0.3 },
    { szene: 'stadt', text: 'Heidelberg', farbe: 0x7fd6ff, winkel: Math.PI - 0.9 },
  ];
  const portale = ziele.map((z) => {
    const p = portal(z.farbe, z.text); const x = Math.sin(z.winkel) * 13, zz = Math.cos(z.winkel) * 13;
    p.position.set(x, 0, zz); p.rotation.y = z.winkel + Math.PI; szene.add(p); z.x = x; z.z = zz; z.obj = p; return z;
  });
  // Deko: Kisten und Lampen
  for (let i = 0; i < 8; i++) { const w = (i / 8) * Math.PI * 2 + 0.2; const l = zylinder(0.12, 0.12, 2.4, 0x555c70, 8); l.position.set(Math.sin(w) * 16.5, 1.2, Math.cos(w) * 16.5); szene.add(l); const k = kugel(0.3, 0x99ddff, 10, { emissive: 0x66ccff, emissiveIntensity: 2 }); k.position.set(l.position.x, 2.5, l.position.z); szene.add(k); }
  szene.add(an(kiste(1.2, 1.2, 1.2, 0x8a5a33), 9, 0.6, 10, 0.4), an(kiste(1, 1, 1, 0x7a4a23), 10, 0.5, 11.4, 0.1), an(kiste(0.9, 0.9, 0.9, 0x8a5a33), 9.4, 1.65, 10.1, 0.7));
  const waende = [{ x: 12, z: 2, b: 6, t: 7.5 }, { x: -8, z: 2, b: 3, t: 3 }, { x: 9.5, z: 10.7, b: 2.6, t: 2.6 }];

  const spieler = ctx.figur.erstelleFigur(ctx); szene.add(spieler);
  const k = { x: stand.hubPos.x, y: 0, z: stand.hubPos.z, vy: 0, amBoden: true, blick: Math.PI };

  function sternenkarte() {
    const besucht = new Set(stand.besucht);
    const p = hud.panel(`<h2>Sternenkarte</h2><canvas id="sk" width="320" height="220"></canvas>
      <div class="knoepfe">${PLANETEN.map((pl) => `<button data-p="${pl.id}">${pl.name}${besucht.has(pl.id) ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="knoepfe"><button data-zu>Schließen</button></div><p style="color:var(--txt2);margin:8px 0 0">Wähle ein Ziel: Das Schiff fliegt mit Autopilot hin.</p>`);
    const g = p.querySelector('#sk').getContext('2d');
    g.fillStyle = '#050816'; g.fillRect(0, 0, 320, 220);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.6})`; g.fillRect(Math.random() * 320, Math.random() * 220, 1, 1); }
    g.fillStyle = '#ffd060'; g.beginPath(); g.arc(160, 110, 6, 0, 7); g.fill();
    for (const pl of PLANETEN) {
      const x = 160 + pl.pos[0] * 9, y = 110 + pl.pos[2] * 6;
      g.strokeStyle = 'rgba(102,204,255,.3)'; g.beginPath(); g.moveTo(160, 110); g.lineTo(x, y); g.stroke();
      g.fillStyle = '#' + pl.farbe.toString(16).padStart(6, '0'); g.beginPath(); g.arc(x, y, 4 + pl.radius * 2, 0, 7); g.fill();
      g.fillStyle = '#eef0f4'; g.font = '13px Philosopher, serif'; g.fillText(pl.name, x + 10, y + 4);
    }
    p.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => ctx.wechsel('flug', b.dataset.p)));
    p.querySelector('[data-zu]').addEventListener('click', () => hud.panel(null));
  }
  const aktionen = [
    { x: 8, z: 2, r: 3, text: 'Einsteigen und losfliegen', tun: () => ctx.wechsel('flug') },
    { x: -8, z: 2, r: 3, text: 'Sternenkarte öffnen', tun: sternenkarte },
    ...portale.map((p) => ({ x: p.x, z: p.z, r: 2.4, text: 'Portal: ' + p.text, tun: () => ctx.wechsel(p.szene) })),
  ];

  return {
    szene, hilfe: 'W/S gehen · A/D drehen · Umschalt rennen · Leertaste springen · E benutzen · M Sternenkarte',
    betreten() { kamera.fov = 60; kamera.updateProjectionMatrix(); folgeKamera(kamera, k, k.blick, 0); hud.info(`Besuchte Planeten: ${stand.besucht.length}/${PLANETEN.length}`); },
    verlassen() { stand.hubPos = { x: k.x, z: k.z }; },
    update(dt, t) {
      gehen(k, eingabe, dt, plattformen, { grenze: 17, waende });
      if (k.gefallen) { k.x = 0; k.z = 4; k.y = 0; k.vy = 0; k.gefallen = false; }
      spieler.position.set(k.x, k.y, k.z); spieler.rotation.y = k.blick; spieler.userData.animiere(k.zustand, t);
      folgeKamera(kamera, k, k.blick, dt);
      holo.rotation.y += dt * 0.4; schiff.position.y = 1.6 + Math.sin(t * 1.5) * 0.12;
      const fl = schiff.getObjectByName('flamme'); fl.scale.setScalar(0.4 + Math.sin(t * 20) * 0.05);
      for (const p of portale) { p.obj.children[0].rotation.z = t * 0.6; p.obj.getObjectByName('flaeche').material.opacity = 0.28 + Math.sin(t * 3 + p.winkel) * 0.12; }
      const a = naechsteAktion(aktionen, k); hud.aktion(a && a.text);
      if (a && eingabe.gedrueckt('e', 'Enter')) a.tun();
      if (eingabe.gedrueckt('m')) sternenkarte();
    },
  };
}
