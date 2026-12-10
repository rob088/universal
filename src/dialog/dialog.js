// Händler-Dialog: datengetriebene Gesprächs-Engine mit festen Antwortpfaden.
// Kein Server, keine KI, kein Mikrofon. Reine ES-Module, kein Build-Schritt.
// Inhalte (Bäume) sind reine Daten: siehe trader-dialog.js (Erde) und forum-tree.js (Antike).

const RES_NAMES = { holz: 'Holz', gold: 'Gold', fell: 'Felle', federn: 'Federn' };
const FIGURE_NAMES = { robinhood: 'Robin Hood', magiceric: 'Magic Eric', christine: 'Christine Fee', doris: 'Doris', siva: 'Siva', simon: 'Freund des Wassers' };
const LAUNCH_NEED = { fell: 3, trade: 1, holz: 5 };
const NUM_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };
const isTyping = (t) => !!(t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable));

const asArr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const num = (v) => (Number.isFinite(+v) ? +v : 0);

/** Werte, die in Texten als {name} eingesetzt werden können. */
export function dialogVars(s = {}) {
  const res = s.res || {}, total = s.total || {};
  const p = {
    fell: Math.min(LAUNCH_NEED.fell, num(total.fell)),
    trade: Math.min(LAUNCH_NEED.trade, num(s.trades)),
    holz: Math.min(LAUNCH_NEED.holz, num(total.holz)),
  };
  const fehlt = [];
  if (p.fell < LAUNCH_NEED.fell) fehlt.push(`${LAUNCH_NEED.fell - p.fell} ${(LAUNCH_NEED.fell - p.fell) > 1 ? 'Felle' : 'Fell'}`);
  if (p.trade < LAUNCH_NEED.trade) fehlt.push(`${LAUNCH_NEED.trade - p.trade} Handel`);
  if (p.holz < LAUNCH_NEED.holz) fehlt.push(`${LAUNCH_NEED.holz - p.holz} gesammeltes Holz`);
  return {
    holz: num(res.holz), gold: num(res.gold), fell: num(res.fell), federn: num(res.federn),
    gesammelt_holz: num(total.holz), gesammelt_fell: num(total.fell),
    handel: num(s.trades),
    raumschiff_fell: `${p.fell}/${LAUNCH_NEED.fell}`,
    raumschiff_handel: `${p.trade}/${LAUNCH_NEED.trade}`,
    raumschiff_holz: `${p.holz}/${LAUNCH_NEED.holz}`,
    raumschiff_fehlt: fehlt.length ? fehlt.join(', ') : 'nichts, alles beisammen',
    figur: FIGURE_NAMES[s.figure] || 'Reisende',
  };
}

