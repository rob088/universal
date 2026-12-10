// Universal V2 – 13 Figuren nach Gottheiten des tibetischen Buddhismus (nur als Nichtspielerfiguren, nicht spielbar).
// Würdevolle, realistische Menschenfiguren mit ikonografischen Hinweisen (Robenfarbe, Attribut, dezenter Heiligenschein).
// Reiner ES-Modul-Drop-in. Folgt den Konventionen von src/js/chars.js:
//   gleiches Quaternius-Skelett (CC0, models/v2/*), gleiche Animationsdatei (anims_h.glb, Idle_Loop), PBR-Materialien,
//   setEnv() für die Umgebungsreflexion, Q.lite für schwache Geräte, Label als Sprite.
// Nichts hier lädt etwas aus dem Netz. Alle Texte für Spieler sind Deutsch.
import * as SkeletonUtils from '../vendor/jsm/utils/SkeletonUtils.js';

// ---------------------------------------------------------------------------------------------------------------------
// Konfiguration (für den Einbau in earth-v2: configureDeities({ base: './models/v2/', skeletonUtils }))
// ---------------------------------------------------------------------------------------------------------------------
export const Q = { lite: false };
const CFG = { base: './models/v2/', env: null, SU: SkeletonUtils };
export function configureDeities(o = {}) { if (o.base) CFG.base = o.base.endsWith('/') ? o.base : o.base + '/'; if (o.env !== undefined) CFG.env = o.env; if (o.skeletonUtils) CFG.SU = o.skeletonUtils; if (o.lite !== undefined) Q.lite = !!o.lite; }
export const setDeityEnv = (t) => { CFG.env = t; };

