// V4 · HUD-Feinschliff: einheitliches dunkles Glas mit Goldakzent (--lead #c9a75a) für Banner, Anzeigen, Knöpfe und Karte.
// Nur Farben, Rahmen, Schatten und Schrift; Größen und Positionen der Elemente bleiben wie in V3.2 (kein Layout-Eingriff).
const CSS = `
#banner{font-size:11px;letter-spacing:.2em;font-weight:600;color:#d9d3c0;background:linear-gradient(180deg,rgba(6,8,16,.9),rgba(10,12,22,.72));
 border-bottom:0;box-shadow:0 1px 0 rgba(201,167,90,.55),0 6px 18px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.uvt-glass{background:rgba(12,14,20,.74);border-color:rgba(201,167,90,.26);box-shadow:0 8px 24px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.05)}
.uvt-root button.uvt-glass:hover,.uvt-root button.uvt-glass:focus-visible{border-color:#c9a75a;outline:none}
.uvt-mini{box-shadow:0 0 0 2px rgba(201,167,90,.75),0 6px 18px rgba(0,0,0,.5)}
.uvt-toast{border-color:rgba(201,167,90,.5);letter-spacing:.01em}
.uvt-prompt{border-color:rgba(201,167,90,.5)}
.uvt-kbd{border-color:#c9a75a;color:#f3e6c0}
.uvt-keys{color:#c9ccd4}
.uvt-wp{color:#e8dcb8}
.uvt-map{background:rgba(6,8,14,.92)}
.uvt-maphead h2{color:#f3e6c0;font-weight:600;letter-spacing:.14em;text-transform:uppercase;font-size:16px}
.uvt-opts button[aria-pressed=true]{background:#c9a75a;color:#17130a;border-color:#c9a75a}
.uvt-acts .uvt-help{min-width:44px;width:44px;height:44px;border-radius:22px}
.uvt-acts .uvt-int.ready{border-color:#c9a75a;background:rgba(78,62,24,.88)}
`;
export function applyHudStyle() {
  if (document.getElementById('v4-hud-css')) return;
  const st = document.createElement('style'); st.id = 'v4-hud-css'; st.textContent = CSS; document.head.appendChild(st);
}
