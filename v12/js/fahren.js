// Gemeinsames Auto-Gameplay für Garagen und Stadt: Einsteigen, Fahren, Aussteigen, Verfolgerkamera, Tacho.
import { autoSchritt, kollidiert, auto as autoNach } from './logik.js';
import { autoModell } from './bausteine.js';
import { folgeKamera } from './steuerung.js';

export function erstelleFahrer(ctx, szene) {
  const { stand, hud, eingabe, kamera, ed } = ctx;
  const f = { wagen: null, modell: null, z: { x: 0, z: 0, winkel: 0, v: 0 }, faehrt: false };
  f.setzeWagen = (id, x, z, winkel = 0) => {
    if (f.modell) szene.remove(f.modell);
    f.wagen = autoNach(id) || autoNach('kompakt'); f.modell = autoModell(f.wagen); szene.add(f.modell);
    Object.assign(f.z, { x, z, winkel, v: 0 }); f.modell.position.set(x, 0, z); f.modell.rotation.y = winkel;
  };
  f.einsteigen = (spieler) => { f.faehrt = true; spieler.visible = false; hud.meldung('Losfahren: W Gas · S Bremse/Rückwärts · A/D lenken · Leertaste Handbremse · E aussteigen'); };
  f.aussteigen = (spieler, k) => {
    f.faehrt = false; f.z.v = 0; spieler.visible = true;
    k.x = f.z.x + Math.cos(f.z.winkel) * (f.wagen.breite / 2 + 0.8); k.z = f.z.z - Math.sin(f.z.winkel) * (f.wagen.breite / 2 + 0.8); k.y = 0; k.blick = f.z.winkel;
    hud.info(null);
  };
  f.nah = (k, r = 3) => f.modell && Math.hypot(k.x - f.z.x, k.z - f.z.z) < r;
  // hindernisse: Rechtecke; boden(x,z) -> false wenn nicht befahrbar (z. B. Wasser)
  f.update = (dt, hindernisse = [], befahrbar = null) => {
    if (!f.modell) return;
    if (f.faehrt) {
      const alt = { ...f.z };
      const gas = (eingabe.halten('w', 'ArrowUp') ? 1 : 0) - (eingabe.halten('s', 'ArrowDown') ? 1 : 0);
      const lenken = (eingabe.halten('a', 'ArrowLeft') ? 1 : 0) - (eingabe.halten('d', 'ArrowRight') ? 1 : 0);
      autoSchritt(f.z, f.wagen, { gas, lenken, bremse: eingabe.halten(' ') }, Math.min(dt, 0.05), ed.id);
      const r = f.wagen.breite * 0.6;
      if (kollidiert(f.z.x, f.z.z, r, hindernisse) || (befahrbar && !befahrbar(f.z.x, f.z.z))) { f.z.x = alt.x; f.z.z = alt.z; f.z.v *= -0.25; }
      folgeKamera(kamera, { x: f.z.x, y: 0, z: f.z.z }, f.z.winkel, dt, { abstand: 7.5 + Math.abs(f.z.v) * 0.08, hoehe: 3.2, blickHoehe: 1.2, weich: 4 });
      const kmh = Math.round(Math.abs(f.z.v) * 3.6);
      hud.info(`${f.wagen.name}\n${kmh} km/h${ed.id === 'kids' ? ' (Kids: gedrosselt)' : ''}`);
    }
    f.modell.position.set(f.z.x, 0, f.z.z); f.modell.rotation.y = f.z.winkel;
    for (const rad of f.modell.userData.raeder) rad.rotation.x += f.z.v * dt * 2.5;
  };
  return f;
}
