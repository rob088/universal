// Raumflug: Raumschiff frei fliegen, Sternenkarte (M) mit Autopilot, Planeten mit LOD, Landung.
// Standard: Asteroiden-Laser (Leertaste). Kids: keine Waffe, stattdessen Sterne einsammeln.
import { PLANETEN, LOD_ABSTAENDE, flugPunkt, glatt, erlaubt, planet as planetNach } from '../logik.js';
import { mat, kugel, sterne, planetLOD, raumschiff, schild } from '../bausteine.js';

const SKALA = 22;
export function erstelle(ctx) {
  const { THREE, stand, hud, eingabe, kamera, ed } = ctx;
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0x03040c);
  szene.add(sterne(4000, 1500));
  szene.add(new THREE.AmbientLight(0x8899cc, 0.5));
  const sonneLicht = new THREE.PointLight(0xfff0d0, 3, 0, 0); szene.add(sonneLicht);
  const sonne = kugel(30, 0xffd27a, 32, { emissive: 0xffb040, emissiveIntensity: 2.2 }); szene.add(sonne);
  const nebel = new THREE.Mesh(new THREE.SphereGeometry(42, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.12 })); szene.add(nebel);

  const planeten = PLANETEN.map((p) => {
    const r = p.radius * 9, l = planetLOD(r, p.farbe, LOD_ABSTAENDE[ctx.qualitaet]);
    l.position.set(p.pos[0] * SKALA, p.pos[1] * SKALA * 0.5, p.pos[2] * SKALA); szene.add(l);
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.3, r * 1.36, 64), new THREE.MeshBasicMaterial({ color: p.farbe, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    ring.position.copy(l.position); ring.rotation.x = Math.PI / 2.3; szene.add(ring);
    const s = schild(p.name, { groesse: 6 }); s.position.copy(l.position).add(new THREE.Vector3(0, r + 6, 0)); szene.add(s);
    return { ...p, r, lod: l };
  });

  // Asteroiden (Standard: mit Laser zerlegbar) bzw. Sterne zum Einsammeln (Kids)
  const brocken = [];
  const laserErlaubt = erlaubt(ed.id, { waffe: true });
  const astMat = mat(0x8a7f74, { roughness: 1, flatShading: true });
  for (let i = 0; i < 70; i++) {
    const w = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
    let m;
    if (laserErlaubt) {
      const lod = new THREE.LOD();
      lod.addLevel(new THREE.Mesh(new THREE.IcosahedronGeometry(2 + Math.random() * 3, 1), astMat), 0);
      lod.addLevel(new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 0), astMat), 120);
      m = lod;
    } else {
      m = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), mat(0xffe066, { emissive: 0xffc800, emissiveIntensity: 1.4 }));
    }
    m.position.set(Math.cos(w) * d, (Math.random() - 0.5) * 50, Math.sin(w) * d); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    szene.add(m); brocken.push({ m, aktiv: true, dreh: Math.random() - 0.5 });
  }
  let treffer = 0;

  const schiff = raumschiff(); szene.add(schiff);
  const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 120, 6), new THREE.MeshBasicMaterial({ color: 0xff4060, transparent: true, opacity: 0.9 }));
  laser.rotation.x = Math.PI / 2; laser.position.z = 62; laser.visible = false; schiff.add(laser);
  let laserZeit = 0, abkuehlen = 0;

  const s = { pos: new THREE.Vector3(0, 10, 260), gier: Math.PI, nick: 0, tempo: 0 };
  let auto = null, gelandet = null;
  const q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), vor = new THREE.Vector3(), hinter = new THREE.Vector3();

  function zieleKarte() {
    const p = hud.panel(`<h2>Sternenkarte</h2><div class="knoepfe">${planeten.map((pl) => `<button data-p="${pl.id}">${pl.name}${stand.besucht.includes(pl.id) ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="knoepfe"><button data-hub>Zurück zum Raumhafen</button><button data-zu>Schließen</button></div>`);
    p.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { autopilot(b.dataset.p); hud.panel(null); }));
    p.querySelector('[data-hub]').addEventListener('click', () => ctx.wechsel('hub'));
    p.querySelector('[data-zu]').addEventListener('click', () => hud.panel(null));
  }
  function autopilot(id) {
    const pl = planeten.find((x) => x.id === id); if (!pl) return;
    const richtung = s.pos.clone().sub(pl.lod.position).normalize();
    const ziel = pl.lod.position.clone().add(richtung.multiplyScalar(pl.r + 14));
    auto = { pl, start: s.pos.toArray(), ziel: ziel.toArray(), t: 0, dauer: Math.max(3, s.pos.distanceTo(ziel) / 60) };
    gelandet = null; hud.meldung('Autopilot: Kurs auf ' + pl.name);
  }
  function landen(pl) {
    gelandet = pl; s.tempo = 0;
    if (!stand.besucht.includes(pl.id)) stand.besucht.push(pl.id);
    stand.planet = pl.id; ctx.speichern();
    hud.meldung('Im Orbit von ' + pl.name + '. Besucht: ' + stand.besucht.length + '/' + PLANETEN.length, 3500);
  }

  return {
    szene,
    hilfe: 'W/S Schub · A/D drehen · ↑/↓ steigen/sinken · ' + (laserErlaubt ? 'Leertaste Laser' : 'Sterne einsammeln') + ' · M Sternenkarte · H Raumhafen',
    betreten(ziel) {
      kamera.fov = 65; kamera.far = 4000; kamera.updateProjectionMatrix();
      s.pos.set(0, 10, 260); s.gier = Math.PI; s.nick = 0; s.tempo = 0; auto = null; gelandet = null;
      kamera.position.set(s.pos.x, s.pos.y + 3.5, s.pos.z + 13); kamera.lookAt(s.pos.x, s.pos.y + 1, s.pos.z - 8);
      if (ziel && planetNach(ziel)) autopilot(ziel);
      hud.info(laserErlaubt ? 'Asteroiden: 0' : 'Sterne: 0'); treffer = 0;
    },
    verlassen() { kamera.far = 2000; kamera.updateProjectionMatrix(); },
    update(dt, t) {
      if (auto) {
        auto.t += dt / auto.dauer; const u = glatt(auto.t), p = flugPunkt(auto.start, auto.ziel, u);
        const neu = new THREE.Vector3(...p), d = neu.clone().sub(s.pos);
        if (d.lengthSq() > 1e-6) { s.gier = Math.atan2(d.x, d.z); s.nick = Math.atan2(-d.y, Math.hypot(d.x, d.z)) * 0.6; }
        s.pos.copy(neu); s.tempo = d.length() / Math.max(dt, 1e-3);
        if (auto.t >= 1) { const pl = auto.pl; auto = null; landen(pl); }
        if (eingabe.halten('w', 's', 'a', 'd', 'ArrowUp', 'ArrowDown')) { auto = null; hud.meldung('Autopilot aus'); }
      } else {
        const a = eingabe.achse();
        s.tempo = Math.max(0, Math.min(90, s.tempo + (eingabe.halten('w') ? 40 : eingabe.halten('s') ? -50 : -6) * dt));
        s.gier += a.dreh * 1.3 * dt;
        s.nick += ((eingabe.halten('ArrowUp') ? -1 : 0) + (eingabe.halten('ArrowDown') ? 1 : 0)) * 1.0 * dt; s.nick = Math.max(-1.1, Math.min(1.1, s.nick));
        e.set(s.nick, s.gier, 0); vor.set(0, 0, 1).applyEuler(e);
        s.pos.addScaledVector(vor, s.tempo * dt);
        if (s.pos.length() > 1400) s.pos.setLength(1400);
        if (s.pos.length() < 50) s.pos.setLength(50);
        for (const pl of planeten) { const d = s.pos.distanceTo(pl.lod.position); if (d < pl.r + 3) s.pos.sub(pl.lod.position).setLength(pl.r + 3).add(pl.lod.position); if (!gelandet && d < pl.r + 16 && s.tempo < 25) landen(pl); }
        if (gelandet && s.pos.distanceTo(gelandet.lod.position) > gelandet.r + 40) gelandet = null;
      }
      const roll = auto ? 0 : -eingabe.achse().dreh * 0.4;
      e.set(s.nick, s.gier, roll); q.setFromEuler(e);
      schiff.position.copy(s.pos); schiff.quaternion.slerp(q, 1 - Math.exp(-8 * dt));
      schiff.getObjectByName('flamme').scale.setScalar(0.3 + Math.min(1.2, s.tempo / 60) + Math.sin(t * 30) * 0.05);
      // Kamera hinter dem Schiff
      hinter.set(0, 3.5, -13).applyQuaternion(schiff.quaternion).add(s.pos);
      kamera.position.lerp(hinter, 1 - Math.exp(-6 * dt)); kamera.lookAt(vor.set(0, 1, 8).applyQuaternion(schiff.quaternion).add(s.pos));
      // Laser / Sammeln
      const nase = vor.set(0, 0, 1).applyQuaternion(schiff.quaternion).clone();
      abkuehlen -= dt;
      if (laserErlaubt && eingabe.halten(' ') && abkuehlen <= 0) { laserZeit = 0.2; abkuehlen = 0.25; for (const b of brocken) { if (!b.aktiv) continue; const rel = b.m.position.clone().sub(s.pos); const l = rel.dot(nase); if (l > 0 && l < 120 && rel.clone().sub(nase.clone().multiplyScalar(l)).length() < 4) { b.aktiv = false; b.m.visible = false; treffer++; hud.info('Asteroiden: ' + treffer); } } }
      laserZeit -= dt; laser.visible = laserZeit > 0;
      for (const b of brocken) { if (!b.aktiv) continue; b.m.rotation.y += b.dreh * dt; if (!laserErlaubt && b.m.position.distanceTo(s.pos) < 6) { b.aktiv = false; b.m.visible = false; treffer++; hud.info('Sterne: ' + treffer); } }
      nebel.scale.setScalar(1 + Math.sin(t) * 0.03);
      hud.aktion(gelandet ? 'Zurück zum Raumhafen (H)' : null);
      if (eingabe.gedrueckt('m')) zieleKarte();
      if (eingabe.gedrueckt('h') || (gelandet && eingabe.gedrueckt('e'))) ctx.wechsel('hub');
    },
  };
}
