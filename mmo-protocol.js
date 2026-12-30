/* Universal MMO-Protokoll: gemeinsame Prüfung für Client und Server.
   Pflichttypen laut Auftrag: join, pos, quest, state.
   Hilfstypen: login, login_ok, join_ok, leave, error, ping, pong.
   Keine Sprach- oder öffentlichen Raumlisten. */
(function (root) {
  const TYPES = ['login', 'login_ok', 'join', 'join_ok', 'pos', 'quest', 'state', 'leave', 'error', 'ping', 'pong'];
  const GAMES = ['welt', 'grabenwacht', 'extraktion', 'strategie', 'stadt'];

  function isStr(v, max) {
    return typeof v === 'string' && v.length > 0 && v.length <= (max || 80);
  }
  function isNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }
  function cleanName(v) {
    return String(v || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 24);
  }
  function cleanInvite(v) {
    return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  function pruefe(msg) {
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return 'keine Nachricht';
    if (!TYPES.includes(msg.t)) return 'unbekannter Typ';
    if (msg.t === 'login') {
      if (!cleanName(msg.name)) return 'login: Name fehlt';
      if (msg.session != null && typeof msg.session !== 'string') return 'login: Sitzung ungültig';
      return null;
    }
    if (msg.t === 'login_ok') {
      if (!isStr(msg.session, 80) || !isStr(msg.playerId, 40)) return 'login_ok unvollständig';
      return null;
    }
    if (msg.t === 'join') {
      if (!isStr(msg.session, 80)) return 'join: Sitzung fehlt';
      if (!GAMES.includes(msg.game || 'welt')) return 'join: Spiel unbekannt';
      if (msg.invite != null && !cleanInvite(msg.invite) && msg.create !== true) return 'join: Einladung ungültig';
      return null;
    }
    if (msg.t === 'join_ok') {
      if (!isStr(msg.room, 40) || !isStr(msg.invite, 8) || !Array.isArray(msg.players)) return 'join_ok unvollständig';
      return null;
    }
    if (msg.t === 'pos') {
      if (!isNum(msg.x) || !isNum(msg.z)) return 'pos: x/z fehlen';
      if (msg.y != null && !isNum(msg.y)) return 'pos: y ungültig';
      if (msg.h != null && !isNum(msg.h)) return 'pos: h ungültig';
      return null;
    }
    if (msg.t === 'quest') {
      if (msg.missionIdx != null && !isNum(msg.missionIdx)) return 'quest: missionIdx ungültig';
      if (msg.missionCount != null && !isNum(msg.missionCount)) return 'quest: missionCount ungültig';
      if (msg.quests != null && (typeof msg.quests !== 'object' || Array.isArray(msg.quests))) return 'quest: quests ungültig';
      return null;
    }
    if (msg.t === 'state') {
      if (!GAMES.includes(msg.game)) return 'state: Spiel unbekannt';
      if (msg.data == null || typeof msg.data !== 'object') return 'state: data fehlt';
      return null;
    }
    if (msg.t === 'error') {
      if (!isStr(msg.msg, 160)) return 'error: msg fehlt';
      return null;
    }
    return null;
  }

  const api = { TYPES, GAMES, pruefe, cleanName, cleanInvite };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MMOProtocol = api;
})(typeof window !== 'undefined' ? window : globalThis);
