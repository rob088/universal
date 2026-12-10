// Universal V7 · Comic-2D (Canvas2D). Einstieg; der Spielcode liegt in src/v7/.
import './tech/speicher-schutz.js'; // zuerst: gesperrter Browser-Speicher legt das Spiel nicht lahm (aus v6)
import { starteV7 } from './v7/app.js';
import { starteAnmeldung } from './save/start.js';

const kit = starteV7();
// Google-Anmeldung und Cloud-Spielstand wie in v6: ohne echte Konfiguration (Platzhalter) passiert nichts
starteAnmeldung({ kit });
