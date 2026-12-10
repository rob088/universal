// V4 · Figurwahl (Desktop zuerst, Tastatur + Maus, Handy bleibt bedienbar) und Schmuck der Figuren.
// Ersetzt die alte Auswahl in index.html (Element #select bleibt, der Inhalt kommt von hier). Keine externen Schriften, kein CDN.
// Speicher: universal-character-1 (alter Schlüssel universal-v2-figur wird nur gelesen); Begleiter: universal-companions-1.
import * as THREE from 'three';
import { FIGURES, STYLES } from '../js/chars.js';
import { CANON, savedFigure, saveFigure, companionPrefs, saveCompanionPrefs } from './figure-ids.js';
import { TEXTS } from './character-texts.js';
import { createVorschau } from '../v6/vorschau.js';
import FIGUREN from '../v6/figuren.json' with { type: 'json' };

// V6: Element-Zeichen (eigene Zeichnung) für die Karten
const EL_ICON = {
  erde: '<path d="M2 15 L8 6 L11 10 L13 8 L18 15Z" fill="#b08a4a"/>',
  wasser: '<path d="M10 2 C10 2 4 9 4 12.5 A6 6 0 0 0 16 12.5 C16 9 10 2 10 2Z" fill="#4aa6e0"/>',
  feuer: '<path d="M10 2 C12 6 16 8 15 13 A5 5 0 0 1 5 13 C5 10 7 9 7 6 C8.5 8 9.5 8 10 2Z" fill="#ff7a2a"/>',
  luft: '<path d="M2 8 H12 A3 3 0 1 0 9 5 M2 12 H15 A3 3 0 1 1 12 15" fill="none" stroke="#d8f0f0" stroke-width="2" stroke-linecap="round"/>',
};
const elIcons = (id) => { const F = FIGUREN.figuren[id] || { elemente: [] }; return `<span class="sel-els" aria-label="Elemente: ${F.elemente.map((e) => FIGUREN.elemente[e].name).join(', ')}">${F.elemente.map((e) => `<svg viewBox="0 0 20 18" title="${FIGUREN.elemente[e].name}">${EL_ICON[e]}</svg>`).join('')}</span>`; };
const rolleVon = (id) => ((FIGUREN.figuren[id] || {}).rolle || '');
import { mergeSkinned, mergeStatic } from '../js/bake.js';

// Figurdaten (Körper/Frisur/Ausrüstung aus den vorhandenen CC0-Teilen, siehe THIRD-PARTY.txt)
const DEFS = {
  magiceric: { style: 'kutte', figure: { sex: 'm', hair: ['hair_beard'], brows: 'eyebrows_regular', weapon: 'staff' } },
  christine: { style: 'feenkleid', figure: { sex: 'f', hair: ['hair_long'], brows: 'eyebrows_female', weapon: 'staff', wings: true } },
  // Doris: warme Begleiterin, fließendes Wandergewand in Terrakotta, aufgesteckte Haare, keine Waffe
  doris: { style: 'dorisgewand', figure: { sex: 'f', hair: ['hair_buns'], brows: 'eyebrows_female', weapon: null, hairColor: '#8a4a2a' } },
  // Siva: moderner Geschäftsmann, schwarzes Hemd, schwarze Hose, gepflegtes kurzes Haar, keine Waffe
  siva: { style: 'sivahemd', figure: { sex: 'm', hair: ['hair_simpleparted'], brows: 'eyebrows_regular', weapon: null, hairColor: '#1c1814' } },
  // Simon: Freund des Wassers, vorhandene Wanderkleidung in Blau (vorhandene CC0-Teile), keine Waffe
  // Maya (V6): fröhliches Mädchen im Kleid, etwas kleiner; Quaternius-Körper mit Kleid (female_peasant), lange Haare, keine Waffe
  maya: { style: 'mayakleid', figure: { sex: 'f', hair: ['hair_long'], brows: 'eyebrows_female', weapon: null, hairColor: '#5a3220', scale: 0.84 } },
  simon: { style: 'simonblau', figure: { sex: 'm', hair: ['hair_simpleparted'], brows: 'eyebrows_regular', weapon: null, hairColor: '#3a2a1c' } },
};
for (const [id, d] of Object.entries(DEFS)) if (!FIGURES[id]) FIGURES[id] = d.figure;
if (!STYLES.feenkleid) STYLES.feenkleid = { ...STYLES.heilerin, name: 'Feenkleid', hood: false };
if (!STYLES.dorisgewand) STYLES.dorisgewand = { ...STYLES.haendler, name: 'Fließendes Gewand', hood: false, tint: '#f2a679' };
if (!STYLES.sivahemd) STYLES.sivahemd = { ...STYLES.robe, name: 'Schwarzes Businesshemd mit schwarzer Hose', hood: false, tint: '#2a2a30' };
if (!STYLES.mayakleid) STYLES.mayakleid = { ...STYLES.haendler, name: 'Leichtes Kleid', hood: false, tint: '#f3a6c0' };
if (!STYLES.simonblau) STYLES.simonblau = { ...STYLES.robe, name: 'Blaue Wanderkleidung', hood: false, tint: '#4f86b8' };
/** Standard-Kleidung der neuen Figuren (für setHero), sonst null. */
export const styleFor = (fig) => (DEFS[fig] ? DEFS[fig].style : null);

