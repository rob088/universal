// V7 · Sprechblasen für die bestehenden Dialog-Bäume (src/dialogues/data/*.json, unverändertes Format).
// Bedingungen, Textvarianten und Effekte wie in der V6-Engine; Darstellung als Comic-Sprechblase über der Figur.
import eric from '../dialogues/data/eric-huette.json' with { type: 'json' };
import wolf from '../dialogues/data/wolf-wald.json' with { type: 'json' };
import kapErde from '../dialogues/data/v5-kapitaen-erde.json' with { type: 'json' };
import kapAntike from '../dialogues/data/v5-kapitaen-antike.json' with { type: 'json' };
import sokrates from '../dialogues/data/v5-sokrates.json' with { type: 'json' };
import haendler from '../dialogues/data/haendler-forum-antike.json' with { type: 'json' };
import waechter from '../dialogues/data/bewohner-waechter-antike.json' with { type: 'json' };
import gelehrte from '../dialogues/data/bewohner-gelehrte-antike.json' with { type: 'json' };

export const BAEUME = Object.fromEntries([eric, wolf, kapErde, kapAntike, sokrates, haendler, waechter, gelehrte].map((b) => [b.id, b]));
/** V7: Antworten, die zu gestrichenen Inhalten führen (frühere feste Gruppe), werden ausgeblendet. */
export const AUSBLENDEN = { 'v5-kapitaen-erde': ['crew'], 'v5-kapitaen-antike': ['crew'] };
const NAMEN = { robinhood: 'Robin Hood', magiceric: 'Magic Eric', christine: 'Christine Fee', doris: 'Doris', siva: 'Siva', simon: 'Simon', maya: 'Maya' };
const asArr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const getPath = (o, p) => String(p).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);

export function checkCond(cond, s = {}) {
  if (cond == null || cond === true) return true;
  if (cond === false) return false;
  if (typeof cond === 'string') return !!(s.flags && s.flags[cond]);
  if (Array.isArray(cond)) return cond.every((c) => checkCond(c, s));
  const flags = s.flags || {};
  if (cond.flag != null && !asArr(cond.flag).every((f) => flags[f])) return false;
  if (cond.not != null && asArr(cond.not).some((f) => flags[f])) return false;
  if (cond.figure != null && !asArr(cond.figure).includes(s.figure)) return false;
  if (cond.res) for (const [k, n] of Object.entries(cond.res)) if (num((s.res || {})[k]) < n) return false;
  if (cond.total) for (const [k, n] of Object.entries(cond.total)) if (num((s.total || {})[k]) < n) return false;
  if (cond.trades != null && num(s.trades) < cond.trades) return false;
  if (cond.visited != null && !asArr(cond.visited).every((v) => s.visited && s.visited[v])) return false;
  if (cond.path) for (const [k, v] of Object.entries(cond.path)) { const g = getPath(s, k); if (typeof v === 'number') { if (num(g) < v) return false; } else if (g !== v) return false; }
  if (cond.all && !cond.all.every((c) => checkCond(c, s))) return false;
  if (cond.any && !cond.any.some((c) => checkCond(c, s))) return false;
  return true;
}
export function pickText(t, s) {
  if (t == null) return '';
  if (Array.isArray(t)) { for (const v of t) if (typeof v === 'string') return v; else if (v && checkCond(v.when, s)) return pickText(v.text, s); return ''; }
  return String(t);
}
export const fillVars = (text, s) => String(text).replace(/\{([a-z_]+)\}/gi, (m, k) => (k === 'figur' ? NAMEN[s.figure] || 'Reisende' : m));

/** Reiner Ablauf ohne DOM (auch für Tests): open(baumId) → { sprecher, text, optionen }, waehle(i). */
export function createAblauf({ zustand, hooks = {}, speicher }) {
  let baum = null, knoten = null, offen = false;
  const merk = () => { try { return JSON.parse((speicher && speicher.getItem('universal-v7-dialog')) || '{}'); } catch (_) { return {}; } };
  const schreib = (o) => { try { speicher && speicher.setItem('universal-v7-dialog', JSON.stringify(o)); } catch (_) { /* */ } };
  const state = () => { const s = zustand(); const m = merk(); return { ...s, flags: { ...(m.flags || {}), ...(s.flags || {}) }, visited: { ...(m.visited || {}), ...(s.visited || {}) } }; };
  function flag(n, an = true) { const m = merk(); m.flags = m.flags || {}; if (an) m.flags[n] = true; else delete m.flags[n]; schreib(m); }
  function effekte(list) {
    let zu = false; const nachher = [];
    for (const e of asArr(list)) {
      if (!e) continue; if (typeof e === 'string') { flag(e); continue; }
      if (e.flag) flag(e.flag, e.value !== false); if (e.setFlag) flag(e.setFlag, e.value !== false); if (e.clearFlag) flag(e.clearFlag, false);
      if (e.close) zu = true;
      if (e.action) { if (e.action === 'quest' && e.status === 'done') { const m = merk(); m.visited = m.visited || {}; m.visited[e.id] = true; schreib(m); } if (hooks[e.action]) nachher.push(() => hooks[e.action](e)); if (e.action === 'trade') zu = true; }
    }
    return { zu, nachher };
  }
  function aufloesen(id, tiefe = 0) {
    const n = baum.nodes[id]; if (!n) return null;
    if (n.route && tiefe < 20) { const s = state(); for (const r of asArr(n.route)) if (checkCond(r.when, s)) return aufloesen(r.goto, tiefe + 1); if (n.fallback) return aufloesen(n.fallback, tiefe + 1); }
    return { id, n };
  }
  function zeigen(id) {
    const r = aufloesen(id); if (!r) { offen = false; return null; }
    knoten = r; const m = merk(); m.seen = m.seen || {}; const key = baum.id + ':' + r.id; const erst = !m.seen[key]; m.seen[key] = true; schreib(m);
    const a = effekte(r.n.enter); const b = erst ? effekte(r.n.once) : { zu: false, nachher: [] };
    [...a.nachher, ...b.nachher].forEach((f) => f());
    return bild();
  }
  function optionen() {
    const s = state(); const weg = AUSBLENDEN[baum.id] || [];
    const l = asArr(knoten.n.options).filter((o) => (!o.when || checkCond(o.when, s)) && !weg.includes(o.next));
    return l.length ? l : [knoten.n.next ? { text: 'Weiter', next: knoten.n.next } : { text: 'Auf Wiedersehen', close: true }];
  }
  function bild() { const s = state(); return { baum: baum.id, knoten: knoten.id, sprecher: knoten.n.speaker || baum.speaker || '', text: fillVars(pickText(knoten.n.text, s), s), optionen: optionen().map((o) => o.text) }; }
  return {
    get offen() { return offen; },
    open(id) { baum = BAEUME[id]; if (!baum) return null; offen = true; return zeigen(baum.start); },
    waehle(i) {
      if (!offen) return null; const o = optionen()[i]; if (!o) return bild();
      const e = effekte(o.effects);
      if (e.zu || o.close) { offen = false; e.nachher.forEach((f) => f()); return null; }
      e.nachher.forEach((f) => f());
      const r = o.next ? zeigen(o.next) : zeigen(baum.start); if (!r) offen = false; return r;
    },
    schliessen() { offen = false; },
  };
}

