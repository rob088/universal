# Universal Koop · Sync-Nachrichten

Stand 30.12.2026. Der Client heißt `galaxy-mmo-client.js`. Die Server-Adresse steht in `mmo-config.js` als `MMO_SERVER_URL`. Ist der Wert leer, bleibt jedes Spiel solo und offline.

Der Server ist ein eigenes Node-Projekt unter `mmo-server/`. GitHub Pages liefert nur die statische Seite aus.

## Grundsätze

- Nur private Einladungsräume. Es gibt keine öffentliche Raumliste.
- Kein öffentlicher Sprachchat und keine Voice-Nachrichten.
- Räume gelten je Welt und Spiel (`welt`, `grabenwacht`, `extraktion`, `strategie`, `stadt`).
- Positionen gehen mit etwa 12 Hz raus.
- Ohne Server-URL verbindet der Client nicht.

## Ablauf

1. Client öffnet WebSocket zu `MMO_SERVER_URL`.
2. `login` mit Anzeigename und optionaler Sitzung.
3. Server antwortet `login_ok`.
4. `join` mit `create: true` oder mit Einladungscode.
5. Server antwortet `join_ok` inklusive Spielerliste, Queststand und letztem `state`.
6. Danach laufen `pos`, `quest` und `state`.

## Nachrichten

Jede Nachricht ist JSON mit Feld `t`.

### login

Client → Server.

```json
{ "t": "login", "name": "Robin", "session": "s_optional" }
```

### login_ok

Server → Client.

```json
{ "t": "login_ok", "session": "s_abc", "playerId": "p_abc", "name": "Robin" }
```

### join

Client → Server. Raum anlegen oder per Einladung beitreten.

```json
{ "t": "join", "session": "s_abc", "create": true, "game": "welt", "world": "heidelberg" }
```

```json
{ "t": "join", "session": "s_abc", "invite": "K7M2PQ", "game": "welt", "world": "heidelberg" }
```

### join_ok

Server → Client.

```json
{
  "t": "join_ok",
  "room": "r_abc",
  "invite": "K7M2PQ",
  "game": "welt",
  "world": "heidelberg",
  "players": [{ "id": "p_abc", "name": "Robin", "x": 0, "z": 18, "zone": "world" }],
  "quest": { "t": "quest", "missionIdx": 0, "missionCount": 0, "quests": {} },
  "state": null
}
```

### pos

Client → Server, eigene Lage. Server → Raum, gesammelte Liste mit etwa 12 Hz.

```json
{ "t": "pos", "x": 12.4, "y": 1.2, "z": 18.0, "h": 0.4, "zone": "world", "world": "heidelberg", "game": "welt" }
```

```json
{ "t": "pos", "players": [{ "id": "p_abc", "name": "Robin", "x": 12.4, "z": 18.0, "h": 0.4, "zone": "world" }] }
```

Die Karte und die Minimap zeichnen die anderen Spieler aus dieser Liste. „Zu Spieler reisen“ nutzt deren letzte `x`/`z`.

### quest

Gemeinsamer Story- und Auftragsfortschritt. Der Server nimmt den höheren Stand.

```json
{
  "t": "quest",
  "missionIdx": 2,
  "missionCount": 1,
  "quests": { "q_combo": { "count": 2, "claimed": false } }
}
```

Münzen bleiben lokal, damit niemand doppelt belohnt wird.

### state

Gemeinsamer Mini-Spiel-Stand, zum Beispiel Flaggen in Grabenwacht oder Extraktion.

```json
{ "t": "state", "game": "grabenwacht", "data": { "flags": [0, 1, 0], "score": { "blau": 1, "rot": 0 } } }
```

### leave / error / ping / pong

```json
{ "t": "leave" }
{ "t": "error", "msg": "Einladung ungültig oder Raum geschlossen" }
{ "t": "ping", "t0": 0 }
{ "t": "pong", "t0": 0 }
```

## Server starten

```bash
cd mmo-server
npm install
MMO_PORT=8787 npm start
```

Danach in `mmo-config.js` setzen:

```js
window.MMO_SERVER_URL = 'ws://127.0.0.1:8787';
```

Für die Live-Seite später eine `wss://`-Adresse eintragen. Solange der Wert leer bleibt, ändert sich das Live-Spiel nicht.

## Client-API

`window.GalaxyMMO`:

- `login(name)`, `createRoom(game, world)`, `joinRoom(invite, game, world)`, `leaveRoom()`
- `others()`, `player(id)`, `bindPosition(fn)`
- `sendQuest(payload)`, `sendState(game, data)`
- Ereignisse: `players`, `quest`, `state`, `status`
