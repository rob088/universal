// Welt-Baukasten: Planet (Vertexfarben), Himmel/Sterne, Licht, Missionsorte, Sammelobjekte, Hindernisse.
// Die Inhalte jeder Stufe stehen in js/stages/<id>.js und werden erst beim Betreten geladen.
import * as THREE from 'three';
import { rng, latLon, northTangent, placeOnSphere, turnAround, vnoise, moveDir } from './util.js';
import * as S from './style.js';

export function skyTexture(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function envFromTheme(renderer, th) { // weiches Umgebungslicht (Himmel oben, Horizont-Glow, Boden unten) für die PBR-Figuren
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, th.env[0]); g.addColorStop(0.5, th.env[1]); g.addColorStop(0.52, th.env[2]); g.addColorStop(1, th.env[3] || th.env[2]);
  x.fillStyle = g; x.fillRect(0, 0, 128, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromEquirectangular(t); pm.dispose(); t.dispose(); return rt.texture;
}

export function buildWorld(ctx, era, stage) {
  const { scene, lite } = ctx; S.Q.lite = lite;
  const th = stage.theme; const R = era.planetRadius || 28;
  const group = new THREE.Group(); scene.add(group);
  const W = { group, R, era, stage, lite, S, THREE, obstacles: [], tiers: [], tick: [], interacts: [], sites: [], items: [], npcs: [], keepOut: [], th };
  W.rnd = rng(era.order * 977 + 13);
  const accent = era.lead || (era.colors && era.colors.accent) || '#ffffff';
  W.accent = accent;

  // Himmel, Nebel, Licht
  const sky = skyTexture(th.sky); scene.background = sky; scene.fog = new THREE.Fog(th.fog, 40, 135);
  W.sky = sky;
  group.add(new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemiI || 1.35));
  const sun = new THREE.DirectionalLight(th.sun || '#ffe3b0', th.sunI || 2.4); group.add(sun); group.add(sun.target);
  const fill = new THREE.DirectionalLight(th.fillC || '#7f95ff', 0.6); group.add(fill); group.add(fill.target);
  if (!lite) {
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 130;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  }
  W.sun = sun; W.fill = fill;

  // Orte
  const spawn = latLon(era.spawn.lat, era.spawn.lon);
  const sitePos = (era.stations || []).map((s) => latLon(s.lat, s.lon));
  const extra = {};
  ['merchant', 'gate', 'back', 'timemachine'].forEach((k) => { if (era[k]) extra[k] = latLon(era[k].lat, era[k].lon); });
  W.extra = extra;
  W.keepOut.push([spawn, 0.2], ...sitePos.map((p) => [p, 0.2]), ...Object.values(extra).map((p) => [p, 0.2]));

  // Planet
  const geo = new THREE.IcosahedronGeometry(R, lite ? 6 : 12);
  const c0 = new THREE.Color(th.pal[0]), c1 = new THREE.Color(th.pal[1]), c2 = new THREE.Color(th.pal[2]), cD = new THREE.Color(th.dirt), cM = new THREE.Color(th.magic || th.dirt);
  const pr = rng(7), p = geo.attributes.position, cols = [], tmp = new THREE.Color(), cen = new THREE.Vector3(), nrm = new THREE.Vector3(), t2 = new THREE.Vector3();
  const plaza = [...sitePos, ...Object.values(extra)];
  for (let i = 0; i < p.count; i += 3) {
    cen.set(0, 0, 0); for (let k = 0; k < 3; k++) cen.add(t2.set(p.getX(i + k), p.getY(i + k), p.getZ(i + k))); cen.multiplyScalar(1 / 3);
    const n1 = vnoise(cen.x * 0.16, cen.y * 0.16, cen.z * 0.16), n2 = vnoise(cen.x * 0.45 + 9, cen.y * 0.45, cen.z * 0.45);
    tmp.copy(c0).lerp(c1, Math.min(1, n1 * 1.5)).lerp(c2, Math.max(0, (n2 - 0.62) * 1.6));
    nrm.copy(cen).normalize();
    plaza.forEach((q) => tmp.lerp(cD, Math.max(0, 1 - nrm.angleTo(q) / 0.12) * 0.9));
    if (stage.groundColor) stage.groundColor(nrm, tmp, W);
    tmp.multiplyScalar(0.92 + pr() * 0.16);
    for (let k = 0; k < 3; k++) cols.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const planet = new THREE.Mesh(geo, S.VC()); planet.receiveShadow = !lite; group.add(planet); W.planet = planet;
  group.add(S.atmosphere(R, th.glow || accent, 1.13));

  // Sterne
  const sr = rng(3), sp = [], sc2 = [];
  for (let i = 0; i < (lite ? 90 : 300); i++) {
    const v = new THREE.Vector3(sr() - 0.5, sr() - 0.5, sr() - 0.5).normalize().multiplyScalar(190); sp.push(v.x, v.y, v.z);
    const warm = sr() < 0.4; sc2.push(warm ? 1 : 0.8, warm ? 0.92 : 0.9, warm ? 0.7 : 1);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc2, 3));
  group.add(new THREE.Points(sg, new THREE.PointsMaterial({ vertexColors: true, size: lite ? 1.6 : 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: th.stars ?? 0.7 })));

  // Hilfsfunktionen für Stufen
  W.place = (obj, minGap = 0.12, lift = 0, radius) => {
    for (let tries = 0; tries < 30; tries++) {
      const d = new THREE.Vector3(W.rnd() - 0.5, W.rnd() - 0.5, W.rnd() - 0.5).normalize();
      if (W.keepOut.some(([q, g]) => q.angleTo(d) < Math.max(g * 0.55, minGap))) continue;
      const fwd = northTangent(d); turnAround(d, fwd, W.rnd() * 6.28);
      placeOnSphere(obj, d, fwd, R, lift); group.add(obj);
      const rad = radius ?? obj.userData.radius; if (rad) W.obstacles.push({ pos: d, r: rad });
      W.keepOut.push([d, minGap * 0.6]); return obj;
    }
    return null;
  };
  W.placeAt = (obj, lat, lon, lift = 0, yaw = 0, radius) => {
    const d = latLon(lat, lon); const fwd = northTangent(d); if (yaw) turnAround(d, fwd, yaw);
    placeOnSphere(obj, d, fwd, R, lift); group.add(obj); if (radius) W.obstacles.push({ pos: d, r: radius }); return d;
  };
  // Punkt relativ zu (pos, fwd): vor/zurück (dist) und seitlich (side), Einheiten in Weltmetern
  W.at = (pos, fwd, dist = 0, side = 0) => {
    const st = { pos: pos.clone() }; const f = fwd.clone(); const dir = f.clone();
    if (dist) moveDir(st, dir, dist / R, [f]);
    if (side) { const r = new THREE.Vector3().crossVectors(f, st.pos).normalize(); moveDir(st, r, side / R, [f]); }
    return { pos: st.pos, fwd: f };
  };
  W.put = (obj, pos, fwd, dist = 0, side = 0, lift = 0, yaw = 0, radius) => {
    const a = W.at(pos, fwd, dist, side); if (yaw) turnAround(a.pos, a.fwd, yaw);
    placeOnSphere(obj, a.pos, a.fwd, R, lift); group.add(obj); if (radius) W.obstacles.push({ pos: a.pos, r: radius }); return a;
  };
  W.addInteract = (it) => { W.interacts.push(it); return it; };
  W.addTiers = (pos, tiers) => tiers.forEach((t) => W.tiers.push({ pos, r: t.r / R, h: t.h }));

  // Stufen-Inhalt
  stage.build(W);

  // Missionsorte
  era.stations.forEach((s, i) => {
    const def = (era.missions || [])[i] || {};
    const marker = S.buildSiteMarker(accent);
    const pos = sitePos[i]; const fwd = northTangent(pos);
    placeOnSphere(marker, pos, fwd, R); marker.scale.setScalar(def.kind === 'platform' ? 0.01 : 1); group.add(marker);
    if (def.kind === 'platform') marker.visible = false;
    const vis = stage.siteVisual ? stage.siteVisual(W, i, def, pos, fwd) : null;
    const site = { i, pos, marker, def, vis, done: false, hold: 0, title: s.title || def.title };
    W.sites.push(site);
    W.addInteract({ id: 'site' + i, kind: 'site', site, pos, range: 5.2, label: s.title || def.title });
  });

  // Sammelobjekte
  const col = era.collectibles; const ir = rng(era.order * 31 + 5);
  if (col) {
    const need = col.count; let tries = 0;
    while (W.items.length < need && tries++ < need * 40) {
      const d = new THREE.Vector3(ir() - 0.5, ir() - 0.5, ir() - 0.5).normalize();
      if (d.angleTo(spawn) > 2.4 || d.angleTo(spawn) < 0.25) continue;
      if (W.keepOut.some(([q, g]) => q.angleTo(d) < g * 0.8)) continue;
      if (W.obstacles.some((o) => o.pos.angleTo(d) < (o.r + 1.5) / R)) continue;
      if (W.items.some((o) => o.pos.angleTo(d) < 0.22)) continue;
      const gem = S.buildGem(accent); gem.position.copy(d).multiplyScalar(R + 1.7); group.add(gem);
      W.items.push({ id: col.id + W.items.length, obj: gem, pos: d, taken: false, ph: ir() * 6 });
    }
  }
  W.spawn = { pos: spawn.clone(), fwd: northTangent(spawn) };
  W.atmosphereColor = th.glow || accent;

  W.groundAt = (pos, h) => {
    let g = 0;
    for (const t of W.tiers) { if (pos.angleTo(t.pos) < t.r && h >= t.h - 0.55 && t.h > g) g = t.h; }
    return g;
  };
  W.update = (dt, t, playerPos) => {
    W.sites.forEach((s, i) => { S.animateMarker(s.marker, t, i); });
    W.items.forEach((it) => {
      if (it.taken) { if (it.pop > 0) { it.pop -= dt; it.obj.scale.setScalar(Math.max(0.01, it.pop * 3)); it.obj.position.addScaledVector(it.pos, dt * 6); if (it.pop <= 0) it.obj.visible = false; } return; }
      it.obj.position.copy(it.pos).multiplyScalar(R + 1.7 + Math.sin(t * 2.2 + it.ph) * 0.25);
      it.obj.userData.core.rotation.y = t * 1.8 + it.ph; it.obj.userData.wire.rotation.y = -t * 1.3;
    });
    W.tick.forEach((f) => f(dt, t));
  };
  W.dispose = () => {
    scene.remove(group);
    group.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m.map && m.map.isCanvasTexture && m.map !== S.glowTex()) m.map.dispose(); }); });
    sky.dispose();
  };
  return W;
}
