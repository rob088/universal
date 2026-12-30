/* galaxy-mmo-client.js
   WebSocket-Client für Universal-Koop.
   Ohne MMO_SERVER_URL bleibt alles solo und offline.
   Private Einladungsräume, Positions-Sync ca. 12 Hz, keine Sprache. */
(function (root) {
  const P = root.MMOProtocol;
  const HZ = 12;
  const listeners = { players: [], quest: [], state: [], status: [] };
  const state = {
    url: '',
    mode: 'solo',
    status: 'allein',
    session: null,
    playerId: null,
    name: '',
    room: null,
    invite: null,
    game: 'welt',
    world: 'heidelberg',
    players: {},
    lastQuest: null,
    lastState: null,
    ws: null,
    posTimer: null,
    pingTimer: null,
    getPos: null,
  };

  function emit(kind, payload) {
    (listeners[kind] || []).forEach((fn) => {
      try { fn(payload); } catch (e) { /* UI darf Sync nicht kippen */ }
    });
  }
  function setStatus(status, detail) {
    state.status = status;
    emit('status', { status, detail: detail || '', mode: state.mode, invite: state.invite, room: state.room });
  }
  function serverUrl() {
    return String(root.MMO_SERVER_URL || '').trim();
  }
  function others() {
    return Object.values(state.players).filter((p) => p.id !== state.playerId);
  }
  function player(id) {
    return state.players[id] || null;
  }
  function send(msg) {
    if (!state.ws || state.ws.readyState !== 1) return false;
    if (P && P.pruefe(msg)) return false;
    state.ws.send(JSON.stringify(msg));
    return true;
  }
  function stopLoops() {
    if (state.posTimer) { clearInterval(state.posTimer); state.posTimer = null; }
    if (state.pingTimer) { clearInterval(state.pingTimer); state.pingTimer = null; }
  }
  function startLoops() {
    stopLoops();
    state.posTimer = setInterval(() => {
      if (document.hidden || !state.room || typeof state.getPos !== 'function') return;
      const p = state.getPos();
      if (!p) return;
      send({
        t: 'pos',
        x: +p.x || 0,
        y: +p.y || 0,
        z: +p.z || 0,
        h: +p.h || 0,
        zone: p.zone || 'world',
        world: p.world || state.world,
        game: state.game,
      });
    }, Math.round(1000 / HZ));
    state.pingTimer = setInterval(() => send({ t: 'ping', t0: Date.now() }), 8000);
  }
  function applyPlayers(list) {
    const next = {};
    (list || []).forEach((p) => {
      if (!p || !p.id) return;
      next[p.id] = Object.assign({}, state.players[p.id] || {}, p);
    });
    state.players = next;
    emit('players', others());
  }
  function onMessage(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (P && P.pruefe(msg) && msg.t !== 'pos' && msg.t !== 'join_ok') {
      /* pos_batch kommt als state/players; einzelne pos vom Server trägt id */
    }
    if (msg.t === 'login_ok') {
      state.session = msg.session;
      state.playerId = msg.playerId;
      try { sessionStorage.setItem('u_mmo_session', msg.session); } catch (e) {}
      setStatus('angemeldet');
      return;
    }
    if (msg.t === 'join_ok') {
      state.room = msg.room;
      state.invite = msg.invite;
      state.game = msg.game || state.game;
      state.world = msg.world || state.world;
      state.mode = 'koop';
      applyPlayers(msg.players || []);
      if (msg.quest) {
        state.lastQuest = msg.quest;
        emit('quest', msg.quest);
      }
      if (msg.state) {
        state.lastState = msg.state;
        emit('state', msg.state);
      }
      setStatus('im Raum');
      startLoops();
      return;
    }
    if (msg.t === 'pos') {
      if (msg.players) applyPlayers(msg.players);
      else if (msg.id) {
        state.players[msg.id] = Object.assign({}, state.players[msg.id] || {}, msg);
        emit('players', others());
      }
      return;
    }
    if (msg.t === 'quest') {
      state.lastQuest = msg;
      emit('quest', msg);
      return;
    }
    if (msg.t === 'state') {
      state.lastState = msg;
      emit('state', msg);
      return;
    }
    if (msg.t === 'error') {
      setStatus('fehler', msg.msg);
      return;
    }
    if (msg.t === 'leave' && msg.id) {
      delete state.players[msg.id];
      emit('players', others());
    }
  }
  function connect() {
    const url = serverUrl();
    state.url = url;
    if (!url) {
      state.mode = 'solo';
      setStatus('allein', 'Kein Spielserver eingetragen. Du spielst allein.');
      return Promise.resolve(false);
    }
    if (state.ws && (state.ws.readyState === 0 || state.ws.readyState === 1)) return Promise.resolve(true);
    setStatus('verbinde');
    return new Promise((resolve) => {
      let settled = false;
      try {
        state.ws = new WebSocket(url);
      } catch (e) {
        setStatus('fehler', 'Server-Adresse ungültig');
        resolve(false);
        return;
      }
      state.ws.onopen = () => { if (!settled) { settled = true; resolve(true); } };
      state.ws.onerror = () => {
        setStatus('fehler', 'Spielserver nicht erreichbar');
        if (!settled) { settled = true; resolve(false); }
      };
      state.ws.onclose = () => {
        stopLoops();
        state.room = null;
        state.mode = serverUrl() ? 'getrennt' : 'solo';
        setStatus(serverUrl() ? 'getrennt' : 'allein');
      };
      state.ws.onmessage = (ev) => onMessage(ev.data);
    });
  }
  function waitFor(pred, ms) {
    return new Promise((resolve) => {
      const t0 = Date.now();
      const tick = () => {
        if (pred()) return resolve(true);
        if (Date.now() - t0 > ms) return resolve(false);
        setTimeout(tick, 40);
      };
      tick();
    });
  }
  async function login(name) {
    state.name = (P ? P.cleanName(name) : String(name || '').slice(0, 24)) || 'Gast';
    const ok = await connect();
    if (!ok) return false;
    let session = null;
    try { session = sessionStorage.getItem('u_mmo_session'); } catch (e) {}
    if (!send({ t: 'login', name: state.name, session: session || undefined })) return false;
    return waitFor(() => !!state.session, 2500);
  }
  async function createRoom(game, world) {
    if (!serverUrl()) return false;
    if (!state.session && !(await login(state.name || 'Gast'))) return false;
    state.game = game || 'welt';
    state.world = world || 'heidelberg';
    return send({ t: 'join', session: state.session, create: true, game: state.game, world: state.world });
  }
  async function joinRoom(invite, game, world) {
    if (!serverUrl()) return false;
    if (!state.session && !(await login(state.name || 'Gast'))) return false;
    const code = P ? P.cleanInvite(invite) : String(invite || '').toUpperCase();
    state.game = game || state.game;
    state.world = world || state.world;
    return send({ t: 'join', session: state.session, invite: code, game: state.game, world: state.world });
  }
  function leaveRoom() {
    send({ t: 'leave' });
    stopLoops();
    state.room = null;
    state.invite = null;
    state.players = {};
    state.mode = serverUrl() ? 'angemeldet' : 'solo';
    emit('players', []);
    setStatus(serverUrl() ? 'angemeldet' : 'allein');
  }
  function sendQuest(payload) {
    if (!state.room) return false;
    return send(Object.assign({ t: 'quest' }, payload || {}));
  }
  function sendState(game, data) {
    if (!state.room) return false;
    return send({ t: 'state', game: game || state.game, data: data || {} });
  }
  function on(kind, fn) {
    if (!listeners[kind]) listeners[kind] = [];
    listeners[kind].push(fn);
  }
  function bindPosition(fn) {
    state.getPos = fn;
  }

  root.GalaxyMMO = {
    HZ,
    state,
    others,
    player,
    connect,
    login,
    createRoom,
    joinRoom,
    leaveRoom,
    sendQuest,
    sendState,
    on,
    bindPosition,
    serverUrl,
    isOnline() { return !!(state.room && state.ws && state.ws.readyState === 1); },
  };

  if (!serverUrl()) setStatus('allein', 'Kein Spielserver eingetragen. Du spielst allein.');
})(window);