const CSS = `
#select{--gold:#c9a75a;z-index:46;background:radial-gradient(ellipse at 50% 20%,rgba(36,52,74,.55),rgba(4,6,12,.86));-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
#select .sel-box{width:min(1320px,100%);max-height:100%;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:28px 30px 22px;border-radius:20px;color:#eef0f4;
 background:linear-gradient(180deg,rgba(22,26,36,.82),rgba(10,12,18,.9));border:1px solid rgba(201,167,90,.32);box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06)}
#select .sel-head{text-align:center;margin-bottom:20px}
#select .sel-kicker{display:inline-block;font-size:12px;letter-spacing:.34em;text-transform:uppercase;color:var(--gold)}
#select h1{margin:6px 0 6px;font-size:30px;font-weight:600;letter-spacing:.01em}
#select .sel-lead{margin:0;color:#b7bcc8;font-size:14px}
#select .sel-cards{display:grid;grid-template-columns:repeat(var(--sel-n,6),1fr);gap:14px}
#select .sel-card{position:relative;display:flex;flex-direction:column;padding:0;overflow:hidden;text-align:left;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#c8ccd6;font:inherit;cursor:pointer;
 transition:border-color .18s,transform .18s,box-shadow .18s,background .18s}
#select .sel-card:hover,#select .sel-card:focus-visible,#select .sel-card.hl{border-color:var(--gold);transform:translateY(-4px);background:rgba(201,167,90,.07);box-shadow:0 14px 34px rgba(0,0,0,.45),0 0 0 1px rgba(201,167,90,.55);outline:none}
#select .sel-card[aria-checked="true"]::after{content:"Aktuell";position:absolute;top:10px;right:10px;padding:3px 10px;border-radius:999px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#1a1608;background:var(--gold)}
#select .sel-art{display:block;aspect-ratio:4/5;background:#0b0f16;border-bottom:1px solid rgba(255,255,255,.08)}
#select .sel-art svg{display:block;width:100%;height:100%}
#select .sel-meta{display:flex;flex-direction:column;gap:3px;padding:14px 16px 16px}
#select .sel-role{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
#select .sel-card h3{margin:0;font-size:21px;font-weight:600;color:#fff}
#select .sel-text{font-size:14px;line-height:1.35;color:#c8ccd6}
#select .sel-gear{margin-top:4px;font-size:12px;color:#8e95a5}
#select .sel-els{display:flex;gap:4px;margin-top:4px}#select .sel-els svg{width:18px;height:16px}
#select .sel-vorschau{display:flex;gap:16px;align-items:center;margin-top:16px;padding:12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(201,167,90,.3)}
#select .sel-vorschau[hidden]{display:none}#select .sel-vorschau-box{flex:0 0 200px;height:240px;position:relative}#select .sel-vorschau-cv{width:100%;height:100%;display:block}
#select .sel-vorschau-meta h3{margin:0 0 6px;font-size:22px;color:#fff}#select .sel-vorschau-text{margin:0 0 12px;color:#c8ccd6;font-size:14px}
#select .sel-start{min-height:44px;padding:10px 22px;border-radius:999px;border:1px solid var(--gold);background:var(--gold);color:#1a1608;font:inherit;font-weight:700;font-size:15px;cursor:pointer}
@media (max-width:820px){#select .sel-vorschau{flex-direction:column}#select .sel-vorschau-box{flex:none;width:100%;height:200px}}
#select .sel-opts{display:flex;flex-wrap:wrap;gap:16px;align-items:center;margin-top:18px;padding:12px 16px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);font-size:14px;color:#c8ccd6}
#select .sel-opts[hidden]{display:none}
#select .sel-opts label{display:flex;gap:10px;align-items:center;cursor:pointer;min-height:44px}
#select .sel-opts input{accent-color:var(--gold);width:22px;height:22px}
#select .sel-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;font-size:13px;color:#8e95a5}
#select .sel-close{min-height:44px;padding:10px 22px;border-radius:999px;border:1px solid rgba(201,167,90,.6);background:rgba(201,167,90,.14);color:#f3e6c0;font:inherit;font-size:14px;cursor:pointer}
#select .sel-close[hidden]{display:none}
#select .sel-close:hover,#select .sel-close:focus-visible{background:rgba(201,167,90,.3);outline:none}
@media (max-width:1000px) and (min-width:821px){#select .sel-cards{grid-template-columns:repeat(3,1fr)}}
@media (max-width:820px){
 #select .sel-box{padding:16px 14px 14px}
 #select h1{font-size:22px}#select .sel-head{margin-bottom:12px}
 #select .sel-cards{grid-template-columns:1fr;gap:10px}
 #select .sel-card{flex-direction:row;align-items:stretch}
 #select .sel-card:hover,#select .sel-card.hl{transform:none}
 #select .sel-art{flex:0 0 31%;aspect-ratio:auto;min-height:112px;border-bottom:0;border-right:1px solid rgba(255,255,255,.08)}
 #select .sel-art svg{height:100%}
 #select .sel-meta{padding:10px 12px;justify-content:center}
 #select .sel-card h3{font-size:18px}#select .sel-text{font-size:13px}
 #select .sel-card[aria-checked="true"]::after{top:8px;right:8px;font-size:10px;padding:2px 8px}
 #select .sel-foot .sel-hint{display:none}#select .sel-foot{justify-content:center}
}
@media (max-height:560px) and (min-width:821px){#select .sel-art{aspect-ratio:16/9}#select h1{font-size:24px}}
@media (max-height:520px){
 #select .sel-box{padding:10px 14px}#select .sel-head{margin-bottom:8px}#select .sel-kicker,#select .sel-lead,#select .sel-hint{display:none}#select h1{font-size:18px;margin:0}
 #select .sel-card{flex-direction:row;align-items:stretch}#select .sel-card:hover,#select .sel-card.hl{transform:none}
 #select .sel-art{flex:0 0 36%;aspect-ratio:auto;min-height:0;border-bottom:0;border-right:1px solid rgba(255,255,255,.08)}#select .sel-art svg{height:100%}
 #select .sel-meta{padding:8px 10px;justify-content:center;gap:2px}#select .sel-card h3{font-size:15px}#select .sel-text{font-size:12px}#select .sel-gear{display:none}
 #select .sel-card[aria-checked="true"]::after{top:6px;right:6px;font-size:9px;padding:1px 7px}#select .sel-foot{margin-top:8px;justify-content:center}#select .sel-opts{margin-top:8px;padding:4px 12px}
}
@media (max-height:520px) and (min-width:560px){#select .sel-cards{grid-template-columns:repeat(var(--sel-n,6),1fr);gap:8px}#select .sel-card{flex-direction:column}#select .sel-art{flex:none;height:96px;border-right:0;border-bottom:1px solid rgba(255,255,255,.08)}#select .sel-text,#select .sel-role{display:none}#select .sel-meta{padding:6px 8px;align-items:center}}
.uvt-acts .v4-btn{min-width:44px;height:44px;border-radius:20px;padding:0 12px;font-size:12px}
.uvt-acts .v4-btn.on{border-color:var(--lead,#c9a75a);background:rgba(80,62,20,.85)}
.v4-acts{gap:6px!important}
`;