// ---------------------------------------------------------------------------------------------------------------------
// Figurenliste. Farben = traditionelle Ikonografie als Robenfarbe; Haut bleibt natürlich (kein blaues/grünes Gesicht).
// pose.l / pose.r = Armhaltung (siehe POSES), props = Attribute (siehe PROPS), mandala = Platz im Demo-Kreis.
// ---------------------------------------------------------------------------------------------------------------------
export const DEITIES = [
  { id: 'vairocana', name: 'Vairocana', role: 'Das Zentrum', segment: 'Zentrum', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#f1ece0', trim: '#d9ac3c', glow: '#fff1c0', label: '#fff1c0', skin: '#ffffff', hair: '#1c1814' }, hair: [], brows: 'regular', topknot: true, crown: false,
    attribute: 'Dharmarad (Hinweis auf der Brust)', height: 1.0, pose: { l: 'chest', r: 'chest' }, props: [{ kind: 'wheel', hand: 'both', off: [0, 0.02, 0.1], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_vairocana', glyph: '☸', color: '#fff1c0' }, area: 'Aussichtspunkt', mandala: { ring: 0, a: 0 },
    text: 'Das Zentrum des Mandalas: Ruhe und Klarheit, aus denen alles andere entsteht.' },
  { id: 'akshobhya', name: 'Akshobhya', alias: 'Vajra', role: 'Unerschütterlichkeit', segment: 'Osten', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#2f5fb0', trim: '#d9ac3c', glow: '#9cc4ff', label: '#a8ceff', skin: '#f2dcc8', hair: '#15171e' }, hair: [], brows: 'regular', topknot: true, crown: false,
    attribute: 'Vajra (Donnerkeil)', height: 1.0, pose: { l: 'lap', r: 'chestHold' }, props: [{ kind: 'vajra', hand: 'r', off: [0, 0.0, 0.02], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_akshobhya', glyph: '✦', color: '#6fa3ff' }, area: 'Raumstation-Vorplatz', mandala: { ring: 1, a: 0 },
    text: 'Der Donnerkeil steht für Klarheit, die nichts erschüttern kann.' },
  { id: 'amitabha', name: 'Amitabha', role: 'Grenzenloses Licht', segment: 'Westen', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#a8302c', trim: '#d9ac3c', glow: '#ffb7a0', label: '#ffb4a2', skin: '#e9c9a8', hair: '#17120f' }, hair: [], brows: 'regular', topknot: true, crown: false,
    attribute: 'Almosenschale und Lotus', height: 1.0, pose: { l: 'lap', r: 'lap' }, props: [{ kind: 'bowl', hand: 'both', off: [0, 0.03, 0.0], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_amitabha', glyph: '❁', color: '#e0584f' }, area: 'Fluss', mandala: { ring: 1, a: 90 },
    text: 'Die Almosenschale steht für Hingabe und Gelassenheit; sein Licht kennt keine Grenzen.' },
  { id: 'green_tara', name: 'Green Tara', alias: 'Shyama Tara', role: 'Schnelle Hilfe', segment: 'Norden', gender: 'f', baseModel: 'female_ranger',
    colors: { robe: '#2f8a52', trim: '#d9ac3c', glow: '#b8f0c8', label: '#b8f0c8', skin: '#f0d3b8', hair: '#1a1410', flower: '#f4d2e4' }, hair: ['hair_long'], brows: 'female', topknot: false, crown: true,
    attribute: 'Lotus (Utpala)', height: 0.96, pose: { l: 'shoulderFlower', r: 'give' }, props: [{ kind: 'lotus', hand: 'l', off: [0, 0.05, 0], rot: [0, 0, 0], opts: { stem: 0.24 } }],
    mapIcon: { id: 'deity_green_tara', glyph: '✿', color: '#4cc38a' }, area: 'Wald', mandala: { ring: 2, a: 45 },
    text: 'Die Grüne Tara hilft ohne Zögern. Der Lotus steht für Reinheit und Tatkraft.' },
  { id: 'ratnasambhava', name: 'Ratnasambhava', alias: 'Ratna', role: 'Großzügigkeit', segment: 'Süden', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#d8a92a', trim: '#f4e2a0', glow: '#ffe28a', label: '#ffe08a', skin: '#e3bb94', hair: '#1c1510' }, hair: [], brows: 'regular', topknot: true, crown: false,
    attribute: 'Juwel (Cintamani)', height: 1.0, pose: { l: 'lap', r: 'giveHigh' }, props: [{ kind: 'jewel', hand: 'r', off: [0, 0.06, 0.02], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_ratnasambhava', glyph: '◆', color: '#f0c040' }, area: 'Dorf', mandala: { ring: 1, a: 180 },
    text: 'Das Juwel steht für Großzügigkeit: Wer gibt, wird reich.' },
  { id: 'amoghasiddhi', name: 'Amoghasiddhi', alias: 'Karma', role: 'Furchtlosigkeit', segment: 'Norden', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#2e7d4f', trim: '#d9ac3c', glow: '#a8e8b8', label: '#a8e8b8', skin: '#d9ad86', hair: '#13110f' }, hair: [], brows: 'regular', topknot: true, crown: false,
    attribute: 'Erhobene Hand (Schutzgeste)', height: 1.0, pose: { l: 'lap', r: 'raise' }, props: [],
    mapIcon: { id: 'deity_amoghasiddhi', glyph: '✋', color: '#3fae6a' }, area: 'Dorf', mandala: { ring: 1, a: 270 },
    text: 'Die erhobene Hand schenkt Schutz und nimmt die Angst.' },
  { id: 'manjushri', name: 'Manjushri', role: 'Weisheit', segment: 'Begleiter', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#e08a1e', trim: '#f6d27a', glow: '#ffd08a', label: '#ffd08a', skin: '#ffffff', hair: '#1a140f' }, hair: ['hair_simpleparted'], brows: 'regular', topknot: false, crown: true,
    attribute: 'Schwert und Buch', height: 0.98, pose: { l: 'bookHold', r: 'swordUp' }, props: [{ kind: 'sword', hand: 'r', off: [0, 0.0, 0.0], rot: [0, 0, 0] }, { kind: 'book', hand: 'l', off: [0, 0.03, 0.0], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_manjushri', glyph: '⚔', color: '#f2a73a' }, area: 'Raumstation-Vorplatz', mandala: { ring: 2, a: 90 },
    text: 'Das Schwert durchtrennt Zweifel, das Buch bewahrt das Wissen.' },
  { id: 'jambhala', name: 'Jambhala', role: 'Wohlstand', segment: 'Begleiter', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#e0b82a', trim: '#8a5a1e', glow: '#ffe590', label: '#ffe590', skin: '#d6a47c', hair: '#2a1d14' }, hair: ['hair_beard'], brows: 'regular', topknot: false, crown: true, belly: 0.55,
    attribute: 'Juwelenbeutel und Mungo', height: 0.9, pose: { l: 'holdFwd', r: 'holdFwd' }, props: [{ kind: 'mongoose', hand: 'l', off: [0, 0.06, 0.02], rot: [0, 0.4, 0] }, { kind: 'pouch', hand: 'r', off: [0, 0.07, 0.02], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_jambhala', glyph: '¤', color: '#e8c030' }, area: 'Dorf', mandala: { ring: 2, a: 135 },
    text: 'Der Beutel mit dem Mungo steht für Wohlstand, der geteilt wird.' },
  { id: 'vasudhara', name: 'Vasudhara', role: 'Fülle der Ernte', segment: 'Begleiterin', gender: 'f', baseModel: 'female_ranger',
    colors: { robe: '#e3b432', trim: '#f4e2a0', glow: '#ffe99a', label: '#ffe99a', skin: '#e6c19c', hair: '#2a1a10', flower: '#f6e9b8' }, hair: ['hair_buns'], brows: 'female', topknot: false, crown: true,
    attribute: 'Ährenbündel und Vase', height: 0.96, pose: { l: 'holdFwd', r: 'holdFwd' }, props: [{ kind: 'sheaf', hand: 'l', off: [0, 0.04, 0.02], rot: [0.95, 0, -0.2] }, { kind: 'vase', hand: 'r', off: [0, 0.07, 0.02], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_vasudhara', glyph: '❦', color: '#e8c030' }, area: 'Dorf', mandala: { ring: 2, a: 180 },
    text: 'Ähren und Vase stehen für eine reiche Ernte und Dankbarkeit.' },
  { id: 'vajrapani', name: 'Vajrapani', role: 'Kraft', segment: 'Begleiter', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#1d2f5e', trim: '#b88a2e', glow: '#8fb0ff', label: '#9db8ff', skin: '#cf9a74', hair: '#0f0e12' }, hair: ['hair_beard'], brows: 'regular', topknot: true, crown: false, mantle: true,
    attribute: 'Vajra', height: 1.07, pose: { l: 'holdFwd', r: 'vajraUp' }, props: [{ kind: 'vajra', hand: 'r', off: [0, 0.02, 0.0], rot: [0, 0, 0], opts: { scale: 1.25 } }],
    mapIcon: { id: 'deity_vajrapani', glyph: '⚡', color: '#3c5fb0' }, area: 'Raumstation-Vorplatz', mandala: { ring: 2, a: 0 },
    text: 'Der Donnerkeil in der Hand steht für Kraft, die beschützt.' },
  { id: 'avalokiteshvara', name: 'Avalokiteshvara', role: 'Mitgefühl', segment: 'Begleiter', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#f4f1ea', trim: '#c9d4e0', glow: '#ffffff', label: '#e8f0ff', skin: '#f0d6bc', hair: '#1b1612', flower: '#fbeef3' }, hair: ['hair_simpleparted'], brows: 'regular', topknot: false, crown: true,
    attribute: 'Lotus', height: 1.0, pose: { l: 'give', r: 'lotusHold' }, props: [{ kind: 'lotus', hand: 'r', off: [0, 0.05, 0], rot: [0, 0, 0], opts: { stem: 0.26 } }],
    mapIcon: { id: 'deity_avalokiteshvara', glyph: '❀', color: '#e8eef8' }, area: 'Fluss', mandala: { ring: 2, a: 270 },
    text: 'Der Lotus steht für Mitgefühl mit allen Wesen.' },
  { id: 'mahakala', name: 'Mahakala', role: 'Schutz', segment: 'Begleiter', gender: 'm', baseModel: 'male_ranger',
    colors: { robe: '#17171c', trim: '#8a6a2a', glow: '#ff7a4a', label: '#ffb08a', skin: '#c58f6a', hair: '#0c0b0b' }, hair: ['hair_beard'], brows: 'regular', topknot: true, crown: false, mantle: true, stern: true,
    attribute: 'Stab', height: 1.04, pose: { l: 'holdSide', r: 'staff' }, props: [{ kind: 'staff', hand: 'r', off: [0, 0, 0], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_mahakala', glyph: '◼', color: '#c8452a' }, area: 'Wald', mandala: { ring: 2, a: 315 },
    text: 'Der Stab hält Unheil fern: ein ruhiger Wächter.' },
  { id: 'prajnaparamita', name: 'Prajnaparamita', role: 'Vollkommene Weisheit', segment: 'Begleiterin', gender: 'f', baseModel: 'female_ranger',
    colors: { robe: '#d9a02a', trim: '#fff0b8', glow: '#ffe28a', label: '#ffe28a', skin: '#edd0b2', hair: '#20150e', flower: '#f6e9b8' }, hair: ['hair_long'], brows: 'female', topknot: false, crown: true,
    attribute: 'Schriftrolle / Buch der Weisheit', height: 0.97, pose: { l: 'bookChest', r: 'bookChest' }, props: [{ kind: 'scripture', hand: 'both', off: [0, 0.02, 0.07], rot: [0, 0, 0] }],
    mapIcon: { id: 'deity_prajnaparamita', glyph: '✧', color: '#f0b838' }, area: 'Aussichtspunkt', mandala: { ring: 2, a: 225 },
    text: 'Das Buch der Weisheit: Wissen, das man mit anderen teilt.' },
];
export const getDeity = (id) => DEITIES.find((d) => d.id === id) || null;

// ---------------------------------------------------------------------------------------------------------------------
// Arm-Posen: Richtungen (out = von der Körpermitte weg, up, fwd = nach vorn) für Oberarm und Unterarm.
// Wird jedes Bild nach dem Idle-Clip aufgelegt (Armknochen werden zur Zielrichtung gedreht), Atmen kommt oben drauf.
// ---------------------------------------------------------------------------------------------------------------------
export const POSES = {
  rest:           null,
  chest:          { u: [0.12, -0.9, 0.35], f: [-0.62, 0.38, 0.68], roll: 0 },
  chestHold:      { u: [0.2, -0.9, 0.35], f: [-0.45, 0.55, 0.7], roll: 0 },
  bookChest:      { u: [0.1, -0.92, 0.3], f: [-0.66, 0.3, 0.68], roll: 0 },
  lap:            { u: [0.1, -0.97, 0.18], f: [-0.5, -0.06, 0.86], roll: 0, open: true },
  holdFwd:        { u: [0.14, -0.96, 0.22], f: [-0.38, 0.0, 0.92], roll: 0 },
  holdSide:       { u: [0.16, -0.97, 0.1], f: [-0.04, -0.5, 0.86], roll: 0 },
  raise:          { u: [0.5, -0.6, 0.35], f: [0.12, 0.95, 0.28], roll: 1.5, open: true },
  give:           { u: [0.3, -0.92, 0.2], f: [0.2, -0.45, 0.87], roll: 0, open: true },
  giveHigh:       { u: [0.22, -0.9, 0.38], f: [-0.28, 0.08, 0.96], roll: 0, open: true },
  swordUp:        { u: [0.38, -0.78, 0.48], f: [0.1, 0.9, 0.42], roll: 0 },
  vajraUp:        { u: [0.3, -0.82, 0.48], f: [-0.2, 0.74, 0.64], roll: 0 },
  bookHold:       { u: [0.14, -0.94, 0.3], f: [-0.48, 0.2, 0.85], roll: 0 },
  shoulderFlower: { u: [0.28, -0.88, 0.38], f: [-0.28, 0.82, 0.5], roll: 0 },
  lotusHold:      { u: [0.25, -0.92, 0.3], f: [-0.1, 0.45, 0.89], roll: 0 },
  staff:          { u: [0.12, -0.96, 0.22], f: [-0.2, -0.05, 0.98], roll: 0 },
};

// ---------------------------------------------------------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------------------------------------------------------
const texCache = new Map();
function loadTex(T, name, srgb = true) {
  const key = name + (srgb ? 's' : 'l');
  if (!texCache.has(key)) texCache.set(key, new Promise((res, rej) => new T.TextureLoader().load(CFG.base + name + '.jpg', (t) => { t.flipY = false; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, rej)));
  return texCache.get(key);
}
const gltfCache = new Map();
const loadGltf = (loader, name) => { if (!gltfCache.has(name)) gltfCache.set(name, loader.loadAsync(CFG.base + name + '.glb')); return gltfCache.get(name); };

function pbr(T, map, nrm, orm, o = {}) {
  if (Q.lite) return new T.MeshLambertMaterial({ map, ...(o.color ? { color: o.color } : {}) });
  return new T.MeshStandardMaterial({ map, normalMap: nrm || null, roughnessMap: orm || null, aoMap: orm || null, metalnessMap: orm || null, roughness: 1, metalness: orm ? 1 : 0, envMap: CFG.env, envMapIntensity: 0.6, ...o });
}
const std = (T, color, o = {}) => (Q.lite ? new T.MeshLambertMaterial({ color, ...(o.emissive ? { emissive: o.emissive } : {}) }) : new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, envMap: CFG.env, envMapIntensity: 0.7, ...o }));
const gold = (T, c = '#e2b44a') => std(T, c, { roughness: 0.32, metalness: 0.7, emissive: '#3a2600', emissiveIntensity: 0.35 });

// Label (wie style.labelSprite, zusätzlich mit Rollenzeile). Name fett, darunter die Rolle.
export function deityLabel(T, def, w = 1.9) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 144; const x = c.getContext('2d'); const col = def.colors.label || '#f1d98a';
  x.fillStyle = 'rgba(8,16,30,0.86)'; x.strokeStyle = col; x.lineWidth = 5;
  x.beginPath(); x.moveTo(22, 6); x.lineTo(490, 6); x.lineTo(506, 72); x.lineTo(490, 138); x.lineTo(22, 138); x.lineTo(6, 72); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'bold 54px Georgia, serif'; x.fillText(def.name, 256, 54, 450);
  x.fillStyle = '#e9eef8'; x.font = '30px Georgia, serif'; x.fillText(def.role, 256, 104, 450);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  sp.scale.set(w, w * 144 / 512, 1); sp.renderOrder = 5; sp.name = 'label'; return sp;
}
let glowT = null;
function glowTex(T) {
  if (glowT) return glowT;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowT = new T.CanvasTexture(c); glowT.colorSpace = T.SRGBColorSpace; return glowT;
}

// ---------------------------------------------------------------------------------------------------------------------
// Attribute (im Code gebaut, kein Fremdmaterial). Ursprung = Griffpunkt, Y nach oben.
// ---------------------------------------------------------------------------------------------------------------------
const lathe = (T, pts, seg = 24) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
const PROPS = {
  vajra(T, o = {}) {
    const g = new T.Group(), m = gold(T), s = o.scale || 1;
    g.add(new T.Mesh(new T.SphereGeometry(0.02, 14, 10), m));
    for (const sg of [1, -1]) {
      const disc = new T.Mesh(new T.CylinderGeometry(0.03, 0.026, 0.012, 14), m); disc.position.y = sg * 0.034; g.add(disc);
      const ball = new T.Mesh(new T.SphereGeometry(0.014, 10, 8), m); ball.position.y = sg * 0.045; g.add(ball);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2, cx = Math.cos(a), cz = Math.sin(a);
        const curve = new T.CatmullRomCurve3([new T.Vector3(0, sg * 0.05, 0), new T.Vector3(cx * 0.034, sg * 0.075, cz * 0.034), new T.Vector3(cx * 0.03, sg * 0.1, cz * 0.03), new T.Vector3(0, sg * 0.135, 0)]);
        g.add(new T.Mesh(new T.TubeGeometry(curve, 14, 0.0065, 6), m));
      }
      const tip = new T.Mesh(new T.ConeGeometry(0.008, 0.035, 8), m); tip.position.y = sg * 0.138; tip.rotation.x = sg < 0 ? Math.PI : 0; g.add(tip);
    }
    g.scale.setScalar(s); return g;
  },
  wheel(T) { // Dharmarad: Reif, Nabe, 8 Speichen, steht senkrecht, Fläche zeigt nach vorn (Z)
    const g = new T.Group(), m = gold(T);
    g.add(new T.Mesh(new T.TorusGeometry(0.1, 0.008, 8, 40), m));
    const hub = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.02, 14), m); hub.rotation.x = Math.PI / 2; g.add(hub);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const sp = new T.Mesh(new T.BoxGeometry(0.008, 0.08, 0.006), m); sp.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); sp.rotation.z = a - Math.PI / 2; g.add(sp);
      const kn = new T.Mesh(new T.SphereGeometry(0.011, 8, 6), m); kn.position.set(Math.cos(a) * 0.108, Math.sin(a) * 0.108, 0); g.add(kn); }
    if (!Q.lite) { const gs = new T.Sprite(new T.SpriteMaterial({ map: glowTex(T), color: '#ffe9a8', transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); gs.scale.setScalar(0.36); g.add(gs); }
    return g;
  },
  bowl(T) { // Almosenschale, dunkle Bronze, innen leicht leuchtend
    const g = new T.Group();
    const bronze = std(T, '#5b3a22', { roughness: 0.4, metalness: 0.6, side: T.DoubleSide });
    const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push([Math.sin(a) * 0.1 + 0.001, -Math.cos(a) * 0.075 + 0.075]); }
    pts.push([0.1, 0.085]); g.add(new T.Mesh(lathe(T, pts, 28), bronze));
    const nectar = new T.Mesh(new T.CircleGeometry(0.094, 24), new T.MeshBasicMaterial({ color: '#ffd88a', toneMapped: false })); nectar.rotation.x = -Math.PI / 2; nectar.position.y = 0.055; g.add(nectar);
    const rim = new T.Mesh(new T.TorusGeometry(0.1, 0.004, 6, 28), gold(T)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.085; g.add(rim);
    g.position.y = 0; const w = new T.Group(); w.add(g); g.position.y = -0.03; return w;
  },
  lotus(T, o = {}, def) {
    const g = new T.Group(); const col = (def && def.colors.flower) || '#f6d3e4'; const stemH = o.stem || 0.4;
    const stemM = std(T, '#3f7a3c', { roughness: 0.7 });
    const stem = new T.Mesh(new T.CylinderGeometry(0.006, 0.008, stemH + 0.12, 8), stemM); stem.position.y = (stemH - 0.12) / 2; g.add(stem);
    const fl = new T.Group(); fl.position.y = stemH;
    const pm = std(T, col, { roughness: 0.6, emissive: col, emissiveIntensity: 0.12, side: T.DoubleSide });
    for (let ring = 0; ring < 3; ring++) { const n = 6 + ring * 2; for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + ring * 0.3; const pg = new T.SphereGeometry(1, 10, 8); pg.scale(0.022, 0.05 - ring * 0.006, 0.008); pg.translate(0, 0.045 - ring * 0.005, 0);
      const p = new T.Mesh(pg, pm); const h = new T.Group(); h.add(p); h.rotation.y = a; p.rotation.x = 0; p.position.z = 0.012 + ring * 0.006; p.rotation.x = -(0.25 + ring * 0.32); fl.add(h); } }
    const seed = new T.Mesh(new T.CylinderGeometry(0.016, 0.012, 0.016, 10), std(T, '#e8c030', { roughness: 0.5 })); seed.position.y = 0.02; fl.add(seed);
    g.add(fl); g.userData.flower = fl; return g;
  },
  jewel(T) { // Wunscherfüllendes Juwel mit zartem Flammenkranz
    const g = new T.Group();
    const jm = std(T, '#ffcf5a', { roughness: 0.12, metalness: 0.2, emissive: '#ff9a1a', emissiveIntensity: 0.85, flatShading: true });
    const jg = new T.OctahedronGeometry(0.045, 0); jg.scale(1, 1.35, 1); const j = new T.Mesh(jg, jm); j.position.y = 0.05; g.add(j);
    const fm = new T.MeshBasicMaterial({ color: '#ffb84a', transparent: true, opacity: 0.55, toneMapped: false });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const f = new T.Mesh(new T.ConeGeometry(0.01, 0.05, 6), fm); f.position.set(Math.cos(a) * 0.045, 0.115, Math.sin(a) * 0.045); f.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(f); }
    if (!Q.lite) { const gs = new T.Sprite(new T.SpriteMaterial({ map: glowTex(T), color: '#ffcf6a', transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); gs.scale.setScalar(0.3); gs.position.y = 0.06; g.add(gs); }
    g.userData.spin = j; return g;
  },
  sword(T) { // Schwert der Weisheit: schlanke Klinge mit zartem Glühen
    const g = new T.Group();
    const bm = std(T, '#d8dde6', { roughness: 0.22, metalness: 0.85, emissive: '#ff8a1a', emissiveIntensity: 0.28 });
    const sh = new T.Shape(); sh.moveTo(-0.017, 0); sh.lineTo(0.017, 0); sh.lineTo(0.012, 0.6); sh.lineTo(0, 0.68); sh.lineTo(-0.012, 0.6); sh.closePath();
    const bg = new T.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }); bg.translate(0, 0.04, -0.003); g.add(new T.Mesh(bg, bm));
    const m = gold(T); const guard = new T.Mesh(new T.BoxGeometry(0.1, 0.014, 0.022), m); guard.position.y = 0.035; g.add(guard);
    const grip = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.12, 10), std(T, '#4a2a1a', { roughness: 0.7 })); grip.position.y = -0.025; g.add(grip);
    const pom = new T.Mesh(new T.SphereGeometry(0.02, 10, 8), m); pom.position.y = -0.09; g.add(pom);
    if (!Q.lite) { const gs = new T.Sprite(new T.SpriteMaterial({ map: glowTex(T), color: '#ffb35a', transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); gs.scale.set(0.22, 0.8, 1); gs.position.y = 0.38; g.add(gs); }
    return g;
  },
  book(T) { // Weisheitstext im Pecha-Format (länglich), liegt flach auf der Hand
    const g = new T.Group();
    const cover = std(T, '#7a1f1a', { roughness: 0.6 }), pages = std(T, '#efe4c4', { roughness: 0.9 }), m = gold(T);
    g.add(new T.Mesh(new T.BoxGeometry(0.3, 0.012, 0.1), cover).translateY(-0.026));
    g.add(new T.Mesh(new T.BoxGeometry(0.29, 0.04, 0.094), pages));
    g.add(new T.Mesh(new T.BoxGeometry(0.3, 0.012, 0.1), cover).translateY(0.026));
    const bd = new T.Mesh(new T.BoxGeometry(0.26, 0.002, 0.07), m); bd.position.y = 0.033; g.add(bd);
    const strap = new T.Mesh(new T.BoxGeometry(0.012, 0.07, 0.102), std(T, '#d8a02a', { roughness: 0.6 })); strap.position.x = -0.08; g.add(strap);
    return g;
  },
  pouch(T) { // Juwelenbeutel, oben zugebunden, mit Goldmünzen-Glanz
    const g = new T.Group(); const cm = std(T, '#c9962a', { roughness: 0.55, metalness: 0.15 });
    const pts = [[0.001, 0], [0.05, 0.005], [0.085, 0.04], [0.09, 0.08], [0.07, 0.12], [0.035, 0.15], [0.016, 0.165], [0.026, 0.18], [0.02, 0.2]];
    g.add(new T.Mesh(lathe(T, pts, 20), cm));
    const tie = new T.Mesh(new T.TorusGeometry(0.02, 0.006, 6, 14), std(T, '#7a3a1a')); tie.rotation.x = Math.PI / 2; tie.position.y = 0.162; g.add(tie);
    const jm = std(T, '#ff4a6a', { roughness: 0.1, emissive: '#ff2a4a', emissiveIntensity: 0.6, flatShading: true });
    const j = new T.Mesh(new T.OctahedronGeometry(0.022, 0), jm); j.position.set(0, 0.215, 0); g.add(j);
    g.position.y = -0.06; const w = new T.Group(); w.add(g); return w;
  },
  mongoose(T) { // Mungo (Spender von Juwelen), ruhig sitzend – schlichte Form
    const g = new T.Group(); const fur = std(T, '#7a6648', { roughness: 0.95 });
    const body = new T.Mesh(new T.CapsuleGeometry(0.045, 0.14, 4, 10), fur); body.rotation.z = Math.PI / 2; body.position.set(0, 0.045, 0); g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(0.04, 10, 8), fur); head.position.set(0.13, 0.065, 0); head.scale.set(1.2, 0.95, 0.9); g.add(head);
    const snout = new T.Mesh(new T.ConeGeometry(0.02, 0.05, 8), fur); snout.rotation.z = -Math.PI / 2; snout.position.set(0.18, 0.058, 0); g.add(snout);
    const nose = new T.Mesh(new T.SphereGeometry(0.008, 6, 6), std(T, '#1a1410')); nose.position.set(0.207, 0.058, 0); g.add(nose);
    for (const s of [1, -1]) { const e = new T.Mesh(new T.SphereGeometry(0.012, 6, 6), fur); e.position.set(0.11, 0.1, s * 0.03); g.add(e); const ey = new T.Mesh(new T.SphereGeometry(0.006, 6, 6), std(T, '#0a0a0a')); ey.position.set(0.155, 0.08, s * 0.025); g.add(ey); }
    const tail = new T.Mesh(new T.ConeGeometry(0.03, 0.22, 8), fur); tail.rotation.z = Math.PI / 2 + 0.25; tail.position.set(-0.19, 0.06, 0); g.add(tail);
    g.position.y = -0.03; const w = new T.Group(); w.add(g); return w;
  },
  sheaf(T) { // Ährenbündel (Fülle), oben mit goldenen Ähren
    const g = new T.Group(); const sm = std(T, '#c9a84a', { roughness: 0.8 }), em = std(T, '#e8c050', { roughness: 0.6 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 0.012 + (i % 3) * 0.006; const lean = 0.06 + (i % 4) * 0.018;
      const st = new T.Group(); const stalk = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0035, 0.34, 4), sm); stalk.position.y = 0.17; st.add(stalk);
      const ear = new T.Mesh(new T.CapsuleGeometry(0.007, 0.05, 3, 5), em); ear.position.y = 0.36; st.add(ear);
      st.position.set(Math.cos(a) * r, -0.02, Math.sin(a) * r); st.rotation.set(Math.sin(a) * lean * 2, 0, -Math.cos(a) * lean * 2); g.add(st); }
    const tie = new T.Mesh(new T.TorusGeometry(0.026, 0.006, 6, 14), std(T, '#7a3a1a')); tie.rotation.x = Math.PI / 2; tie.position.y = 0.07; g.add(tie);
    return g;
  },
  vase(T) { // Füllhorn-Vase: goldene Urne mit Deckel und kleinem Juwel
    const g = new T.Group(); const m = gold(T);
    const pts = [[0.001, 0], [0.04, 0], [0.065, 0.04], [0.075, 0.09], [0.055, 0.15], [0.03, 0.18], [0.034, 0.2], [0.05, 0.215]];
    g.add(new T.Mesh(lathe(T, pts, 22), m));
    const lid = new T.Mesh(new T.SphereGeometry(0.036, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); lid.position.y = 0.215; g.add(lid);
    const j = new T.Mesh(new T.SphereGeometry(0.012, 8, 6), std(T, '#ff4a6a', { emissive: '#ff2a4a', emissiveIntensity: 0.6 })); j.position.y = 0.26; g.add(j);
    g.position.y = -0.07; const w = new T.Group(); w.add(g); return w;
  },
  staff(T, o = {}) { // dunkler Stab mit Ringaufsatz (Länge ca. Figurenhöhe); o.reach = Höhe der Hand über dem Boden
    const g = new T.Group(); const reach = o.reach || 0.9, top = 0.82;
    const wood = std(T, '#2a2018', { roughness: 0.75 }), iron = std(T, '#555a60', { roughness: 0.4, metalness: 0.8 });
    const len = reach + top; const s = new T.Mesh(new T.CylinderGeometry(0.02, 0.026, len, 10), wood); s.position.y = (top - reach) / 2; g.add(s);
    const ring = new T.Mesh(new T.TorusGeometry(0.075, 0.009, 8, 24), iron); ring.position.y = top + 0.09; g.add(ring);
    const cap = new T.Mesh(new T.CylinderGeometry(0.026, 0.02, 0.07, 10), iron); cap.position.y = top + 0.005; g.add(cap);
    for (const a of [0, 2.1, 4.2]) { const r2 = new T.Mesh(new T.TorusGeometry(0.02, 0.004, 6, 12), iron); r2.position.set(Math.cos(a) * 0.075, top + 0.09 + Math.sin(a) * 0.075, 0); r2.rotation.y = Math.PI / 2; g.add(r2); }
    const shoe = new T.Mesh(new T.CylinderGeometry(0.028, 0.022, 0.06, 10), iron); shoe.position.y = -reach + 0.03; g.add(shoe);
    return g;
  },
  scripture(T) { // Buch der Weisheit: aufrecht an der Brust, Deckel nach vorn
    const g = new T.Group(); const cover = std(T, '#8a6a1e', { roughness: 0.45, metalness: 0.4 }), pages = std(T, '#efe4c4', { roughness: 0.9 }), m = gold(T);
    g.add(new T.Mesh(new T.BoxGeometry(0.24, 0.3, 0.014), cover).translateZ(0.027));
    g.add(new T.Mesh(new T.BoxGeometry(0.23, 0.29, 0.04), pages));
    g.add(new T.Mesh(new T.BoxGeometry(0.24, 0.3, 0.014), cover).translateZ(-0.027));
    const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#6a1a1a'; x.fillRect(0, 0, 128, 160);
    x.strokeStyle = '#e8c050'; x.lineWidth = 4; x.strokeRect(8, 8, 112, 144); x.lineWidth = 2; x.strokeRect(16, 16, 96, 128);
    x.fillStyle = '#e8c050'; x.beginPath(); x.arc(64, 80, 22, 0, 7); x.fill(); x.fillStyle = '#6a1a1a'; x.beginPath(); x.arc(64, 80, 16, 0, 7); x.fill(); x.fillStyle = '#e8c050'; x.beginPath(); x.arc(64, 80, 6, 0, 7); x.fill();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.fillRect(64 + Math.cos(a) * 18 - 2, 80 + Math.sin(a) * 18 - 2, 4, 4); }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(new T.PlaneGeometry(0.2, 0.25), new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2 })); plate.position.z = 0.0345; g.add(plate);
    return g;
  },
};

// ---------------------------------------------------------------------------------------------------------------------
// Kleidung aus dem Code: lange Robe (Rock), Schärpe, Bauch, Mantel, Diadem, Heiligenschein
// ---------------------------------------------------------------------------------------------------------------------
function robeSkirt(T, mat, trimMat, waistY, hemY, rw, rh) {
  const g = new T.Group(); const seg = 44, rows = 16; const pts = []; const hip = rw * 1.32;
  for (let i = 0; i <= rows; i++) { const t = i / rows; const r = t < 0.18 ? rw + (hip - rw) * (t / 0.18) : hip + (rh - hip) * Math.pow((t - 0.18) / 0.82, 1.35); pts.push(new T.Vector2(r, waistY + (hemY - waistY) * t)); }
  const geo = new T.LatheGeometry(pts, seg); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const t = Math.max(0, (waistY - y) / (waistY - hemY) - 0.12);
    const k = 1 + 0.05 * Math.sin(a * 9 + y * 4) * t + 0.025 * Math.sin(a * 5 - y * 3) * t; p.setXYZ(i, x * k, y, z * k * 0.92); }
  geo.computeVertexNormals(); const sk = new T.Mesh(geo, mat); sk.castShadow = !Q.lite; g.add(sk);
  const trim = new T.Mesh(new T.TorusGeometry(rh * 1.0, 0.011, 6, 44), trimMat); trim.rotation.x = Math.PI / 2; trim.scale.set(1, 0.92, 1); trim.position.y = hemY + 0.012; g.add(trim);
  const sash = new T.Mesh(new T.TorusGeometry(rw * 1.0, 0.016, 8, 32), trimMat); sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.92, 1); sash.position.y = waistY - 0.03; g.add(sash);
  return g;
}
function ribbon(T, pts, width, mat) { // Band entlang einer Kurve, Breite zeigt entlang der Oberflächennormale-Querrichtung
  const curve = new T.CatmullRomCurve3(pts); const n = 40; const pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) { const u = i / n; const p = curve.getPoint(u), tg = curve.getTangent(u); const nrm = new T.Vector3(p.x / 0.2, 0, p.z / 0.14).normalize(); const wd = new T.Vector3().crossVectors(tg, nrm).normalize().multiplyScalar(width / 2);
    pos.push(p.x - wd.x, p.y - wd.y, p.z - wd.z, p.x + wd.x, p.y + wd.y, p.z + wd.z); uv.push(0, u, 1, u); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new T.Mesh(geo, mat); m.castShadow = !Q.lite; return m;
}

// ---------------------------------------------------------------------------------------------------------------------
// Aufbau einer Figur (async). Rückgabe: { root, mixer, bones, ... }
// ---------------------------------------------------------------------------------------------------------------------
async function build(T, loader, def, holder, st) {
  const sex = def.gender === 'f' ? 'f' : 'm'; const brows = def.brows === 'female' ? 'eyebrows_female' : 'eyebrows_regular';
  const hairNames = def.hair || [];
  const [body, head, anims, ...hairs] = await Promise.all([loadGltf(loader, def.baseModel), loadGltf(loader, sex === 'm' ? 'head_male' : 'head_female'), loadGltf(loader, 'anims_h'), ...[...hairNames, brows].map((n) => loadGltf(loader, n))]);
  const lite = Q.lite;
  const [tex, nrm, orm, skinT, headT, eye, hair1, hair2] = await Promise.all([loadTex(T, 'ranger_white'), lite ? null : loadTex(T, 'ranger_n', false), lite ? null : loadTex(T, 'ranger_orm', false),
    loadTex(T, sex === 'm' ? 'skin_m' : 'skin_f'), loadTex(T, sex === 'm' ? 'head_m' : 'head_f'), loadTex(T, 'eye'), loadTex(T, 'hair1'), loadTex(T, 'hair2')]);
  const root = CFG.SU.clone(body.scene); root.name = 'deity_rig'; holder.add(root);
  let skel = null; root.traverse((o) => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
  st.fingers = []; root.traverse((o) => { if (o.isBone && /^(index|middle|ring|pinky|thumb)_\d\d_[lr]$/.test(o.name)) st.fingers.push([o, o.quaternion.clone()]); });
  const C = def.colors; const robeCol = new T.Color(C.robe);
  const cloth = pbr(T, tex, nrm, orm, { color: robeCol.clone(), roughness: 1 });
  const skinM = pbr(T, skinT, null, null, { roughness: 0.62, color: C.skin || '#ffffff' });
  const boots = std(T, '#2a2018', { roughness: 0.7 });
  const hidden = /Hood|Pauldron|Bracer|Belt|Legs|Feet/i; // lange Robe: Beine und Stiefel bleiben darunter verborgen
  root.traverse((o) => {
    if (!o.isSkinnedMesh) return; o.castShadow = !lite; o.frustumCulled = false; if (hidden.test(o.name)) { o.visible = false; return; }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const nm = mats.map((m) => (/Regular|Skin/i.test(m.name) ? skinM : /Feet/.test(o.name) ? boots : cloth)); o.material = Array.isArray(o.material) ? nm : nm[0];
  });
  // Kopf + Frisur (wie chars.js: auf dasselbe Skelett gebunden)
  const host = skel.bones[0].parent;
  const rebind = (srcMesh, mat) => { const m = new T.SkinnedMesh(srcMesh.geometry, mat); m.name = srcMesh.name; m.bind(new T.Skeleton(skel.bones, srcMesh.skeleton.boneInverses), srcMesh.bindMatrix); m.castShadow = !lite; m.frustumCulled = false; return m; };
  const skinnedOf = (gl) => { const a = []; gl.scene.traverse((o) => { if (o.isSkinnedMesh) a.push(o); }); return a; };
  const headMeshes = [];
  for (const m of skinnedOf(head)) {
    const mn = m.material.name || '';
    const mat = /Eyes/.test(mn) ? pbr(T, eye, null, null, { roughness: 0.15 }) : /Hair/.test(mn) ? null : pbr(T, headT, null, null, { roughness: 0.6, color: C.skin || '#ffffff' });
    if (!mat) continue; const hm = rebind(m, mat); host.add(hm); headMeshes.push(hm);
  }
  [...hairNames, brows].forEach((name, i) => {
    for (const m of skinnedOf(hairs[i])) { const tt = /beard|brows/.test(name) ? hair1 : hair2; host.add(rebind(m, pbr(T, tt, null, null, { roughness: 0.75, color: C.hair || '#2a2018' }))); }
  });
  // Animationsclip (Idle) + Atmen
  const clip = anims.animations.find((a) => a.name === 'Idle_Loop');
  const mixer = new T.AnimationMixer(root); if (clip) { const a = mixer.clipAction(clip); a.play(); a.time = Math.random() * clip.duration; }
  mixer.update(0.01);
  const bone = (n) => root.getObjectByName(n);
  const B = { chest: bone('spine_03'), pelvis: bone('pelvis'), head: bone('Head'), neck: bone('neck_01'), spine1: bone('spine_01'), spine2: bone('spine_02'),
    ul: bone('upperarm_l'), ll: bone('lowerarm_l'), hl: bone('hand_l'), ur: bone('upperarm_r'), lr: bone('lowerarm_r'), hr: bone('hand_r'), ml: bone('middle_01_l'), mr: bone('middle_01_r') };
  holder.updateMatrixWorld(true);
  const hInv = new T.Matrix4().copy(holder.matrixWorld).invert();
  const hp = (b) => new T.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(hInv); // Position im Figuren-Raum
  // Welche Seite ist "links"? (x-Vorzeichen des linken Oberarms im Figuren-Raum)
  const sideL = Math.sign(hp(B.ul).x) || 1;
  st.sideL = sideL; st.B = B; st.mixer = mixer; st.root = root;
  // Figuren-Raum: +x = Seite des linken Arms? (wir übersetzen out/up/fwd je Arm)
  const dirFor = (arm, v) => new T.Vector3(v[0] * (arm === 'l' ? sideL : -sideL), v[1], v[2]).normalize();
  st.armPose = {};
  for (const arm of ['l', 'r']) { const p = POSES[(def.pose && def.pose[arm]) || 'rest']; if (p) st.armPose[arm] = { u: dirFor(arm, p.u), f: dirFor(arm, p.f), roll: p.roll || 0, open: !!p.open }; }
  applyArmPose(T, st, holder, 0);
  holder.updateMatrixWorld(true);

  // Maße im Ruhezustand
  const pel = hp(B.pelvis), headP = hp(B.head), chestP = hp(B.chest), clavL = hp(bone('clavicle_l')), clavR = hp(bone('clavicle_r'));
  const shoulderW = Math.abs(clavL.x - clavR.x) / 2 + 0.08;
  st.dims = { pelvisY: pel.y, headY: headP.y, chestY: chestP.y, shoulderW };
  // Kopfmitte/-größe aus dem Kopfnetz
  let hb = new T.Box3(); for (const m of headMeshes) { m.computeBoundingBox(); const b = m.boundingBox.clone().applyMatrix4(m.matrixWorld).applyMatrix4(hInv); hb.union(b); }
  const hc = hb.getCenter(new T.Vector3()), hs = hb.getSize(new T.Vector3()); st.head = { c: hc, s: hs };

  // an Knochen hängen: Objekt in Figuren-Raum (pos, euler) -> Knochen-lokal (wie attach() in chars.js)
  const attach = (obj, b, pos, rot = [0, 0, 0], scale = 1) => {
    holder.updateMatrixWorld(true);
    const Bh = new T.Matrix4().copy(hInv).multiply(b.matrixWorld); const D = new T.Matrix4().compose(pos, new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(scale, scale, scale));
    new T.Matrix4().copy(Bh).invert().multiply(D).decompose(obj.position, obj.quaternion, obj.scale); b.add(obj);
  };
  st.attach = attach;
  const palm = (arm) => hp(arm === 'l' ? B.hl : B.hr).lerp(hp(arm === 'l' ? B.ml : B.mr), 0.7);

  // Robe: langer Rock, Schärpe
  const trimM = std(T, C.trim, { roughness: 0.35, metalness: 0.6, emissive: '#2a1a00', emissiveIntensity: 0.25 });
  const robeMat = std(T, robeCol.clone().multiplyScalar(0.92), { roughness: 0.85, side: T.DoubleSide });
  const waistY = pel.y + 0.24, rw = 0.165, rh = 0.34 + (def.belly ? 0.05 : 0);
  const skirt = robeSkirt(T, robeMat, trimM, waistY, 0.02, rw + (def.belly ? 0.04 : 0), rh); holder.add(skirt); st.skirt = skirt;
  // Schulterband (über die linke Schulter schräg zur rechten Hüfte), vorn und hinten
  const sY = st.dims.chestY + 0.2, hY = pel.y + 0.15, sx = sideL * 0.2, zf = 0.15, zb = -0.15;
  const band = ribbon(T, [new T.Vector3(-sx * 0.8, hY, zf * 0.9), new T.Vector3(-sx * 0.2, (sY + hY) / 2, zf + 0.012), new T.Vector3(sx * 0.7, sY - 0.02, zf * 0.55), new T.Vector3(sx, sY + 0.02, 0), new T.Vector3(sx * 0.8, sY - 0.04, zb * 0.6),
    new T.Vector3(sx * 0.1, (sY + hY) / 2, zb - 0.012), new T.Vector3(-sx * 0.8, hY, zb * 0.9)], 0.085, trimM); band.material.side = T.DoubleSide;
  attach(band, B.spine2, new T.Vector3(0, 0, 0), [0, 0, 0]); band.position.set(0, 0, 0); // Band liegt schon im Figuren-Raum; über Knochen-Transform:
  // (attach rechnet D in Knochen-lokal um; das Band-Netz selbst hat Figuren-Raum-Koordinaten, also Transform == Inverse des Knochens in Figuren-Raum)
  { const Bh = new T.Matrix4().copy(hInv).multiply(B.spine2.matrixWorld); new T.Matrix4().copy(Bh).invert().decompose(band.position, band.quaternion, band.scale); }
  if (def.belly) { const bm = new T.Mesh(new T.SphereGeometry(0.2, 18, 14), robeMat); bm.scale.set(1.2, 0.95, 1.05); const bp = hp(B.spine1); attach(bm, B.spine1, new T.Vector3(0, bp.y + 0.02, 0.1 * def.belly + 0.04)); }
  if (def.mantle) { // Schulterumhang (Kragen mit Loch für den Hals)
    const prof = [[0.075, 0.045], [0.13, 0.045], [0.19, 0.005], [0.225, -0.04], [0.225, -0.075]].map(([r, y]) => new T.Vector2(r, y));
    const mg = new T.LatheGeometry(prof, 36); mg.scale(1, 1, 0.72); const mm = new T.Mesh(mg, robeMat); mm.castShadow = !lite;
    const mt = new T.Mesh(new T.TorusGeometry(0.225, 0.008, 6, 36), trimM); mt.rotation.x = Math.PI / 2; mt.scale.set(1, 0.72, 1); mt.position.y = -0.075; mm.add(mt);
    attach(mm, B.spine2, new T.Vector3(0, clavL.y + 0.02, -0.005)); }

  // Kopfschmuck: Diadem oder Haarknoten; Heiligenschein (dezent)
  const rHead = Math.max(hs.x, hs.z) * 0.5;
  const topY = hb.max.y;
  if (def.crown) {
    const crown = new T.Group(); const rm = gold(T);
    const band2 = new T.Mesh(new T.TorusGeometry(rHead * 0.84, 0.006, 6, 30), rm); band2.rotation.x = Math.PI / 2; crown.add(band2);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.38; const f = new T.Mesh(new T.OctahedronGeometry(0.016, 0), rm); f.position.set(Math.sin(a) * rHead * 0.84, 0.012 + (i % 2 ? 0 : 0.012), Math.cos(a) * rHead * 0.84); crown.add(f); }
    const gem = new T.Mesh(new T.OctahedronGeometry(0.014, 0), std(T, C.glow, { emissive: C.glow, emissiveIntensity: 0.6, roughness: 0.15 })); gem.position.set(0, 0.016, rHead * 0.84 + 0.004); crown.add(gem);
    attach(crown, B.head, new T.Vector3(hc.x, topY - 0.115, hc.z + 0.0), [-0.12, 0, 0]);
  }
  if (def.topknot) {
    const tk = new T.Mesh(new T.SphereGeometry(rHead * 0.5, 14, 10), pbr(T, hair2, null, null, { roughness: 0.7, color: C.hair || '#1a1410' })); tk.scale.set(1, 0.9, 1);
    attach(tk, B.head, new T.Vector3(hc.x, topY + rHead * 0.1, hc.z - 0.015));
  }
  { const halo = new T.Group();
    const ring = new T.Mesh(new T.RingGeometry(0.255, 0.27, 48), new T.MeshBasicMaterial({ color: C.glow, transparent: true, opacity: 0.55, side: T.DoubleSide, toneMapped: false, depthWrite: false })); halo.add(ring);
    if (!lite) { const gs = new T.Sprite(new T.SpriteMaterial({ map: glowTex(T), color: C.glow, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); gs.scale.setScalar(0.85); halo.add(gs); st.haloGlow = gs; }
    attach(halo, B.head, new T.Vector3(hc.x, hc.y + 0.02, hc.z - rHead - 0.1)); st.halo = halo; }

  // Attribute in die Hand(en)
  st.props = [];
  for (const p of def.props || []) {
    const make = PROPS[p.kind]; if (!make) continue;
    const o = Object.assign({}, p.opts || {}); if (p.kind === 'staff') o.reach = palm(p.hand === 'l' ? 'l' : 'r').y;
    const obj = make(T, o, def); obj.name = 'attr_' + p.kind;
    let pos; let hb2;
    if (p.hand === 'both') { pos = palm('l').add(palm('r')).multiplyScalar(0.5); hb2 = B.chest; } else { pos = palm(p.hand); hb2 = p.hand === 'l' ? B.hl : B.hr; }
    pos.add(new T.Vector3(...(p.off || [0, 0, 0])));
    attach(obj, hb2, pos, p.rot || [0, 0, 0]);
    obj.traverse((m) => { if (m.isMesh) m.castShadow = !lite; });
    st.props.push(obj);
  }
  return st;
}

// Arm-Posen auf die Knochen legen (nach mixer.update). t = Zeit für das Atmen.
const _a = {};
function applyArmPose(T, st, holder, t) {
  if (!st.armPose) return;
  if (!_a.v) Object.assign(_a, { v: new T.Vector3(), w: new T.Vector3(), q: new T.Quaternion(), q2: new T.Quaternion(), q3: new T.Quaternion(), hq: new T.Quaternion(), d: new T.Vector3() });
  holder.updateWorldMatrix(true, false); holder.getWorldQuaternion(_a.hq);
  const aim = (bone, child, dirLocal, lift, roll = 0) => {
    bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false);
    _a.v.setFromMatrixPosition(bone.matrixWorld); _a.w.setFromMatrixPosition(child.matrixWorld); const cur = _a.w.sub(_a.v).normalize();
    _a.d.copy(dirLocal); _a.d.y += lift; _a.d.normalize().applyQuaternion(_a.hq);
    _a.q.setFromUnitVectors(cur, _a.d); bone.getWorldQuaternion(_a.q2).premultiply(_a.q); if (roll) { _a.q.setFromAxisAngle(_a.d, roll); _a.q2.premultiply(_a.q); }
    bone.parent.getWorldQuaternion(_a.q3).invert(); bone.quaternion.copy(_a.q3.multiply(_a.q2)); bone.updateWorldMatrix(false, true);
  };
  const br = Math.sin(t * 1.9) * 0.02;
  for (const arm of ['l', 'r']) { const p = st.armPose[arm]; if (!p) continue; const B = st.B;
    aim(arm === 'l' ? B.ul : B.ur, arm === 'l' ? B.ll : B.lr, p.u, br);
    aim(arm === 'l' ? B.ll : B.lr, arm === 'l' ? B.hl : B.hr, p.f, br * 0.6, p.roll * (arm === 'l' ? 1 : -1) * (st.sideL || 1));
    if (p.open && st.fingers) for (const [b, q] of st.fingers) if (b.name.endsWith('_' + arm)) b.quaternion.copy(q); }
}

// ---------------------------------------------------------------------------------------------------------------------
// Öffentliche API
// ---------------------------------------------------------------------------------------------------------------------
// createDeity(THREE, gltfLoader, def) -> THREE.Group (sofort verwendbar, Label sofort da, Figur erscheint nach dem Laden).
//   g.userData.ready   Promise, wird erfüllt, wenn die Figur geladen ist (reject bei Ladefehler)
//   g.userData.update(dt)  optional pro Bild aufrufen (Idle-Animation + Atmen). Wird es nie aufgerufen, läuft die Figur
//                          trotzdem von selbst (Selbstaktualisierung über onBeforeRender).
//   g.userData.def, .height (Meter), .setLabelVisible(bool), .dispose()
// Die Figur steht mit den Füßen auf y = 0 und blickt nach +Z (wie die Figuren in chars.js). Maßstab 1 = ca. 1,8 m.
export function createDeity(THREE, gltfLoader, def) {
  const T = THREE; const g = new T.Group(); g.name = 'deity_' + def.id; const holder = new T.Group(); holder.name = 'deity_holder'; g.add(holder);
  const sc = def.height || 1; holder.scale.setScalar(sc);
  const st = { t: Math.random() * 6, manual: false, loaded: false };
  const label = deityLabel(T, def); label.position.y = 2.05 * sc + 0.28; g.add(label);
  const api = g.userData; api.def = def; api.id = def.id; api.height = 1.8 * sc; api.label = label;
  api.setLabelVisible = (v) => { label.visible = !!v; };
  const tick = (dt) => {
    if (!st.loaded) return; st.t += dt;
    st.mixer.update(dt);
    const k = Math.sin(st.t * 1.9); // Atmen: Brustkorb hebt und senkt sich zusätzlich zur Idle-Animation (wie Figure.update in chars.js)
    if (st.B.chest) st.B.chest.scale.set(1 + 0.018 * k, 1 + 0.012 * k, 1 + 0.024 * k);
    applyArmPose(T, st, holder, st.t);
    for (const p of st.props) { if (p.userData.spin) p.userData.spin.rotation.y += dt * 1.2; if (p.userData.flower) p.userData.flower.rotation.y += dt * 0.15; }
    if (st.haloGlow) st.haloGlow.material.opacity = 0.26 + 0.05 * Math.sin(st.t * 1.1);
  };
  api.update = (dt) => { st.manual = true; tick(dt); };
  // Selbstaktualisierung: ein unsichtbares Mini-Netz ruft beim Rendern tick() auf (nur solange update() nie von außen kam)
  let last = performance.now(); let lastFrame = -1;
  const hook = new T.Mesh(new T.PlaneGeometry(0.001, 0.001), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hook.frustumCulled = false; hook.name = 'deity_autotick';
  hook.onBeforeRender = (renderer) => { const f = renderer.info.render.frame; if (f === lastFrame) return; lastFrame = f; const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!st.manual) tick(dt); };
  g.add(hook);
  api.ready = build(T, gltfLoader, def, holder, st).then(() => { st.loaded = true; tick(0.0); api.state = st; return g; });
  api.dispose = () => { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !Array.isArray(o.material)) o.material.dispose(); }); if (st.mixer) st.mixer.stopAllAction(); };
  return g;
}
export const loadDeity = async (THREE, gltfLoader, def) => { const g = createDeity(THREE, gltfLoader, def); await g.userData.ready; return g; };

// Alle 13 auf einmal anlegen (Karte): setzt nur die Figuren, Position/Ausrichtung übernimmt der Aufrufer (siehe INTEGRATION.md)
export function createAllDeities(THREE, gltfLoader, defs = DEITIES) { return defs.map((d) => createDeity(THREE, gltfLoader, d)); }

// Mandala-Anordnung für Demo/Platz: Mitte = Vairocana, Ring 1 = vier Himmelsrichtungen, Ring 2 = Team. Liefert {x, z, ry} (Blick zur Mitte).
export function mandalaSlot(def, r1 = 3.2, r2 = 6.4) {
  const m = def.mandala || { ring: 0, a: 0 }; if (m.ring === 0) return { x: 0, z: 0, ry: 0 };
  const r = m.ring === 1 ? r1 : r2; const a = m.a * Math.PI / 180; const x = Math.sin(a) * r, z = Math.cos(a) * r;
  return { x, z, ry: Math.atan2(-x, -z) };
}
