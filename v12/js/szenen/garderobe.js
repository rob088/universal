// Outfits anprobieren: Ankleidezimmer mit Kleiderschrank und echtem Spiegel (Render-Target, gespiegelt).
import { OUTFIT_TEILE, OUTFIT_FARBEN, blaettere, blaettereFarbe, pruefeOutfit, STANDARD_OUTFIT } from '../logik.js';
import { mat, kiste, zylinder, kugel, dielen, schild, an } from '../bausteine.js';
import { gehen, folgeKamera, naechsteAktion } from '../steuerung.js';

const TEILNAME = { oberteil: 'Oberteil', hose: 'Hose', schuhe: 'Schuhe', kopf: 'Kopf' };
const FARBFELD = { oberteil: 'farbeOben', hose: 'farbeUnten', schuhe: 'farbeSchuhe', kopf: 'farbeKopf' };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

export function erstelle(ctx) {
  const { THREE, stand, hud, eingabe, kamera, renderer } = ctx;
  const szene = new THREE.Scene(); szene.background = new THREE.Color(0x2a2030);
  szene.add(new THREE.HemisphereLight(0xfff4e8, 0x504040, 1.2));
  const spot = new THREE.SpotLight(0xffffff, 40, 20, 0.7, 0.5, 1.5); spot.position.set(0, 4.5, 2.5); spot.target.position.set(0, 1, 0); spot.castShadow = true; szene.add(spot, spot.target);
  const B = 8, T = 7, H = 3.2;
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(B, T), new THREE.MeshStandardMaterial({ map: dielen([2, 2]) })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; szene.add(boden);
  const wandMat = mat(0xe8d8e8);
  const waende = [];
  const w = (x, z, b, t) => { const m = kiste(b, H, t, wandMat); m.position.set(x, H / 2, z); szene.add(m); waende.push({ x, z, b, t }); };
  w(0, -T / 2, B, 0.2); w(-B / 2, 0, 0.2, T); w(B / 2, 0, 0.2, T);
  const teppich = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), mat(0xf07cae)); teppich.rotation.x = -Math.PI / 2; teppich.position.set(0, 0.01, -0.8); szene.add(teppich);

  // Spiegel an der Rückwand
  const SB = 2.6, SH = 2.6;
  const ziel = new THREE.WebGLRenderTarget(512, 512, { colorSpace: THREE.SRGBColorSpace });
  const spiegelKamera = new THREE.PerspectiveCamera(70, SB / SH, 0.1, 30);
  const spiegelMat = new THREE.MeshBasicMaterial({ map: ziel.texture }); ziel.texture.wrapS = THREE.RepeatWrapping; ziel.texture.repeat.x = -1;
  const spiegel = new THREE.Mesh(new THREE.PlaneGeometry(SB, SH), spiegelMat); spiegel.position.set(0, 1.55, -T / 2 + 0.13); szene.add(spiegel);
  const rahmen = kiste(SB + 0.25, SH + 0.25, 0.06, mat(0xc9a75a, { metalness: 0.7, roughness: 0.3 })); rahmen.position.set(0, 1.55, -T / 2 + 0.1); szene.add(rahmen);
  const sSchild = schild('Spiegel'); sSchild.position.set(0, 3.1, -T / 2 + 0.3); szene.add(sSchild);

  // Kleiderschrank links (offen, mit hängenden Teilen)
  const schrank = new THREE.Group(); an(schrank, -B / 2 + 0.5, 0, -0.5, Math.PI / 2); szene.add(schrank);
  schrank.add(an(kiste(3, 2.6, 0.1, mat(0x8a5a33)), 0, 1.3, -0.4), an(kiste(0.1, 2.6, 0.9, mat(0x8a5a33)), -1.5, 1.3, 0), an(kiste(0.1, 2.6, 0.9, mat(0x8a5a33)), 1.5, 1.3, 0), an(kiste(3, 0.1, 0.9, mat(0x8a5a33)), 0, 2.6, 0));
  schrank.add(an(zylinder(0.025, 0.025, 2.9, mat(0xcccccc), 8), 0, 2.3, 0)); schrank.children.at(-1).rotation.z = Math.PI / 2;
  OUTFIT_FARBEN.forEach((f, i) => { const kl = kiste(0.08, 0.9, 0.6, mat(f)); kl.position.set(-1.3 + i * 0.28, 1.8, 0); schrank.add(kl); });
  for (let i = 0; i < 5; i++) schrank.add(an(kiste(0.3, 0.12, 0.35, mat(OUTFIT_FARBEN[(i * 3) % 10])), -1 + i * 0.5, 0.3, 0.1));
  waende.push({ x: -B / 2 + 0.5, z: -0.5, b: 1, t: 3.1 });
  // Hocker + Hutständer rechts
  const staender = new THREE.Group(); an(staender, B / 2 - 0.8, 0, -1.8); szene.add(staender);
  staender.add(an(zylinder(0.04, 0.04, 1.8, mat(0x6b4426), 8), 0, 0.9, 0), an(zylinder(0.3, 0.3, 0.05, mat(0x6b4426), 16), 0, 0.03, 0));
  staender.add(an(zylinder(0.22, 0.22, 0.1, mat(0xd9473b), 16), 0, 1.85, 0), an(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 12), mat(0x3a7bd5)), 0.25, 1.5, 0));
  const tSchild = schild('Zum Haus'); tSchild.position.set(B / 2 - 0.3, 2.6, 2.2); szene.add(tSchild);

  const spieler = ctx.figur.erstelleFigur(ctx); szene.add(spieler);
  const k = { x: 0, y: 0, z: -0.8, vy: 0, amBoden: true, blick: Math.PI };
  const plattformen = [{ x: 0, z: 0, b: 30, t: 30, oben: 0 }];
  let probe = { ...stand.outfit }, panelOffen = false, drehen = false;
  const anwenden = () => { stand.outfit = pruefeOutfit(probe); spieler.userData.neuBauen(); };

  function panel() {
    panelOffen = true;
    const zeile = (teil) => { const t = OUTFIT_TEILE[teil].find((x) => x.id === probe[teil]); const f = probe[FARBFELD[teil]];
      return `<div class="zeile"><button data-t="${teil}" data-s="-1">◀</button><span>${TEILNAME[teil]}: <b>${t ? t.name : ''}</b></span><button data-t="${teil}" data-s="1">▶</button>
        <button data-f="${teil}" title="Farbe wechseln" style="width:38px;background:${hex(f)}">&nbsp;</button></div>`; };
    const p = hud.panel(`<h2>Outfits anprobieren</h2>${Object.keys(OUTFIT_TEILE).map(zeile).join('')}
      <div class="knoepfe"><button data-zufall>Zufall</button><button data-drehen>${drehen ? 'Drehen aus' : 'Drehen'}</button><button data-reset>Zurücksetzen</button></div>
      <div class="knoepfe"><button data-ok style="border-color:var(--gold)">Anziehen</button><button data-zu>Schließen</button></div>
      <p style="color:var(--txt2);margin:8px 0 0">Schau in den Spiegel. „Anziehen“ speichert das Outfit für alle Orte.</p>`);
    p.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { probe = blaettere(probe, b.dataset.t, +b.dataset.s); anwenden(); panel(); }));
    p.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { probe = blaettereFarbe(probe, FARBFELD[b.dataset.f], 1); anwenden(); panel(); }));
    p.querySelector('[data-zufall]').addEventListener('click', () => { for (const t of Object.keys(OUTFIT_TEILE)) { probe = blaettere(probe, t, Math.floor(Math.random() * 4)); probe = blaettereFarbe(probe, FARBFELD[t], Math.floor(Math.random() * 10)); } anwenden(); panel(); });
    p.querySelector('[data-drehen]').addEventListener('click', () => { drehen = !drehen; panel(); });
    p.querySelector('[data-reset]').addEventListener('click', () => { probe = { ...STANDARD_OUTFIT }; anwenden(); panel(); });
    p.querySelector('[data-ok]').addEventListener('click', () => { anwenden(); ctx.speichern(); hud.meldung('Outfit gespeichert!'); });
    p.querySelector('[data-zu]').addEventListener('click', () => { panelOffen = false; drehen = false; hud.panel(null); });
  }
  const aktionen = [
    { x: 0, z: -1.6, r: 1.8, text: 'Outfits anprobieren', tun: panel },
    { x: B / 2 - 0.6, z: 2.2, r: 1.5, text: 'Zum Haus', tun: () => ctx.wechsel('haus', 'garderobe') },
  ];
  return {
    szene, hilfe: 'Vor den Spiegel stellen · E Outfits anprobieren · ◀ ▶ Teile wechseln · Farbfeld = Farbe',
    betreten() { kamera.fov = 55; kamera.updateProjectionMatrix(); k.x = 0; k.z = -0.8; k.blick = Math.PI; probe = { ...stand.outfit }; spieler.userData.neuBauen(); folgeKamera(kamera, k, k.blick, 0, { abstand: 3.6, hoehe: 1.6, blickHoehe: 1.2 }); panel(); },
    verlassen() { stand.outfit = pruefeOutfit(stand.outfit); spieler.userData.neuBauen(); },
    update(dt, t) {
      if (drehen) { k.blick += dt * 1.2; k.zustand = 'stehen'; } else gehen(k, eingabe, dt, plattformen, { waende, grenze: 6 });
      spieler.position.set(k.x, k.y, k.z); spieler.rotation.y = k.blick; spieler.userData.animiere(k.zustand, t);
      folgeKamera(kamera, k, drehen ? Math.PI : k.blick, dt, { abstand: 3.6, hoehe: 1.6, blickHoehe: 1.2 });
      // Spiegelbild rendern: Kamera an der Spiegelfläche, schaut in den Raum
      spiegelKamera.position.set(kamera.position.x * 0.3, 1.55, spiegel.position.z + 0.05);
      spiegelKamera.lookAt(spiegelKamera.position.x, 1.3, spiegel.position.z + 5);
      spiegel.visible = false; renderer.setRenderTarget(ziel); renderer.render(szene, spiegelKamera); renderer.setRenderTarget(null); spiegel.visible = true;
      const a = naechsteAktion(aktionen, k); hud.aktion(!panelOffen && a ? a.text : null);
      if (a && eingabe.gedrueckt('e', 'Enter')) a.tun();
    },
  };
}