/** Comic-Sprechblase im DOM. anker() liefert die Bildschirmposition des Sprechers {x,y} (Kopf). */
export function createSprechblase(wurzel, { zustand, hooks, speicher, onZu }) {
  const ab = createAblauf({ zustand, hooks, speicher });
  const el = document.createElement('div'); el.className = 'v7-blase'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="v7-blase-kasten"><div class="v7-blase-name"></div><p class="v7-blase-text"></p><button type="button" class="v7-blase-x" aria-label="Schließen">✕</button></div><div class="v7-blase-zipfel"></div>';
  const opt = document.createElement('div'); opt.className = 'v7-antworten'; opt.hidden = true;
  wurzel.append(el, opt);
  const nameEl = el.querySelector('.v7-blase-name'), textEl = el.querySelector('.v7-blase-text');
  let anker = null, voll = '', zeige = 0, tippt = false, kurz = null;
  function rendern(b) {
    if (!b) return zu();
    el.hidden = false; opt.hidden = false; el.classList.remove('kurz');
    nameEl.textContent = b.sprecher; voll = b.text; zeige = 0; tippt = true; textEl.textContent = '';
    opt.innerHTML = ''; b.optionen.forEach((t, i) => { const k = document.createElement('button'); k.type = 'button'; k.className = 'v7-antwort'; k.innerHTML = `<span class="v7-nr">${i + 1}</span>`; k.append(document.createTextNode(t)); k.addEventListener('click', (e) => { e.stopPropagation(); waehle(i); }); opt.appendChild(k); });
  }
  function waehle(i) { if (tippt) { tippt = false; textEl.textContent = voll; } rendern(ab.waehle(i)); }
  function zu() { ab.schliessen(); el.hidden = true; opt.hidden = true; anker = null; clearTimeout(kurz); onZu && onZu(); }
  el.querySelector('.v7-blase-x').addEventListener('click', (e) => { e.stopPropagation(); zu(); });
  el.addEventListener('click', () => { if (tippt) { tippt = false; textEl.textContent = voll; } });
  return {
    el, opt,
    get offen() { return !el.hidden; },
    get istDialog() { return ab.offen; },
    open(baumId, ankerFn) { anker = ankerFn; clearTimeout(kurz); rendern(ab.open(baumId)); },
    /** Kurze Namensblase ohne Geschichte (Figuren, die frei herumlaufen). */
    kurz(name, zeile, ankerFn, ms = 2400) {
      ab.schliessen(); anker = ankerFn; el.hidden = false; opt.hidden = true; el.classList.add('kurz'); nameEl.textContent = name; textEl.textContent = zeile; voll = zeile; tippt = false;
      clearTimeout(kurz); kurz = setTimeout(zu, ms);
    },
    waehle, zu,
    zahl(z) { if (!ab.offen || !z) return false; const i = +z - 1; if (opt.children[i]) waehle(i); return true; },
    update(dt, breite, hoehe) {
      if (el.hidden) return;
      if (tippt) { zeige += dt * 70; const n = Math.min(voll.length, Math.floor(zeige)); textEl.textContent = voll.slice(0, n); if (n >= voll.length) tippt = false; }
      if (anker) {
        const p = anker(); const w = el.offsetWidth, h = el.offsetHeight;
        const x = Math.max(8, Math.min(breite - w - 8, p.x - w * 0.35)); const y = Math.max(40, Math.min(hoehe - h - 8, p.y - h - 18));
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        const z = el.querySelector('.v7-blase-zipfel'); z.style.left = Math.max(14, Math.min(w - 30, p.x - x - 8)) + 'px'; z.hidden = p.y - h - 18 < 40;
      }
    },
    ablauf: ab,
  };
}
