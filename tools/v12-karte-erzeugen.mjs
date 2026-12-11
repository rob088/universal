// Erzeugt die Platzhalter-Karte "Heidelberg" für V12 komplett im Code (schematisch, KEINE externen Kartendaten).
// Aufruf: node tools/v12-karte-erzeugen.mjs > v12/karten/heidelberg-platzhalter.json
let s = 12; const zufall = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const strassen = [
  { name: 'Hauptstraße', von: [-170, 10], bis: [130, 10], breite: 9 },
  { name: 'Uferstraße', von: [-200, -14], bis: [200, -14], breite: 10 },
  { name: 'Südliche Gasse', von: [-170, 38], bis: [110, 38], breite: 7 },
  { name: 'Alte Brücke', von: [20, -14], bis: [20, -52], breite: 7 },
  { name: 'Westbrücke', von: [-120, -14], bis: [-120, -52], breite: 10 },
  { name: 'Nordufer', von: [-200, -52], bis: [200, -52], breite: 9 },
  { name: 'Nordallee', von: [-200, -95], bis: [200, -95], breite: 8 },
  { name: 'Burgweg', von: [60, 38], bis: [85, 70], breite: 6 },
];
for (let x = -150; x <= 110; x += 32) strassen.push({ name: '', von: [x, -14], bis: [x, 38], breite: 6 });
for (let x = -180; x <= 180; x += 45) strassen.push({ name: '', von: [x, -52], bis: [x, -140], breite: 7 });
const wasser = [{ name: 'Neckar', x: 0, z: -33, b: 420, t: 30 }];
const gruen = [{ name: 'Burggarten', x: 90, z: 85, b: 70, t: 40 }, { name: 'Neckarwiese', x: -60, z: -60, b: 90, t: 6 }, { name: 'Philosophenhang', x: 30, z: -160, b: 300, t: 30 }];
const frei = (x, z, b, t) => {
  for (const st of strassen) {
    const minx = Math.min(st.von[0], st.bis[0]) - st.breite / 2 - 1, maxx = Math.max(st.von[0], st.bis[0]) + st.breite / 2 + 1;
    const minz = Math.min(st.von[1], st.bis[1]) - st.breite / 2 - 1, maxz = Math.max(st.von[1], st.bis[1]) + st.breite / 2 + 1;
    if (x + b / 2 > minx && x - b / 2 < maxx && z + t / 2 > minz && z - t / 2 < maxz) return false;
  }
  for (const w of [...wasser, ...gruen, { x: 15, z: 24, b: 26, t: 22 }, { x: -150, z: 10, b: 30, t: 30 }]) if (Math.abs(x - w.x) < (b + w.b) / 2 && Math.abs(z - w.z) < (t + w.t) / 2) return false;
  return true;
};
const farben = [0xe9d8b4, 0xd8b48a, 0xc98f6b, 0xf1e6cf, 0xb9826b, 0xe3c79b, 0xcfa98a];
const gebaeude = [];
const flaeche = (x0, x1, z0, z1, hMin, hMax) => {
  for (let x = x0; x < x1; x += 9) for (let z = z0; z < z1; z += 9) {
    const b = 6 + zufall() * 3, t = 6 + zufall() * 3, gx = x + zufall() * 2, gz = z + zufall() * 2;
    if (zufall() < 0.12 || !frei(gx, gz, b, t)) continue;
    gebaeude.push({ x: +gx.toFixed(1), z: +gz.toFixed(1), b: +b.toFixed(1), t: +t.toFixed(1), h: +(hMin + zufall() * (hMax - hMin)).toFixed(1), farbe: farben[Math.floor(zufall() * farben.length)], dach: zufall() < 0.75 ? 'spitz' : 'flach' });
  }
};
flaeche(-165, 120, -10, 60, 7, 14);   // Altstadt (südlich vom Fluss)
flaeche(-190, 190, -140, -56, 6, 18); // Nordufer
flaeche(-200, -160, -10, 60, 10, 22); // Westen
const wahrzeichen = [
  { typ: 'burg', name: 'Schloss (Platzhalter)', x: 90, z: 88, drehung: 0, hoehe: 14 },
  { typ: 'bruecke', name: 'Alte Brücke (Platzhalter)', x: 20, z: -33, drehung: 0, laenge: 40 },
  { typ: 'bruecke', name: 'Westbrücke (Platzhalter)', x: -120, z: -33, drehung: 0, laenge: 40 },
  { typ: 'kirche', name: 'Kirche am Markt (Platzhalter)', x: 15, z: 20 },
  { typ: 'platz', name: 'Marktplatz', x: 15, z: 28 },
  { typ: 'platz', name: 'Westplatz', x: -150, z: 10 },
  { typ: 'turm', name: 'Brückentor', x: 20, z: -12 },
];
const karte = { format: 'universal-karte', version: 1, name: 'Heidelberg (Platzhalter, schematisch, im Code gezeichnet)', hinweis: 'Keine echten Kartendaten. Austauschbar über ?karte=./karten/<datei>.json im selben Format.', groesse: [440, 360], spawn: [-140, 10], strassen, wasser, gruen, gebaeude, wahrzeichen };
process.stdout.write(JSON.stringify(karte));
