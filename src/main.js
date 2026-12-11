// Universal V11 · Weltraum-Abenteuer (Canvas2D). Einstieg; der V11-Code liegt in src/v11/.
// Die V9-Basis (src/v7, src/v8, src/v9) bleibt im Bündel und startet mit ?v=9 wie bisher.
import './tech/speicher-schutz.js'; // zuerst: gesperrter Browser-Speicher legt das Spiel nicht lahm (aus v6)
import { starteV7 } from './v7/app.js';
import { starteAnmeldung } from './save/start.js';
import { starteV11 } from './v11/app.js';

const alt = new URLSearchParams(location.search).get('v') === '9';
const banner = document.getElementById('banner');
if (alt) {
  const kit = starteV7();
  // Google-Anmeldung und Cloud-Spielstand wie in v6: ohne echte Konfiguration (Platzhalter) passiert nichts
  starteAnmeldung({ kit });
} else {
  if (banner) banner.textContent = 'Prototyp V11';
  starteV11();
  const lade = document.getElementById('loading'); if (lade) lade.classList.add('gone');
}