// Vorschaubilder (eigene Zeichnung, SVG, ohne externe Dateien)
const sky = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="240" height="300" fill="url(#${id})"/>`;
const ART = {
  robinhood: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4a', '#1d3a2c', '#0a1410')}
<circle cx="190" cy="52" r="22" fill="#e9e2c0" opacity=".16"/><circle cx="190" cy="52" r="9" fill="#efe9cc" opacity=".6"/>
<g fill="#0f2419"><path d="M10 250 L34 120 L58 250Z"/><path d="M44 250 L70 90 L96 250Z"/><path d="M150 250 L176 110 L202 250Z"/><path d="M186 250 L212 140 L238 250Z"/></g>
<path d="M0 262 Q70 236 130 258 T240 250 L240 300 L0 300Z" fill="#0b160f"/>
<path d="M170 64 Q222 148 170 234" fill="none" stroke="#a97f45" stroke-width="5" stroke-linecap="round"/><path d="M170 64 L170 234" stroke="#e8dcc0" stroke-width="1.2"/>
<rect x="84" y="112" width="12" height="62" rx="4" fill="#5a3a22" transform="rotate(-22 90 140)"/><g stroke="#d8cfa8" stroke-width="2"><path d="M80 112 l-6 -12"/><path d="M86 108 l-3 -14"/><path d="M92 107 l0 -14"/></g>
<path d="M120 126 Q78 132 66 230 Q66 266 120 270 Q174 266 174 230 Q162 132 120 126Z" fill="#2f5d3a"/><path d="M120 126 Q96 150 100 270 L120 270Z" fill="#244a2e"/>
<path d="M82 214 Q120 226 160 214" fill="none" stroke="#c9a75a" stroke-width="3"/><rect x="113" y="208" width="14" height="14" rx="3" fill="#c9a75a"/>
<path d="M120 54 Q92 76 94 112 Q100 134 120 136 Q140 134 146 112 Q148 76 120 54Z" fill="#2f5d3a"/><path d="M120 54 Q104 78 106 112 Q110 130 120 134 Z" fill="#244a2e"/>
<ellipse cx="120" cy="108" rx="16" ry="19" fill="#0a0f0c"/><path d="M107 114 Q120 140 133 114 Q120 122 107 114Z" fill="#c99f7a"/><circle cx="114" cy="106" r="1.8" fill="#c9a75a"/><circle cx="126" cy="106" r="1.8" fill="#c9a75a"/></svg>`,
  magiceric: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4b', '#19324d', '#080f18')}
