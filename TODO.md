# Integration TODO

Checklist for wiring the real Python API into the UI. Items are ordered by dependency — work top to bottom within each section.

---

## 1. Environment

**UI** — create `.env.local` in the project root:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

**API** — create a `.env` in the Python project:
```
SECRET_KEY=<random 32+ byte string>   # used to sign player tokens
CORS_ORIGIN=http://localhost:3000
```

---

## 2. Python API

### 2a. Project setup

- [ ] Create a new Python project (recommended: `uv init` or `poetry new`)
- [ ] Install dependencies: `fastapi`, `uvicorn[standard]`, `python-jose[cryptography]`
- [ ] Create `main.py` with a basic FastAPI app and CORS middleware allowing `CORS_ORIGIN`
- [ ] Verify `uvicorn main:app --reload` starts with no errors

### 2b. Data models

Create Pydantic models to represent game state. These are the source of truth — the
shapes defined in `lib/types.ts` must match what the server serializes.

- [ ] `Player` — `id: str`, `name: str`, `symbol: Literal["X", "O"]`
- [ ] `GameState` — `code`, `status`, `board` (list of 9 nullables), `players`, `current_turn_player_id`, `winner`
- [ ] `CreateGameRequest` — `player_name: str`
- [ ] `JoinGameRequest` — `player_name: str`
- [ ] `ClientMessage` — `type: Literal["make_move", "request_rematch"]`, `payload: dict`
- [ ] `ServerMessage` — `type: str`, `payload: dict`

### 2c. In-memory game store

For the initial version, keep all game state in a module-level dict. Add a database later if persistence is needed.

- [ ] `games: dict[str, GameState] = {}`
- [ ] `connections: dict[str, list[WebSocket]] = {}` — maps game code → list of active sockets (max 2)
- [ ] Helper: `generate_code()` — random 6-char alphanumeric, checks for collisions
- [ ] Helper: `generate_player_id()` — UUID4
- [ ] Helper: `broadcast(code, message)` — sends a `ServerMessage` to every socket in `connections[code]`

### 2d. Player tokens (security)

Tokens let the WS endpoint verify who is connecting without a login system.
A player receives their token from the HTTP endpoint and presents it on WS connect.

- [ ] `create_player_token(game_code, player_id) -> str` — sign a JWT with `SECRET_KEY`, include `game_code`, `player_id`, and `exp` (e.g. 2 hours)
- [ ] `verify_player_token(token) -> dict` — verify signature and expiry, return claims; raise `HTTPException(401)` on failure

### 2e. HTTP endpoints

- [ ] `POST /games`
  - Validate request body (`player_name` non-empty, max length)
  - Generate `game_code` and `player_id`
  - Build initial `GameState`: `status="waiting"`, blank board, one player (symbol `"X"`)
  - Store in `games` dict
  - Return `{ game_code, player_id, player_symbol: "X", player_token }`

- [ ] `POST /games/{code}/join`
  - Look up game by code — return `404` if not found
  - Return `409` if `status != "waiting"` or `len(players) >= 2`
  - Generate `player_id` for joiner (symbol `"O"`)
  - Add player to `GameState`; do **not** set status to `"playing"` yet — wait until both WS connections are open (see 2f)
  - Return `{ game_code, player_id, player_symbol: "O", player_token }`

### 2f. WebSocket endpoint

`WS /games/{code}/ws?token=<jwt>`

- [ ] Verify token via `verify_player_token`; close with code `4001` if invalid
- [ ] Confirm `code` in token matches path param; close with `4001` if mismatch
- [ ] Confirm game exists; close with `4004` if not
- [ ] Add socket to `connections[code]`; close with `4002` if already 2 connections
- [ ] Send current `game_state` to the newly connected player only
- [ ] If `len(connections[code]) == 2`, transition `status → "playing"`, set `current_turn_player_id` to the `"X"` player, and **broadcast** `game_state` to both
- [ ] Enter receive loop:
  - [ ] `make_move` handler:
    - Validate: `status == "playing"`, `current_turn_player_id == sender's player_id`, `cell_index` is 0–8, `board[cell_index] is None`
    - On any failure: send `error` message to sender only; do not update state
    - Apply move to board
    - Check for winner (run win-line detection) or draw (board full)
    - If game over: set `status = "game_over"`, set `winner`
    - Broadcast `game_state` to both players
  - [ ] `request_rematch` handler:
    - Only valid when `status == "game_over"`
    - Track who has requested (e.g. a set on the game object)
    - If only one player has requested: send `rematch_request` to the other player
    - If both have requested: reset board, clear winner, set `status = "playing"`, flip who goes first, clear rematch requests, broadcast `rematch_start` with fresh `game_state`
  - [ ] Unknown message type: send `error` to sender only
- [ ] On disconnect: remove socket from `connections[code]`
  - [ ] `TODO: DISCONNECT HANDLING` — decide: forfeit, pause and allow rejoin, or do nothing

