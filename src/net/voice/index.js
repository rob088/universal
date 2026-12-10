// V6 · Team-Sprachchat, Client-Seite (hinter voice.enabled = false). Kein externer Dienst, keine Adressen, kein Konto.
// - Push-to-talk: Taste aus voice.json (Standard X; S bleibt Bewegung) oder Mikrofon-Knopf (Touch). Ereignis team:sprechen { aktiv } über die Netcode-Grenze.
// - Mikrofon nur, solange gedrückt (Spur an/aus); Erlaubnis einmalig über einen deutschen Erklär-Bildschirm.
// - WebRTC Peer-to-Peer (Mesh bis meshMaxTeilnehmer). Signalisierung (voice:angebot/antwort/ice) läuft über den Netcode-Kanal des Spiels (austauschbare Schnittstelle).
import KONFIG from './voice.json' with { type: 'json' };

export { KONFIG };
export const ERLAUBNIS = 'universal-mikrofon-1'; // 'ja' | 'nein'

/** Signalisierung als Schnittstelle: { send(typ, daten), on(typ, f) }. Im Spiel: der Netcode-Kanal; im Test: lokale Schleife. */
export function lokaleSignalisierung() {
  const h = new Map(); const peers = [];
  const mk = () => { const me = { on: (t, f) => { (h.get(me) || h.set(me, new Map()).get(me)).set(t, f); }, send: (t, d) => { for (const p of peers) if (p !== me) { const f = (h.get(p) || new Map()).get(t); if (f) setTimeout(() => f(d), 0); } } }; peers.push(me); return me; };
  return { mk };
}

/** Eine Peer-Verbindung (WebRTC). stream: lokale Audiospur (im Test künstlich, im Spiel Mikrofon). */
export function createPeer({ signal, id, ziel, stream, anrufer }) {
  const pc = new RTCPeerConnection({ iceServers: KONFIG.iceServer });
  if (stream) for (const t of stream.getTracks()) pc.addTrack(t, stream);
  const api = { pc, eingehend: null, get zustand() { return pc.connectionState; } };
  pc.onicecandidate = (e) => { if (e.candidate) signal.send('voice:ice', { von: id, an: ziel, kandidat: e.candidate.toJSON() }); };
  pc.ontrack = (e) => { api.eingehend = e.streams[0] || new MediaStream([e.track]); };
  signal.on('voice:angebot', async (d) => { if (d.an !== id) return; await pc.setRemoteDescription(d.sdp); const a = await pc.createAnswer(); await pc.setLocalDescription(a); signal.send('voice:antwort', { von: id, an: d.von, sdp: pc.localDescription.toJSON() }); });
  signal.on('voice:antwort', async (d) => { if (d.an !== id) return; await pc.setRemoteDescription(d.sdp); });
  signal.on('voice:ice', async (d) => { if (d.an !== id) return; try { await pc.addIceCandidate(d.kandidat); } catch (_) { /* spät */ } });
  api.start = async () => { if (!anrufer) return; const o = await pc.createOffer(); await pc.setLocalDescription(o); signal.send('voice:angebot', { von: id, an: ziel, sdp: pc.localDescription.toJSON() }); };
  api.schliessen = () => pc.close();
  return api;
}

/** Lokaler Schleifentest: zwei Peers im selben Tab, künstlicher Ton (kein Mikrofon). Ergebnis { verbunden, ton }. */
export async function loopbackTest(ms = 8000) {
  const ac = new AudioContext(); const osc = ac.createOscillator(); const dst = ac.createMediaStreamDestination(); osc.connect(dst); osc.start();
  const sig = lokaleSignalisierung(); const sa = sig.mk(), sb = sig.mk();
  const a = createPeer({ signal: sa, id: 'a', ziel: 'b', stream: dst.stream, anrufer: true });
  const b = createPeer({ signal: sb, id: 'b', ziel: 'a', stream: null });
  b.pc.addTransceiver('audio', { direction: 'recvonly' });
  await a.start();
  const t0 = performance.now();
  while (performance.now() - t0 < ms && !(a.zustand === 'connected' && b.eingehend)) await new Promise((r) => setTimeout(r, 100));
  const out = { verbunden: a.zustand === 'connected' || b.zustand === 'connected', ton: !!(b.eingehend && b.eingehend.getAudioTracks().length), zustand: [a.zustand, b.zustand] };
  a.schliessen(); b.schliessen(); osc.stop(); ac.close();
  return out;
}