<g fill="#fff" opacity=".7"><circle cx="40" cy="40" r="1.3"/><circle cx="90" cy="24" r="1"/><circle cx="196" cy="34" r="1.4"/><circle cx="150" cy="60" r="1"/><circle cx="214" cy="90" r="1"/><circle cx="26" cy="96" r="1"/></g>
<path d="M0 238 L44 170 L78 214 L122 150 L168 210 L206 172 L240 214 L240 300 L0 300Z" fill="#101f31"/><path d="M122 150 L106 172 L122 166 L136 176Z M44 170 L34 186 L46 182 L54 190Z" fill="#cfe2f0" opacity=".75"/>
<path d="M0 262 Q80 244 140 262 T240 256 L240 300 L0 300Z" fill="#0a131e"/>
<line x1="184" y1="86" x2="184" y2="268" stroke="#5a4634" stroke-width="5" stroke-linecap="round"/><circle cx="184" cy="70" r="26" fill="#8fe0ff" opacity=".18"/><circle cx="184" cy="70" r="14" fill="#8fe0ff" opacity=".28"/><polygon points="184,52 194,68 184,88 174,68" fill="#bff0ff"/>
<g fill="#bff0ff"><circle cx="212" cy="104" r="2.6"/><circle cx="160" cy="46" r="2"/><circle cx="206" cy="48" r="1.8"/></g>
<path d="M120 124 Q76 134 64 236 Q64 270 120 274 Q176 270 176 236 Q164 134 120 124Z" fill="#1c1c27"/><path d="M120 124 Q96 150 100 274 L120 274Z" fill="#15151e"/><path d="M84 218 Q120 230 158 218" fill="none" stroke="#c9a75a" stroke-width="3"/>
<path d="M120 52 Q90 74 92 112 Q98 136 120 138 Q142 136 148 112 Q150 74 120 52Z" fill="#1c1c27"/><ellipse cx="120" cy="108" rx="17" ry="20" fill="#d9b48f"/>
<path d="M103 112 Q104 142 120 148 Q136 142 137 112 Q130 126 120 126 Q110 126 103 112Z" fill="#cfd3da"/><path d="M104 98 Q120 88 136 98 L136 94 Q120 82 104 94Z" fill="#cfd3da"/>
<circle cx="113" cy="104" r="1.8" fill="#12202c"/><circle cx="127" cy="104" r="1.8" fill="#12202c"/></svg>`,
  doris: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4d', '#f3b27a', '#5a2c3a')}
<circle cx="188" cy="76" r="30" fill="#ffe4a8" opacity=".5"/><circle cx="188" cy="76" r="14" fill="#fff3cf"/>
<path d="M0 232 Q70 206 130 226 T240 214 L240 300 L0 300Z" fill="#6a3a3a"/><path d="M0 262 Q80 244 150 260 T240 252 L240 300 L0 300Z" fill="#4a2230"/>
<g stroke="#e8d098" stroke-width="3" fill="none" stroke-linecap="round"><path d="M44 280 Q40 200 62 130"/></g><g fill="#a9b25c"><ellipse cx="52" cy="190" rx="9" ry="4" transform="rotate(-30 52 190)"/><ellipse cx="60" cy="160" rx="9" ry="4" transform="rotate(25 60 160)"/><ellipse cx="46" cy="222" rx="9" ry="4" transform="rotate(-20 46 222)"/><ellipse cx="64" cy="134" rx="8" ry="3.5" transform="rotate(20 64 134)"/></g>
<path d="M120 130 Q70 142 54 250 Q54 282 120 284 Q186 282 186 250 Q170 142 120 130Z" fill="#e98a5c"/><path d="M120 130 Q98 160 100 284 L120 284Z" fill="#d4733f"/><path d="M82 212 Q120 228 164 210" fill="none" stroke="#f4d28a" stroke-width="3"/>
<path d="M62 170 Q40 200 52 240 Q70 214 82 180Z" fill="#f2a679" opacity=".8"/>
<path d="M120 60 Q90 70 90 116 Q92 140 120 140 Q148 140 150 116 Q150 70 120 60Z" fill="#8a4a2a"/><circle cx="120" cy="52" r="15" fill="#8a4a2a"/><circle cx="120" cy="52" r="7" fill="#6e381e"/>
<ellipse cx="120" cy="108" rx="16" ry="19" fill="#f0c8a8"/><path d="M104 96 Q120 80 136 96 Q132 86 120 84 Q108 86 104 96Z" fill="#8a4a2a"/>
<circle cx="114" cy="106" r="1.8" fill="#3a2a22"/><circle cx="126" cy="106" r="1.8" fill="#3a2a22"/><path d="M114 117 Q120 123 126 117" fill="none" stroke="#b4604e" stroke-width="1.6"/></svg>`,
  christine: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4c', '#3a2f68', '#130e2a')}
