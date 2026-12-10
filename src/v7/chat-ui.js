// V7 · Chat-Fenster im Comic-Stil: Schnellsätze, Emotes und Freitext (rein lokal). Alle Texte gehen nur über textContent
// bzw. Canvas-fillText in die Seite (nie als HTML). Kein Netz, kein Speichern: der Verlauf endet mit der Sitzung.
import { createChat, PHRASEN, EMOTES, MAX_ZEICHEN } from './chat.js';
import { zeichneEmote } from './spiel.js';
import { bilderFuer, INK } from './zeichnen.js';
import { nameVon } from './regeln.js';

const NAME = (a) => (a === 'spieler' ? 'Du' : nameVon(a) || a);

export function createChatFenster(wurzel, { spiel, onAuf, onZu, onDialog }) {
  const chat = createChat({ gruppe: spiel.gruppe });
  const el = document.createElement('div'); el.className = 'v7-chat'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Chat');
  el.innerHTML = '<div class="v7-chat-kopf"><canvas width="64" height="64"></canvas><b></b><span class="v7-chat-hinweis">Chat bleibt auf diesem Gerät</span><button type="button" class="v7-chat-x" aria-label="Chat schließen">✕</button></div>'
    + '<div class="v7-chat-log" aria-live="polite"></div><div class="v7-chat-phrasen"></div><div class="v7-chat-emotes"></div>'
    + `<form class="v7-chat-form" autocomplete="off" novalidate><input type="text" name="nachricht" maxlength="${MAX_ZEICHEN}" enterkeyhint="send" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Schreib etwas …" aria-label="Nachricht"><span class="v7-chat-rest"></span><button type="submit" class="v7-chat-senden">Senden</button></form>`;
  wurzel.appendChild(el);
  const kopfName = el.querySelector('.v7-chat-kopf b'), log = el.querySelector('.v7-chat-log'), phr = el.querySelector('.v7-chat-phrasen'), emo = el.querySelector('.v7-chat-emotes');
  const form = el.querySelector('form'), feld = form.querySelector('input'), rest = form.querySelector('.v7-chat-rest');
  let partnerEnt = null; let zuT = null;

  for (const p of PHRASEN) { const k = document.createElement('button'); k.type = 'button'; k.className = 'v7-chat-phrase'; k.dataset.phrase = p.id; k.textContent = p.text; k.addEventListener('click', (e) => { e.stopPropagation(); api.phrase(p.id); }); phr.appendChild(k); }
  const huette = document.createElement('button'); huette.type = 'button'; huette.className = 'v7-chat-phrase v7-chat-dialog'; huette.textContent = 'Über die Hütte reden'; huette.hidden = true;
  huette.addEventListener('click', (e) => { e.stopPropagation(); const a = chat.partner; api.zu(); onDialog && onDialog(a); }); phr.appendChild(huette);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const m of EMOTES) {
    const k = document.createElement('button'); k.type = 'button'; k.className = 'v7-chat-emote'; k.dataset.emote = m.id; k.setAttribute('aria-label', m.name); k.title = m.name;
    const cv = document.createElement('canvas'); cv.width = 36 * dpr; cv.height = 36 * dpr; const x = cv.getContext('2d'); x.scale(dpr * 1.25, dpr * 1.25); x.translate(14.4, 14.4); x.lineJoin = 'round'; x.lineCap = 'round'; zeichneEmote(x, m.id);
    k.appendChild(cv); k.addEventListener('click', (e) => { e.stopPropagation(); api.emote(m.id); }); emo.appendChild(k);
  }
  const zeigeRest = () => { const n = Array.from(feld.value).length; rest.textContent = n > MAX_ZEICHEN - 30 ? String(MAX_ZEICHEN - n) : ''; };
  feld.addEventListener('input', zeigeRest);
  feld.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { feld.blur(); api.zu(); } });
  feld.addEventListener('focus', () => document.body.classList.add('v7-tippt'));
  feld.addEventListener('blur', () => document.body.classList.remove('v7-tippt'));
  form.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); api.frei(feld.value); feld.value = ''; zeigeRest(); });
  el.querySelector('.v7-chat-x').addEventListener('click', (e) => { e.stopPropagation(); api.zu(); });
  el.addEventListener('pointerdown', (e) => e.stopPropagation());

  // Bildschirmtastatur: Fenster bleibt über der Tastatur (visualViewport), das Spielfeld verschiebt sich nicht
  const vv = window.visualViewport;
  const tastatur = () => { const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; wurzel.style.setProperty('--kb', Math.round(kb) + 'px'); window.scrollTo(0, 0); };
  if (vv) { vv.addEventListener('resize', tastatur); vv.addEventListener('scroll', tastatur); }

  function zeile(e) {
    const d = document.createElement('div'); d.className = 'v7-chat-zeile' + (e.wer === 'spieler' ? ' ich' : '');
    const b = document.createElement('b'); b.textContent = NAME(e.wer) + ': ';
    const t = document.createElement('span'); t.textContent = e.emote ? '[' + (EMOTES.find((m) => m.id === e.emote) || {}).name + ']' : e.text;
    d.append(b, t); log.appendChild(d); while (log.children.length > 40) log.firstChild.remove(); log.scrollTop = log.scrollHeight;
  }
  function zeigen(r) {
    if (!r) return null;
    zeile(r.spieler); spiel.sage('spieler', r.spieler);
    const partner = chat.partner;
    setTimeout(() => { if (chat.partner !== partner && r.aktion !== 'zu') return; zeile(r.antwort); spiel.sage(partner, r.antwort); }, 550);
    if (r.aktion === 'zu') { clearTimeout(zuT); zuT = setTimeout(() => api.zu(), 1300); }
    return r;
  }
  const api = {
    el, chat,
    get offen() { return !el.hidden; },
    get partner() { return chat.partner; },
    auf(art) {
      clearTimeout(zuT); chat.oeffnen(art); partnerEnt = spiel.figurEnt(art);
      if (partnerEnt && !partnerEnt.fuehrer) { partnerEnt.ziel = null; partnerEnt.warte = 1e9; partnerEnt.laeuft = false; }
      kopfName.textContent = NAME(art); huette.hidden = art !== 'magiceric';
      const c = el.querySelector('.v7-chat-kopf canvas'); const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); const b = bilderFuer(art, 1.9).vorn[0]; x.drawImage(b.c, 32 - b.ox, 32 - b.oy + 64);
      log.textContent = ''; for (const e of chat.verlauf.slice(-12)) zeile(e); // Verlauf dieser Sitzung
      el.hidden = false; document.body.classList.add('v7-chat-offen'); onAuf && onAuf(art);
    },
    zu() {
      if (el.hidden) return; clearTimeout(zuT);
      if (partnerEnt && !partnerEnt.fuehrer) partnerEnt.warte = 1; partnerEnt = null;
      chat.schliessen(); el.hidden = true; feld.blur(); document.body.classList.remove('v7-chat-offen', 'v7-tippt'); onZu && onZu();
    },
    phrase: (id) => zeigen(chat.phrase(id)),
    emote: (id) => zeigen(chat.emote(id)),
    frei: (t) => zeigen(chat.frei(t)),
    feld,
  };
  return api;
}
export { INK };