function getPath(obj, path) {
  return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/**
 * Bedingung prüfen. Alle angegebenen Teile müssen zutreffen (UND).
 * Kurzformen: 'flagName'  oder  ['flagA', { not: 'flagB' }]
 * Objekt: { flag, not, figure, planet, res:{fell:2}, total:{holz:5}, trades:1, upg:'bogen', visited:'station', unlocked:'station', path:{'a.b':1} }
 *   not:      Flag(s) dürfen NICHT gesetzt sein
 *   notUnlocked: Eintrag in state.unlocked darf NICHT wahr sein
 *   figure:   eine Figuren-Kennung oder Liste
 *   res/total: Mindestmenge (Bestand / gesamt gesammelt)
 *   trades:   Mindestzahl Handel
 *   upg:      Ausrüstung vorhanden
 *   visited / unlocked: Eintrag in state.visited / state.unlocked ist wahr
 *   path:     beliebiger Pfad im Zustand, Mindestwert (Zahl) oder Gleichheit
 */
export function checkCond(cond, s = {}) {
  if (cond == null || cond === true) return true;
  if (cond === false) return false;
  if (typeof cond === 'string') return !!(s.flags && s.flags[cond]);
  if (Array.isArray(cond)) return cond.every((c) => checkCond(c, s));
  const flags = s.flags || {};
  if (cond.flag != null && !asArr(cond.flag).every((f) => flags[f])) return false;
  if (cond.not != null && asArr(cond.not).some((f) => flags[f])) return false;
  if (cond.figure != null && !asArr(cond.figure).includes(s.figure)) return false;
  if (cond.planet != null && !asArr(cond.planet).includes(s.planet)) return false;
  if (cond.res) for (const [k, n] of Object.entries(cond.res)) if (num((s.res || {})[k]) < n) return false;
  if (cond.total) for (const [k, n] of Object.entries(cond.total)) if (num((s.total || {})[k]) < n) return false;
  if (cond.trades != null && num(s.trades) < cond.trades) return false;
  if (cond.upg != null && !asArr(cond.upg).every((u) => (s.upg || []).includes(u))) return false;
  if (cond.notUnlocked != null && asArr(cond.notUnlocked).some((v) => s.unlocked && s.unlocked[v])) return false;
  if (cond.visited != null && !asArr(cond.visited).every((v) => s.visited && s.visited[v])) return false;
  if (cond.unlocked != null && !asArr(cond.unlocked).every((v) => s.unlocked && s.unlocked[v])) return false;
  if (cond.path) for (const [k, v] of Object.entries(cond.path)) {
    const got = getPath(s, k);
    if (typeof v === 'number') { if (num(got) < v) return false; } else if (got !== v) return false;
  }
  if (cond.all && !cond.all.every((c) => checkCond(c, s))) return false;
  if (cond.any && !cond.any.some((c) => checkCond(c, s))) return false;
  return true;
}

/** Text wählen: String, Liste von Varianten [{ when, text }] (erste passende) oder Funktion (state, vars) => string. */
function pickText(t, s, vars) {
  if (t == null) return '';
  if (typeof t === 'function') return String(t(s, vars) ?? '');
  if (Array.isArray(t)) {
    for (const v of t) if (typeof v === 'string') return v; else if (v && checkCond(v.when, s)) return pickText(v.text, s, vars);
    return '';
  }
  return String(t);
}

export function fillVars(text, vars) {
  return String(text).replace(/\{([a-z_]+)\}/gi, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Baum prüfen: fehlende Ziele, doppelte Optionen. Gibt Liste von Problemen zurück (leer = ok). */
export function validateTree(tree) {
  const problems = [];
  if (!tree || !tree.nodes) return ['Baum ohne "nodes"'];
  const has = (id) => Object.prototype.hasOwnProperty.call(tree.nodes, id);
  if (tree.start && !has(tree.start)) problems.push(`start "${tree.start}" fehlt`);
  for (const [id, n] of Object.entries(tree.nodes)) {
    for (const r of asArr(n.route)) if (r.goto && !has(r.goto)) problems.push(`${id}: route -> "${r.goto}" fehlt`);
    if (n.next && !has(n.next)) problems.push(`${id}: next -> "${n.next}" fehlt`);
    for (const o of asArr(n.options)) {
      if (o.next && !has(o.next)) problems.push(`${id}: Option "${o.text}" -> "${o.next}" fehlt`);
    }
  }
  return problems;
}

/**
 * Dialog erzeugen.
 * @param {object} o
 * @param {HTMLElement} [o.root=document.body]  Container für das Dialog-Element
 * @param {object} o.tree                      Dialogbaum (Daten)
 * @param {object|Function} [o.state]          Spielzustand oder Funktion, die ihn liefert
 * @param {Function} [o.onAction]              (action, ctx) für alle Aktionen/Hooks (trade, hint, mission, revealMapMarker, ...)
 * @param {object} [o.hooks]                   Spiel-Hooks: { revealMapMarker, enterOverviewMode, exitOverviewMode, ... }
 * @param {object} [o.chakras]                 chakras.js (für Effekt { unlockChakra: 'wurzel' })
 * @param {boolean} [o.sharedFlags=true]       Flags zusätzlich in state.flags des Spiels schreiben
 * @param {Function} [o.onOpen] [o.onClose] [o.onNode]
 * @param {boolean|number} [o.typewriter=true] Schreibeffekt (Zahl = ms pro Zeichen)
 * @param {Storage|null} [o.storage]           z. B. localStorage: merkt Flags und besuchte Knoten je Baum
 * @param {string} [o.storageKey='universal-dialog']
 */
export function createDialog(o = {}) {
  const root = o.root || document.body;
  const doc = root.ownerDocument || document;
  const win = doc.defaultView || window;
  let tree = o.tree;
  let open_ = false, currentId = null, typing = false, typeTimer = 0, fullText = '', shownLen = 0;
  const mem = {}; // Flags ohne Storage: { treeId: { flags:{}, seen:{} } }

  // ---------- DOM ----------
  const el = doc.createElement('div');
  el.className = 'udlg';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'false');
  el.innerHTML = `
    <div class="udlg-panel">
      <div class="udlg-head">
        <span class="udlg-speaker"></span>
        <span class="udlg-wallet" aria-label="Dein Vorrat"></span>
        <button type="button" class="udlg-x" aria-label="Gespräch beenden">✕</button>
      </div>
      <div class="udlg-text" aria-live="polite"><span class="udlg-typed"></span><span class="udlg-caret" aria-hidden="true"></span></div>
      <div class="udlg-progress" hidden></div>
      <div class="udlg-options" role="group" aria-label="Antworten"></div>
      <div class="udlg-keys" aria-hidden="true"><span><b>1–4</b> Antwort wählen</span><span><b>Esc</b> Beenden</span></div>
    </div>`;
  root.appendChild(el);
  const q = (s) => el.querySelector(s);
  const speakerEl = q('.udlg-speaker'), walletEl = q('.udlg-wallet'), textEl = q('.udlg-text'), typedEl = q('.udlg-typed');
  const optsEl = q('.udlg-options'), progEl = q('.udlg-progress'), panelEl = q('.udlg-panel');

  // ---------- Zustand ----------
  const getState = () => {
    const s = (typeof o.state === 'function' ? o.state() : o.state) || {};
    const store = bucket();
    // Flags aus dem Dialog (gemerkt) und aus dem Spielzustand zusammenführen; Spielzustand gewinnt nicht, beide zählen.
    const flags = { ...(store.flags || {}) };
    for (const [k, v] of Object.entries(s.flags || {})) if (v) flags[k] = true; // Vereinigung: gesetzt, wenn einer von beiden es setzt
    return { ...s, flags };
  };
  function treeId() { return (tree && tree.id) || 'dialog'; }
  function bucket() {
    const id = treeId();
    if (o.storage) {
      try { const all = JSON.parse(o.storage.getItem(o.storageKey || 'universal-dialog') || '{}'); return all[id] || { flags: {}, seen: {} }; } catch (_) { /* privat */ }
    }
    return mem[id] || (mem[id] = { flags: {}, seen: {} });
  }
  function saveBucket(b) {
    const id = treeId();
    if (o.storage) {
      try { const k = o.storageKey || 'universal-dialog'; const all = JSON.parse(o.storage.getItem(k) || '{}'); all[id] = b; o.storage.setItem(k, JSON.stringify(all)); return; } catch (_) { /* privat */ }
    }
    mem[id] = b;
  }
  function setFlag(name, value = true) {
    const b = bucket(); b.flags = b.flags || {};
    if (value) b.flags[name] = true; else delete b.flags[name];
    saveBucket(b);
    // Gemeinsame Flags (z. B. order_known) zusätzlich in den Spielzustand schreiben,
    // wenn das Spiel ein Objekt state.flags mitgibt. So sehen alle Dialogbäume dasselbe Flag.
    const s = typeof o.state === 'function' ? o.state() : o.state;
    if (o.sharedFlags !== false && s && typeof s === 'object') {
      if (!s.flags || typeof s.flags !== 'object') s.flags = {};
      if (value) s.flags[name] = true; else delete s.flags[name];
    }
  }

  // Spiel-Hooks: Aktionen, die das Spiel selbst umsetzen muss. Das Spiel übergibt sie als o.hooks = { name: fn }.
  function callHook(name, e, source) {
    const ctx = { tree, nodeId: currentId, source, state: getState(), dialog: api };
    const payload = { ...e, action: name };
    try {
      if (o.hooks && typeof o.hooks[name] === 'function') o.hooks[name](e, ctx);
      else if (o.onAction) o.onAction(payload, ctx);
    } catch (err) { console.error(`Dialog-Hook "${name}" fehlgeschlagen`, err); }
  }

  // ---------- Effekte ----------
  function runEffects(list, source) {
    let closeAfter = false;
    for (const e of asArr(list)) {
      if (!e) continue;
      if (typeof e === 'string') { setFlag(e); continue; }
      if (e.flag) setFlag(e.flag, e.value !== false);
      if (e.setFlag) setFlag(e.setFlag, e.value !== false);
      if (e.clearFlag) setFlag(e.clearFlag, false);
      for (const h of ['revealMapMarker', 'enterOverviewMode', 'exitOverviewMode']) { // reine Spiel-Hooks ohne "action"
        if (e[h] != null && e[h] !== false) callHook(h, e, source);
      }
      if (e.close) closeAfter = true;
      if (e.unlockChakra && o.chakras) {
        try {
          const fig = e.figure || getState().figure;
          const res = o.chakras.unlock(fig, e.unlockChakra);
          o.onAction && o.onAction({ ...e, action: 'unlockChakra', result: res }, { tree, nodeId: currentId, source, state: getState(), dialog: api });
        } catch (err) { console.error('Chakra freischalten fehlgeschlagen', err); }
      }
      if (e.action) {
        const ctx = { tree, nodeId: currentId, source, state: getState(), dialog: api };
        try {
          if (o.hooks && typeof o.hooks[e.action] === 'function') o.hooks[e.action](e, ctx);
          else if (o.onAction) o.onAction(e, ctx);
        } catch (err) { console.error('Dialog-Aktion fehlgeschlagen', err); }
        if (e.closeDialog !== false && (e.action === 'trade' || e.closeDialog)) closeAfter = true;
      }
    }
    return closeAfter;
  }

  // ---------- Knoten ----------
  function resolve(id, depth = 0) {
    const n = tree && tree.nodes && tree.nodes[id];
    if (!n) { console.warn(`Dialog: Knoten "${id}" fehlt in Baum "${treeId()}"`); return null; }
    if (n.route && depth < 20) {
      const s = getState();
      for (const r of asArr(n.route)) if (checkCond(r.when, s)) return resolve(r.goto, depth + 1);
      if (n.fallback) return resolve(n.fallback, depth + 1);
    }
    return { id, node: n };
  }

  function showNode(id) {
    const r = resolve(id);
    if (!r) { close(); return; }
    currentId = r.id;
    const n = r.node;
    const b = bucket(); b.seen = b.seen || {}; const firstTimeHere = !b.seen[r.id]; b.seen[r.id] = true; saveBucket(b);
    const s = getState();
    const vars = dialogVars(s);
    speakerEl.textContent = n.speaker || (tree && tree.speaker) || 'Händler';
    renderWallet(s);
    renderProgress(n.progress, s);

    let closeAfter = false;
    if (n.enter) closeAfter = runEffects(n.enter, 'enter') || closeAfter;
    if (firstTimeHere && n.once) closeAfter = runEffects(n.once, 'once') || closeAfter;

    fullText = fillVars(pickText(n.text, getState(), vars), vars);
    startTyping(fullText);
    renderOptions(n);
    el.dataset.node = r.id;
    o.onNode && o.onNode(r.id, n);
    if (closeAfter) close();
  }

  function renderWallet(s) {
    if (o.showWallet === false) { walletEl.hidden = true; return; }
    const res = s.res || {};
    walletEl.innerHTML = ['holz', 'gold', 'fell'].map((k) => `<span data-res="${k}"><i class="udlg-ico udlg-ico-${k}" aria-hidden="true"></i>${num(res[k])}<em>${RES_NAMES[k]}</em></span>`).join('');
  }

  function renderProgress(p, s) {
    if (!p) { progEl.hidden = true; return; }
    const v = dialogVars(s);
    const rows = [
      ['fell', 'Felle', v.raumschiff_fell],
      ['trade', 'Handel', v.raumschiff_handel],
      ['holz', 'Gesammeltes Holz', v.raumschiff_holz],
    ];
    progEl.hidden = false;
    progEl.innerHTML = `<div class="udlg-ptitle">Raumschiff-Start</div>` + rows.map(([k, lab, val]) => {
      const [a, b] = val.split('/').map(Number);
      return `<div class="udlg-prow${a >= b ? ' done' : ''}" data-prog="${k}"><span>${lab}</span><i><b style="width:${Math.round((a / b) * 100)}%"></b></i><em>${val}</em></div>`;
    }).join('');
  }

  function visibleOptions(n) {
    const s = getState();
    const list = asArr(n.options).filter((op) => !op.when || checkCond(op.when, s));
    // Ohne Optionen: automatisch „Weiter“, falls next gesetzt, sonst „Auf Wiedersehen“.
    if (!list.length) return [n.next ? { text: 'Weiter', next: n.next } : { text: 'Auf Wiedersehen', close: true }];
    if (list.length <= 4) return list;
    // Mehr als 4 sichtbar: Optionen mit keep: true bleiben, danach wird von hinten gekürzt (Tasten 1–4).
    const keep = list.filter((op) => op.keep);
    const rest = list.filter((op) => !op.keep);
    const out = new Set([...keep.slice(0, 4)]);
    for (const op of rest) { if (out.size >= 4) break; out.add(op); }
    return list.filter((op) => out.has(op));
  }

  function renderOptions(n) {
    const s = getState(); const vars = dialogVars(s);
    const list = visibleOptions(n);
    optsEl.innerHTML = '';
    list.forEach((op, i) => {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'udlg-opt' + (op.close ? ' udlg-opt-end' : '');
      b.dataset.i = String(i);
      const tag = op.tag ? `<em class="udlg-tag">${fillVars(op.tag, vars)}</em>` : '';
      b.innerHTML = `<span class="udlg-num" aria-hidden="true">${i + 1}</span><span class="udlg-label"></span>${tag}`;
      b.querySelector('.udlg-label').textContent = fillVars(pickText(op.text, s, vars), vars);
      b.addEventListener('click', (ev) => { ev.stopPropagation(); choose(i); });
      optsEl.appendChild(b);
    });
    optsEl._list = list;
  }

  // ---------- Schreibeffekt ----------
  function startTyping(text) {
    clearInterval(typeTimer);
    const speed = o.typewriter === false ? 0 : (typeof o.typewriter === 'number' ? o.typewriter : 18);
    const reduce = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!speed || reduce) { finishTyping(); return; }
    typing = true; shownLen = 0; typedEl.textContent = ''; textEl.classList.add('typing');
    typeTimer = setInterval(() => {
      shownLen += 1;
      typedEl.textContent = fullText.slice(0, shownLen);
      if (shownLen >= fullText.length) finishTyping();
    }, speed);
  }
  function finishTyping() {
    clearInterval(typeTimer); typing = false; typedEl.textContent = fullText; textEl.classList.remove('typing');
  }

  // ---------- Auswahl ----------
  function choose(i) {
    if (!open_) return;
    if (typing) finishTyping(); // Tipp auf eine Antwort zeigt den Text sofort ganz und wählt gleich
    const list = optsEl._list || [];
    const op = list[i];
    if (!op) return;
    const closeAfter = runEffects(op.effects, 'option');
    if (closeAfter || op.close) { close(); return; }
    if (op.next) { showNode(op.next); return; }
    // kein Ziel: zurück zum Anfang des Baums oder schließen
    if (tree.start) showNode(tree.start); else close();
  }

  // ---------- Tastatur ----------
  function onKey(e) {
    if (!open_ || isTyping(e.target)) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (e.code in NUM_KEYS) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) choose(NUM_KEYS[e.code]); return; }
    if (e.code === 'Enter' || e.code === 'Space') {
      if (typing) { e.preventDefault(); e.stopImmediatePropagation(); finishTyping(); return; }
      const list = optsEl._list || [];
      if (list.length === 1) { e.preventDefault(); e.stopImmediatePropagation(); choose(0); }
      return;
    }
    // Spielsteuerung im Gespräch nicht auslösen (E = Benutzen, F = Bogen, M = Karte)
    if (/^(Key[WASDEFM]|Arrow)/.test(e.code)) { e.stopImmediatePropagation(); if (e.code !== 'KeyW' && e.code !== 'KeyA' && e.code !== 'KeyS' && e.code !== 'KeyD') e.preventDefault(); }
  }

  textEl.addEventListener('click', () => { if (typing) finishTyping(); });
  q('.udlg-x').addEventListener('click', (e) => { e.stopPropagation(); close(); });
  // Tippen auf den Hintergrund (neben dem Panel) beendet das Gespräch
  el.addEventListener('click', (e) => { if (e.target === el) close(); });

  // ---------- Öffnen / Schließen ----------
  function open(nodeId) {
    if (!tree) { console.warn('Dialog: kein Baum gesetzt'); return; }
    open_ = true;
    el.hidden = false;
    doc.body.classList.add('udlg-open');
    win.addEventListener('keydown', onKey, true); // Capture: vor der Spielsteuerung
    el.classList.toggle('udlg-frei', !!(tree && tree.anzeige === 'frei')); // V6: freie Darstellung (Sokrates): Hintergrund weich, Text ohne Box
    requestAnimationFrame(() => el.classList.add('on'));
    showNode(nodeId || (tree && tree.start) || Object.keys(tree.nodes)[0]);
    o.onOpen && o.onOpen(api);
  }
  function close() {
    if (!open_) return;
    open_ = false; finishTyping();
    el.classList.remove('on');
    doc.body.classList.remove('udlg-open');
    win.removeEventListener('keydown', onKey, true);
    setTimeout(() => { if (!open_) el.hidden = true; }, 220);
    o.onClose && o.onClose(api);
  }

  const api = {
    open, close,
    get isOpen() { return open_; },
    get nodeId() { return currentId; },
    get tree() { return tree; },
    setTree(t) { tree = t; if (open_) showNode(t.start); },
    setState(s) { o.state = s; if (open_ && currentId) showNode(currentId); },
    refresh() { if (open_ && currentId) { const wasTyping = typing; renderWallet(getState()); if (!wasTyping) { /* nur Anzeige */ } } },
    getFlags() { return { ...bucket().flags }; },
    setFlag,
    resetMemory(allTrees = false) {
      if (!allTrees) { saveBucket({ flags: {}, seen: {} }); return; }
      for (const k of Object.keys(mem)) delete mem[k];
      if (o.storage) { try { o.storage.removeItem(o.storageKey || 'universal-dialog'); } catch (_) { /* privat */ } }
    },
    choose,
    skipTyping: finishTyping,
    element: el,
    destroy() { close(); el.remove(); },
  };
  return api;
}