<g fill="#fff" opacity=".8"><circle cx="34" cy="46" r="1.4"/><circle cx="84" cy="26" r="1"/><circle cx="198" cy="40" r="1.5"/><circle cx="156" cy="70" r="1"/><circle cx="218" cy="110" r="1.2"/><circle cx="22" cy="120" r="1"/></g>
<path d="M0 252 Q60 226 120 246 T240 238 L240 300 L0 300Z" fill="#17113a"/><path d="M0 272 Q90 254 160 272 T240 268 L240 300 L0 300Z" fill="#0f0a28"/>
<path d="M114 132 Q36 56 34 160 Q40 216 114 188Z" fill="#e8e0ff" opacity=".62"/><path d="M126 132 Q204 56 206 160 Q200 216 126 188Z" fill="#e8e0ff" opacity=".62"/>
<path d="M114 140 Q58 102 52 160 Q58 190 114 176Z" fill="#fff" opacity=".35"/><path d="M126 140 Q182 102 188 160 Q182 190 126 176Z" fill="#fff" opacity=".35"/>
<line x1="52" y1="270" x2="52" y2="116" stroke="#d0c0a0" stroke-width="4" stroke-linecap="round"/><circle cx="52" cy="104" r="26" fill="#ffe9a8" opacity=".2"/><circle cx="52" cy="104" r="9" fill="#fff2c0"/>
<path d="M120 132 Q88 142 80 240 Q80 272 120 276 Q160 272 160 240 Q152 142 120 132Z" fill="#d9c8ff"/><path d="M120 132 Q104 156 106 276 L120 276Z" fill="#c4afee"/><path d="M92 206 Q120 218 150 206" fill="none" stroke="#c9a75a" stroke-width="3"/>
<path d="M120 60 Q86 74 88 128 Q90 156 104 160 L104 112 L136 112 L136 160 Q150 156 152 128 Q154 74 120 60Z" fill="#6a4a30"/><ellipse cx="120" cy="108" rx="16" ry="19" fill="#f0d0b8"/>
<path d="M104 96 Q120 78 136 96 Q120 90 104 96Z" fill="#6a4a30"/><circle cx="114" cy="106" r="1.8" fill="#3a2a22"/><circle cx="126" cy="106" r="1.8" fill="#3a2a22"/><path d="M116 117 Q120 120 124 117" fill="none" stroke="#b4725e" stroke-width="1.4"/>
<g fill="#ffe9a8"><polygon points="120,82 123,88 120,94 117,88"/><polygon points="108,86 110,90 108,94 106,90"/><polygon points="132,86 134,90 132,94 130,90"/><circle cx="170" cy="70" r="2.2"/><circle cx="190" cy="180" r="2"/><circle cx="62" cy="200" r="1.8"/></g></svg>`,
  siva: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4e', '#3b4a63', '#12161f')}
<g fill="#2a3446"><rect x="14" y="150" width="34" height="150"/><rect x="54" y="118" width="40" height="182"/><rect x="156" y="136" width="36" height="164"/><rect x="198" y="168" width="34" height="132"/></g>
<g fill="#e8c25a" opacity=".75"><rect x="62" y="130" width="5" height="6"/><rect x="74" y="130" width="5" height="6"/><rect x="62" y="150" width="5" height="6"/><rect x="164" y="150" width="5" height="6"/><rect x="176" y="170" width="5" height="6"/><rect x="22" y="170" width="5" height="6"/><rect x="206" y="190" width="5" height="6"/></g>
<path d="M0 266 Q90 250 150 266 T240 260 L240 300 L0 300Z" fill="#0c1018"/>
<path d="M120 128 Q74 138 66 232 L74 288 L166 288 L174 232 Q166 138 120 128Z" fill="#1d1d22"/><path d="M120 128 Q100 150 102 288 L120 288Z" fill="#141418"/>
<path d="M104 128 L120 150 L136 128 L128 124 L120 134 L112 124Z" fill="#2c2c34"/><circle cx="120" cy="176" r="1.8" fill="#4a4a54"/><circle cx="120" cy="200" r="1.8" fill="#4a4a54"/><circle cx="120" cy="224" r="1.8" fill="#4a4a54"/>
<rect x="110" y="104" width="20" height="26" rx="6" fill="#d2a684"/>
<ellipse cx="120" cy="92" rx="17" ry="21" fill="#d9b08c"/><path d="M103 88 Q104 66 120 64 Q137 66 137 88 Q133 76 120 76 Q108 76 103 88Z" fill="#1c1814"/>
<circle cx="113" cy="92" r="1.8" fill="#1c2430"/><circle cx="127" cy="92" r="1.8" fill="#1c2430"/><path d="M114 104 Q120 108 126 104" fill="none" stroke="#9a604e" stroke-width="1.6"/></svg>`,
  simon: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4f', '#2f6f9f', '#0b2236')}
