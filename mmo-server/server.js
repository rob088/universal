#!/usr/bin/env node
/* Universal MMO-Server: Sitzungs-Login, private Einladungsräume je Welt,
   Positions-Sync ca. 12 Hz. Keine öffentlichen Räume, keine Sprache. */
'use strict';

const http = require('http');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const P = require('../mmo-protocol.js');

const PORT = Number(process.env.MMO_PORT || 8787);
const POS_HZ = 12;
const sessions = new Map();
const rooms = new Map();

function id(prefix) {
  return prefix + crypto.randomBytes(6).toString('hex');
}
function inviteCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += abc[crypto.randomInt(abc.length)];
  return s;
}
function send(ws, msg) {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}
function roomPlayers(room) {
  return [...room.players.values()].map((p) => ({
    id: p.id,
    name: p.name,
    x: p.x, y: p.y, z: p.z, h: p.h,
    zone: p.zone, world: p.world, game: p.game,
  }));
}
function broadcast(room, msg, exceptId) {
  for (const p of room.players.values()) {
    if (exceptId && p.id === exceptId) continue;
    send(p.ws, msg);
  }
}
function leaveRoom(player) {
  if (!player.roomId) return;
  const room = rooms.get(player.roomId);
  player.roomId = null;
  if (!room) return;
  room.players.delete(player.id);
  broadcast(room, { t: 'leave', id: player.id });
  if (!room.players.size) rooms.delete(room.id);
}

function mergeQuest(room, incoming) {
  const cur = room.quest || { missionIdx: 0, missionCount: 0, quests: {} };
  const next = {
    t: 'quest',
    missionIdx: Math.max(cur.missionIdx || 0, incoming.missionIdx || 0),
    missionCount: (incoming.missionIdx || 0) > (cur.missionIdx || 0)
      ? (incoming.missionCount || 0)
      : Math.max(cur.missionCount || 0, incoming.missionCount || 0),
    quests: Object.assign({}, cur.quests || {}),
  };
  const src = incoming.quests || {};
  for (const [qid, st] of Object.entries(src)) {
    const prev = next.quests[qid] || { count: 0, claimed: false };
    next.quests[qid] = {
      count: Math.max(prev.count || 0, (st && st.count) || 0),
      claimed: !!(prev.claimed || (st && st.claimed)),
    };
  }
  room.quest = next;
  return next;
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, sessions: sessions.size, hz: POS_HZ }));
    return;
  }
  res.writeHead(404);
  res.end('Universal MMO');
});

const wss = new WebSocketServer({ server });
wss.on('connection', (ws) => {
  const player = {
    id: id('p_'),
    name: 'Gast',
    session: null,
    roomId: null,
    ws,
    x: 0, y: 0, z: 18, h: 0,
    zone: 'world', world: 'heidelberg', game: 'welt',
  };

  ws.on('message', (buf) => {
    let msg;
    try { msg = JSON.parse(String(buf)); } catch (e) {
      send(ws, { t: 'error', msg: 'Nachricht ist kein JSON' });
      return;
    }
    const err = P.pruefe(msg);
    if (err && msg.t !== 'leave' && msg.t !== 'ping') {
      send(ws, { t: 'error', msg: err });
      return;
    }
    if (msg.t === 'ping') {
      send(ws, { t: 'pong', t0: msg.t0 || 0 });
      return;
    }
    if (msg.t === 'login') {
      const name = P.cleanName(msg.name) || 'Gast';
      let session = typeof msg.session === 'string' ? msg.session : '';
      if (!session || !sessions.has(session)) session = id('s_');
      player.name = name;
      player.session = session;
      sessions.set(session, { playerId: player.id, name });
      send(ws, { t: 'login_ok', session, playerId: player.id, name });
      return;
    }
    if (!player.session) {
      send(ws, { t: 'error', msg: 'Zuerst anmelden' });
      return;
    }
    if (msg.t === 'join') {
      leaveRoom(player);
      let room = null;
      if (msg.create) {
        let invite = inviteCode();
        while ([...rooms.values()].some((r) => r.invite === invite)) invite = inviteCode();
        room = {
          id: id('r_'),
          invite,
          game: msg.game || 'welt',
          world: msg.world || 'heidelberg',
          players: new Map(),
          quest: { t: 'quest', missionIdx: 0, missionCount: 0, quests: {} },
          state: null,
        };
        rooms.set(room.id, room);
      } else {
        const invite = P.cleanInvite(msg.invite);
        room = [...rooms.values()].find((r) => r.invite === invite);
        if (!room) {
          send(ws, { t: 'error', msg: 'Einladung ungültig oder Raum geschlossen' });
          return;
        }
        if (room.players.size >= 8) {
          send(ws, { t: 'error', msg: 'Raum ist voll' });
          return;
        }
      }
      player.roomId = room.id;
      player.game = room.game;
      player.world = room.world;
      room.players.set(player.id, player);
      send(ws, {
        t: 'join_ok',
        room: room.id,
        invite: room.invite,
        game: room.game,
        world: room.world,
        players: roomPlayers(room),
        quest: room.quest,
        state: room.state,
      });
      broadcast(room, { t: 'pos', players: roomPlayers(room) }, player.id);
      return;
    }
    if (!player.roomId) {
      send(ws, { t: 'error', msg: 'Kein Raum' });
      return;
    }
    const room = rooms.get(player.roomId);
    if (!room) return;
    if (msg.t === 'pos') {
      player.x = msg.x; player.z = msg.z;
      player.y = msg.y || 0; player.h = msg.h || 0;
      player.zone = msg.zone || player.zone;
      player.world = msg.world || player.world;
      player.game = msg.game || player.game;
      return;
    }
    if (msg.t === 'quest') {
      const quest = mergeQuest(room, msg);
      broadcast(room, quest);
      return;
    }
    if (msg.t === 'state') {
      room.state = { t: 'state', game: msg.game, data: msg.data, from: player.id };
      broadcast(room, room.state, player.id);
      return;
    }
    if (msg.t === 'leave') leaveRoom(player);
  });

  ws.on('close', () => {
    leaveRoom(player);
    if (player.session) sessions.delete(player.session);
  });
});

setInterval(() => {
  for (const room of rooms.values()) {
    if (!room.players.size) continue;
    broadcast(room, { t: 'pos', players: roomPlayers(room) });
  }
}, Math.round(1000 / POS_HZ));

server.listen(PORT, '0.0.0.0', () => {
  console.log('Universal MMO auf Port ' + PORT + ' · privat · ' + POS_HZ + ' Hz');
});