### 2g. Win detection

- [ ] Implement `check_winner(board) -> str | None` — checks all 8 win lines; returns winning symbol (`"X"` / `"O"`), `"draw"`, or `None`
- [ ] Cover all win lines in a unit test before wiring into the move handler

---

## 3. UI — swap mocks for real calls

Work through each `TODO` marker in the codebase. Run `grep -r "TODO: REAL" .` to list them all.

### 3a. HTTP calls — `lib/mock-api.ts`

- [ ] `createGame(playerName)` — replace mock body with real `fetch`:
  ```ts
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/games`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerName }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
  ```
- [ ] `joinGame(code, playerName)` — same pattern, target `/games/${code}/join`; handle `404` ("game not found") and `409` ("game is full") with user-friendly error messages
- [ ] `buildWebSocketUrl(gameCode, playerId)` — replace mock URL:
  ```ts
  const base = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";
  return `${base}/games/${gameCode}/ws?token=${playerToken}`;
  ```
  > Note: `playerToken` now needs to be passed through alongside `playerId`. Update `CreateGameResponse` / `JoinGameResponse` in `lib/types.ts` to include `playerToken: string`, and store it in session (see 3b).

### 3b. Session storage — form components

The token must be persisted so the game page can use it when opening the WS connection.

- [ ] `CreateGameForm.tsx` — add `sessionStorage.setItem("playerToken", playerToken)` after a successful create
- [ ] `JoinGameForm.tsx` — same for join
- [ ] `app/game/[code]/page.tsx` (`readSession`) — read `playerToken` from sessionStorage and include it in `SessionData`

### 3c. WebSocket — `hooks/useGameSocket.ts`

This is the most significant swap. The mock computes state client-side; the real version is simpler — send an intent, wait for the server's broadcast.

- [ ] Add `wsUrl` param to `UseGameSocketOptions` (built from `buildWebSocketUrl`)
- [ ] Replace the mock connection effect with real WebSocket:
  ```ts
  const ws = new WebSocket(wsUrl);
  wsRef.current = ws;

  ws.onopen = () => setConnected(true);
  ws.onmessage = (event) => {
    const msg: ServerMessage = JSON.parse(event.data);
    if (msg.type === "game_state" || msg.type === "rematch_start") {
      setGameState(msg.payload as GameState);
    }
    if (msg.type === "rematch_request") {
      setOpponentWantsRematch(true);
    }
    if (msg.type === "error") {
      setError(msg.payload.message ?? "An error occurred");
    }
  };
  ws.onerror = () => setError("Connection error. Please refresh.");
  ws.onclose = () => setConnected(false);

  return () => ws.close();
  ```
- [ ] Replace `makeMove` — remove all local board computation; just send:
  ```ts
  ws.send(JSON.stringify({ type: "make_move", payload: { cellIndex } }));
  ```
- [ ] Replace `requestRematch` — remove local state reset; just send:
  ```ts
  ws.send(JSON.stringify({ type: "request_rematch", payload: {} }));
  ```
- [ ] Remove the mock opponent join timer and mock opponent move logic (the `setTimeout` blocks)
- [ ] Remove `buildInitialState` — initial state now comes from the server's first `game_state` message

### 3d. Types — `lib/types.ts`

- [ ] Add `playerToken: string` to `CreateGameResponse` and `JoinGameResponse`
- [ ] Confirm `GameState` fields match what the server serializes exactly (snake_case vs camelCase — FastAPI can be configured to emit camelCase via `alias_generator`)

---

## 4. Cross-cutting concerns

- [ ] **CORS** — confirm FastAPI allows requests from `http://localhost:3000` (dev) and your production domain
- [ ] **camelCase serialization** — configure FastAPI models with `model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)` so the JSON keys match the TypeScript types without manual mapping
- [ ] **WS close codes** — handle close codes in `ws.onclose` on the client: `4001` (auth failed) and `4002` (game full) should redirect home with an appropriate error message rather than showing a generic "disconnected" state
- [ ] **Token expiry** — if a player refreshes mid-game they'll re-read the token from sessionStorage and reconnect cleanly, as long as the token hasn't expired. Make sure the expiry window is long enough for a realistic game session (2 hours is usually fine)
- [ ] **`TODO: DISCONNECT HANDLING`** — decide and implement a strategy: simplest is to close the game and notify the remaining player; a better UX is a short grace period for reconnect

---

## 5. Optional / later

- [ ] Persist game state to a database (Redis or Postgres) so games survive server restarts
- [ ] Add a game lobby / history page
- [ ] Swap `sessionStorage` for a real auth system (e.g. NextAuth) — all `TODO: REAL AUTH` markers
- [ ] Rate-limit move messages server-side to prevent spam
- [ ] Add spectator mode (read-only WS connections beyond the 2-player limit)