<circle cx="186" cy="56" r="24" fill="#dff3ff" opacity=".18"/><circle cx="186" cy="56" r="11" fill="#eaf7ff" opacity=".55"/>
<g fill="none" stroke="#bfe6fb" stroke-width="2" opacity=".35"><path d="M0 214 Q30 206 60 214 T120 214 T180 214 T240 214"/><path d="M0 234 Q30 226 60 234 T120 234 T180 234 T240 234"/></g>
<path d="M0 256 Q60 244 120 256 T240 252 L240 300 L0 300Z" fill="#123a55"/>
<path d="M196 70 L196 262" stroke="#6b4a2e" stroke-width="6" stroke-linecap="round"/><path d="M176 96 L216 96" stroke="#6b4a2e" stroke-width="4" stroke-linecap="round"/>
<path d="M120 128 Q76 138 68 232 L76 288 L164 288 L172 232 Q164 138 120 128Z" fill="#3f78a8"/><path d="M120 128 Q100 150 102 288 L120 288Z" fill="#33648c"/>
<path d="M106 128 L120 148 L134 128" fill="none" stroke="#d9eefb" stroke-width="3"/>
<rect x="110" y="104" width="20" height="26" rx="6" fill="#d2a684"/>
<ellipse cx="120" cy="92" rx="17" ry="21" fill="#dcb392"/><path d="M103 88 Q104 66 120 64 Q137 66 137 88 Q133 76 120 76 Q108 76 103 88Z" fill="#3a2a1c"/>
<circle cx="113" cy="92" r="1.8" fill="#1c2430"/><circle cx="127" cy="92" r="1.8" fill="#1c2430"/><path d="M113 103 Q120 109 127 103" fill="none" stroke="#9a604e" stroke-width="1.6"/>
<path d="M60 262 Q66 250 72 262 Q66 270 60 262Z" fill="#bfe6fb" opacity=".7"/></svg>`,
  maya: `<svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sky('v4g', '#7fb7c9', '#2b3e5a')}