const CSS = `.v6ptt{position:fixed;top:calc(env(safe-area-inset-top,0px) + 70px);left:50%;transform:translateX(-50%);z-index:30;padding:6px 14px;border-radius:999px;background:rgba(200,40,40,.85);color:#fff;font:600 14px system-ui,sans-serif;pointer-events:none}
.v6ptt[hidden]{display:none}#v6mic{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.7);padding:16px;font-family:system-ui,sans-serif;color:#f3efe4}
#v6mic[hidden]{display:none}#v6mic .box{max-width:420px;background:rgba(18,22,32,.95);border:1px solid rgba(201,167,90,.45);border-radius:18px;padding:20px;text-align:center}
#v6mic button{min-height:46px;margin:6px;padding:10px 18px;border-radius:999px;border:1px solid #c9a75a;background:rgba(201,167,90,.15);color:#f3e6c0;font:inherit;cursor:pointer}`;

/** Push-to-talk im Spiel. Ohne voice.enabled bleibt alles aus (kein Knopf, keine Taste, kein Mikrofon). */
export function createVoice(kit, o) {
  const { kanal } = o; const api = { aktiv: false, an: !!KONFIG.enabled, taste: KONFIG.pttTaste, spur: null };
  if (!api.an) return api;
  if (!document.getElementById('v6voice-css')) { const st = document.createElement('style'); st.id = 'v6voice-css'; st.textContent = CSS; document.head.appendChild(st); }
  const zeiger = document.createElement('div'); zeiger.className = 'v6ptt'; zeiger.hidden = true; zeiger.textContent = 'Sprechen …'; document.body.appendChild(zeiger);
  const erlaubt = () => { try { return localStorage.getItem(ERLAUBNIS) === 'ja'; } catch (_) { return false; } };
  // Einmaliger Erklär-Bildschirm: löst die Abfrage des Browsers aus (Browser fragen erst beim ersten Gebrauch, nicht beim Herunterladen)
  function erklaeren() {
    const el = document.createElement('div'); el.id = 'v6mic';
    el.innerHTML = '<div class="box"><p>Für den Team-Sprachchat braucht das Spiel dein Mikrofon. Es ist nur an, solange du die Sprechtaste hältst, und nur deine Freunde in dieser Welt hören dich.</p><button type="button" data-a="ja">Mikrofon erlauben</button><button type="button" data-a="nein">Später</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', async (e) => { const b = e.target.closest('[data-a]'); if (!b) return; let r = 'nein';
      if (b.dataset.a === 'ja') { try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); r = 'ja'; } catch (_) { r = 'nein'; } }
      try { localStorage.setItem(ERLAUBNIS, r); } catch (_) { /* privat */ } el.remove(); });
  }
  async function setzen(an) {
    if (an === api.aktiv) return; api.aktiv = an; zeiger.hidden = !an;
    if (an && erlaubt()) { try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); api.spur = s.getAudioTracks()[0]; } catch (_) { api.spur = null; } }
    if (!an && api.spur) { api.spur.stop(); api.spur = null; } // Mikrofon nur solange gedrückt
    kanal.send('team:sprechen', { aktiv: an }); kit.events.emit('team:sprechen', { aktiv: an });
  }
  addEventListener('keydown', (e) => { if (e.code === api.taste && !e.repeat && kit.input.enabled) { if (!erlaubt()) erklaeren(); else setzen(true); } });
  addEventListener('keyup', (e) => { if (e.code === api.taste) setzen(false); });
  addEventListener('blur', () => setzen(false));
  const acts = document.querySelector('.uvt-acts');
  if (acts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'uvt-glass v4-btn'; b.dataset.v6 = 'sprechen'; b.textContent = 'Sprechen'; b.setAttribute('aria-label', 'Sprechen (gedrückt halten)');
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!erlaubt()) erklaeren(); else setzen(true); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => setzen(false)); acts.appendChild(b); }
  api.setzen = setzen; api.erklaeren = erklaeren;
  return api;
}