<circle cx="56" cy="64" r="10" fill="#c0392b" opacity=".8"/><circle cx="184" cy="58" r="10" fill="#4aa6e0" opacity=".8"/><circle cx="40" cy="150" r="10" fill="#ff7a2a" opacity=".8"/><circle cx="200" cy="150" r="10" fill="#d8f0f0" opacity=".85"/>
<path d="M0 262 Q80 246 140 260 T240 254 L240 300 L0 300Z" fill="#20314a"/>
<path d="M120 140 Q86 150 74 250 Q120 266 166 250 Q154 150 120 140Z" fill="#f3a6c0"/><path d="M120 140 Q104 160 102 258 L120 260Z" fill="#e48aa8"/>
<path d="M92 214 Q120 224 148 214" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>
<path d="M120 70 Q90 76 88 118 Q90 150 104 160 L104 120 Q120 132 136 120 L136 160 Q150 150 152 118 Q150 76 120 70Z" fill="#5a3220"/>
<ellipse cx="120" cy="112" rx="18" ry="21" fill="#f0c9a6"/><circle cx="113" cy="110" r="2.2" fill="#2a1a12"/><circle cx="127" cy="110" r="2.2" fill="#2a1a12"/>
<path d="M112 121 Q120 127 128 121" fill="none" stroke="#b05a5a" stroke-width="2" stroke-linecap="round"/><circle cx="108" cy="118" r="3" fill="#f2a0a0" opacity=".6"/><circle cx="132" cy="118" r="3" fill="#f2a0a0" opacity=".6"/><circle cx="120" cy="150" r="4.5" fill="#8e44ad"/><circle cx="120" cy="164" r="4.5" fill="#3f51b5"/><circle cx="120" cy="178" r="4.5" fill="#2980b9"/><circle cx="120" cy="192" r="4.5" fill="#27ae60"/><circle cx="120" cy="206" r="4.5" fill="#f1c40f"/><circle cx="120" cy="220" r="4.5" fill="#e67e22"/><circle cx="120" cy="234" r="4.5" fill="#c0392b"/></svg>`,
};

/**
 * @param {{kit:object, params:URLSearchParams, root:HTMLElement, onChoose:(fig:string, first:boolean)=>void, onCompanions?:(p:{pferd:boolean,adler:boolean})=>void}} o
 * @returns {{active:boolean, figure:string|null, open:Function, close:Function, el:HTMLElement}}
 */
export function createCharacterSelect(o) {
  const { kit, params, root: el } = o; const T = TEXTS;
  if (!document.getElementById('v4-css')) { const st = document.createElement('style'); st.id = 'v4-css'; st.textContent = CSS; document.head.appendChild(st); }
  el.style.setProperty('--sel-n', String(CANON.length)); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'selTitle');
  const cards = CANON.map((id) => { const c = T.cards[id]; const r = rolleVon(id); return `<button class="sel-card" type="button" role="radio" aria-checked="false" data-fig="${id}"><span class="sel-art">${ART[id]}</span>`
    + `<span class="sel-meta">${r ? `<span class="sel-role">${r}</span>` : ''}<h3>${c.name}</h3>${elIcons(id)}</span></button>`; }).join('');
  el.innerHTML = `<div class="sel-box"><div class="sel-head"><span class="sel-kicker">${T.kicker}</span><h1 id="selTitle">${T.title}</h1><p class="sel-lead">${matchMedia('(pointer: coarse)').matches ? T.leadTouch : T.lead}</p></div>`
    + `<div class="sel-cards" role="radiogroup" aria-labelledby="selTitle">${cards}</div>`
    + `<div class="sel-vorschau" hidden><div class="sel-vorschau-box"></div><div class="sel-vorschau-meta"><h3></h3><p class="sel-vorschau-text"></p><button type="button" class="sel-start">Mit dieser Figur starten</button></div></div>`
    + `<div class="sel-opts" data-menu hidden><strong>${T.companions}:</strong><label><input type="checkbox" data-comp="pferd"> ${T.horse}</label><label><input type="checkbox" data-comp="adler"> ${T.eagle}</label></div>`
    + `<div class="sel-foot"><span class="sel-hint">${T.hint}</span><button type="button" class="sel-close" hidden>${T.close}</button></div></div>`;
  const menu = el.querySelector('[data-menu]'), closeBtn = el.querySelector('.sel-close');
  // V6: Tippen zeigt die Figur in 3D (dreht sich, Idle), „Mit dieser Figur starten“ bestätigt
  const vEl = el.querySelector('.sel-vorschau'), vorschau = createVorschau(el.querySelector('.sel-vorschau-box'), { lite: !!kit.Q.lite, styleFor: (f) => styleFor(f) });
  let vFig = null;
  function zeige(fig) { vFig = fig; hl = btns.findIndex((b) => b.dataset.fig === fig); paint(); vEl.hidden = false; vEl.querySelector('h3').textContent = T.cards[fig].name; vEl.querySelector('.sel-vorschau-text').textContent = T.cards[fig].text + (fig === 'maya' ? ' ' + T.cards.maya.gear + '.' : ''); vorschau.zeige(fig); }
  const btns = [...el.querySelectorAll('[data-fig]')];
  let current = savedFigure(); let first = !current || params.has('select'); let prevInput = true; let hl = Math.max(0, btns.findIndex((b) => b.dataset.fig === current));

  function paint() { btns.forEach((b, i) => { b.setAttribute('aria-checked', String(b.dataset.fig === current)); b.classList.toggle('hl', i === hl); b.tabIndex = i === hl ? 0 : -1; }); }
  function syncUi() { const p = companionPrefs(); for (const c of el.querySelectorAll('[data-comp]')) c.checked = p[c.dataset.comp]; paint(); }
  function move(d) { hl = (hl + d + btns.length) % btns.length; paint(); btns[hl].focus({ preventScroll: true }); }
  function open(asMenu = true) {
    if (!el.hidden) return; syncUi(); menu.hidden = !asMenu; closeBtn.hidden = first; prevInput = kit.input.enabled; kit.input.enabled = false; kit.controller.stop(); el.hidden = false;
    setTimeout(() => btns[hl] && btns[hl].focus({ preventScroll: true }), 30);
  }
  function close() { if (el.hidden) return; vorschau.stop(); vEl.hidden = true; vFig = null; el.hidden = true; kit.input.enabled = first ? true : prevInput; }
  function choose(fig) { const wasFirst = first; current = fig; hl = btns.findIndex((b) => b.dataset.fig === fig); saveFigure(fig); first = false; prevInput = true; close(); o.onChoose(fig, wasFirst); }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fig]'); if (b) { zeige(b.dataset.fig); return; }
    if (e.target.closest('.sel-start') && vFig) { choose(vFig); return; }
    if (e.target.closest('.sel-close') && !first) close();
  });
  el.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-fig]'); if (b) { hl = btns.indexOf(b); paint(); } });
  el.addEventListener('change', (e) => { const c = e.target.closest('[data-comp]'); if (!c) return; const p = companionPrefs(); p[c.dataset.comp] = c.checked; saveCompanionPrefs(p); o.onCompanions && o.onCompanions(p); });
  addEventListener('keydown', (e) => {
    if (!el.hidden) {
      const k = e.code; const used = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Escape', 'Tab'];
      if (!used.includes(k)) { e.stopPropagation(); return; }
      if (k === 'Escape') { if (!first) { e.stopPropagation(); close(); } return; }
      if (k === 'Tab') return;
      if (/INPUT/.test((e.target && e.target.tagName) || '')) return;
      e.stopPropagation(); e.preventDefault();
      if (k === 'ArrowLeft' || k === 'ArrowUp') move(-1); else if (k === 'ArrowRight' || k === 'ArrowDown') move(1);
      else if (k === 'Enter' || k === 'NumpadEnter') choose(btns[hl].dataset.fig);
      else if (k.startsWith('Digit') && btns[+k.slice(5) - 1]) zeige(btns[+k.slice(5) - 1].dataset.fig);
      return;
    }
    if (e.code !== 'KeyC' || e.repeat || first || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    if (!kit.input.enabled) return; // Karte, Gespräch, Händler offen
    open(true);
  }, true);

  // Erster Start (oder ?select): Auswahl zeigen, Eingabe gesperrt. Mit gespeicherter Figur bleibt sie verborgen und die Figur wird geladen.
  let active = false;
  if (current && !params.has('select')) { el.hidden = true; active = true; o.onChoose(current, false); }
  else { first = true; closeBtn.hidden = true; syncUi(); menu.hidden = true; kit.input.enabled = false; el.hidden = false; setTimeout(() => btns[hl] && btns[hl].focus({ preventScroll: true }), 30); active = true; }
  return { get active() { return active; }, get figure() { return current; }, get isOpen() { return !el.hidden; }, open, close, choose, zeige, vorschau, el };
}

let sparkT = null;
function sparkTex() {
  if (sparkT) return sparkT; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32); sparkT = new THREE.CanvasTexture(c); return sparkT;
}
// Schmuck je Figur (aus Grundformen): Eisstab-Leuchten und Schwebefunken für Magic Eric, Lavendel-Kleid, Diadem und Funkeln für Christine Fee.
// prepare(model) läuft einmal je neu geladenem Modell: Schmuck anbringen, dann Teile mit gleichem Material verschmelzen (Zeichenaufrufe sparen).
export function createDecorator(hero) {
  let model = null, extra = null, t = 0;
  function decorate(m) {
    const fig = m.userData.figure; extra = null;
    if (fig === 'magiceric') {
      const w = m.userData.weapon; const c = w && w.userData.crystal;
      if (c) { c.material = c.material.clone(); c.material.color.set('#9fe6ff'); c.material.emissive.set('#3cc8ff'); c.material.emissiveIntensity = 2.2; }
      if (w) { // drei kreisende Lichtpunkte: ein Punktnetz (ein Zeichenaufruf)
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
        const orbs = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#bff0ff', size: 0.07, map: sparkTex(), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
        orbs.frustumCulled = false; orbs.position.y = 0.9; w.add(orbs); extra = { orbs }; }
    }
    if (fig === 'christine') {
      const tinted = new Map(); // gleiche Ausgangsmaterialien bekommen dieselbe Kopie (sonst ließen sich die Teile nicht verschmelzen)
      m.traverse((o) => { if (!o.isSkinnedMesh || /head|hair|brow|eye/i.test(o.name)) return; const mats = Array.isArray(o.material) ? o.material : [o.material];
        const nm = mats.map((x) => { if (!x || /Skin|Regular/i.test(x.name || '') || x.userData.v4) return x; if (!tinted.has(x)) { const y = x.clone(); y.color.set('#d9c8ff'); y.userData.v4 = true; tinted.set(x, y); } return tinted.get(x); });
        o.material = Array.isArray(o.material) ? nm : nm[0]; });
      const w = m.userData.weapon; const c = w && w.userData.crystal;
      if (c) { c.geometry = new THREE.SphereGeometry(0.06, 10, 8); c.material = new THREE.MeshStandardMaterial({ color: '#fff2c0', emissive: '#ffd970', emissiveIntensity: 2.4 }); }
      const head = m.getObjectByName('head') || m.getObjectByName('Head');
      if (head) { const d = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffe090', emissiveIntensity: 1.4, metalness: 0.6, roughness: 0.3 });
        for (let i = -2; i <= 2; i++) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(i === 0 ? 0.028 : 0.018, 0), mat); g.position.set(i * 0.035, 0.17 - Math.abs(i) * 0.012, 0.06); d.add(g); }
        head.add(d); mergeStatic(d); const dm = d.children[0]; if (dm && dm.material) { dm.material.emissive.set('#ffe090'); dm.material.emissiveIntensity = 1.4; } }
      const n = 18, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff3b0', size: 0.07, map: sparkTex(), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      pts.frustumCulled = false; m.add(pts); extra = { pts, seeds: Array.from({ length: n }, () => [Math.random() * 6.28, 0.3 + Math.random() * 0.5, 0.4 + Math.random() * 1.3]) };
    }
  }
  // Feste Einzelteile am Körper (Köcher aus vielen Teilen, Bogen) zu je einem Netz
  function mergeHeld(m) {
    const w = m.userData.weapon; if (w && w.userData.kind === 'bow') mergeStatic(w);
    const quivers = []; m.traverse((o) => { if (o.type === 'Group' && o !== w && o.name !== 'wings' && o.children.filter((c) => c.isMesh && !c.isSkinnedMesh).length >= 5) quivers.push(o); });
    for (const q of quivers) mergeStatic(q);
  }
  function prepare(m) { if (!m || m.userData.v4prep) return; m.userData.v4prep = true; model = m; decorate(m); mergeSkinned(m); mergeHeld(m); }
  function update(dt) {
    t += dt; const m = hero.model; if (!m) return;
    if (m !== model) prepare(m);
    if (!extra) return;
    if (extra.orbs) { const p = extra.orbs.geometry.attributes.position; for (let i = 0; i < 3; i++) { const a = t * 2.2 + i * 2.09; p.setXYZ(i, Math.cos(a) * 0.14, Math.sin(t * 3 + i) * 0.05, Math.sin(a) * 0.14); } p.needsUpdate = true; }
    if (extra.pts) { const p = extra.pts.geometry.attributes.position; extra.seeds.forEach((s, i) => { const a = s[0] + t * (0.6 + (i % 3) * 0.2); const y = (s[2] + t * 0.25 * (1 + (i % 4) * 0.2)) % 1.8;
      p.setXYZ(i, Math.cos(a) * s[1], 0.2 + y, Math.sin(a) * s[1] - 0.15); }); p.needsUpdate = true; }
  }
  update.prepare = prepare;
  return update;
}
