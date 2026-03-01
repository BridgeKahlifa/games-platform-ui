# games-platform-ui

Real-time two-player Tic Tac Toe built with Next.js, shadcn/ui, and Tailwind. Designed to connect to a Python (FastAPI) WebSocket backend — currently wired with a full mock layer so the UI can be developed and tested independently.

## Stack

- **Next.js 16** (App Router, TypeScript)
- **shadcn/ui** + **Tailwind CSS v4**
- **bun** (package manager + dev server)

## Getting started

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000). The mock API simulates a full game — create a game, copy the code, open a second tab, and join with it. The mock opponent auto-joins after ~2 seconds and plays random moves.

## Project structure

```
app/
  page.tsx                    # Home: create or join a game
  game/[code]/page.tsx        # Game room (waiting → playing → game over)

components/
  home/
    CreateGameForm.tsx         # Name input + create → stores session, redirects
    JoinGameForm.tsx           # Name + code input → join + redirect
  game/
    WaitingRoom.tsx            # Displays shareable game code while waiting
    GameBoard.tsx              # Interactive 3×3 grid
    GameStatus.tsx             # Turn indicator / win / draw banner

hooks/
  useGameSocket.ts             # All real-time game logic (mock + real stubs)

lib/
  types.ts                     # Shared TypeScript types + WebSocket message shapes
  mock-api.ts                  # HTTP mock for create/join (real API stubs inside)
```

## Connecting the real API

The project is scaffolded to make the API swap straightforward. Search for these markers:

| Marker | File | What to replace |
|---|---|---|
| `TODO: REAL API` | `lib/mock-api.ts` | `fetch()` calls to `POST /games` and `POST /games/{code}/join` |
| `TODO: REAL WEBSOCKET` | `hooks/useGameSocket.ts` | `new WebSocket(url)` + `onmessage` / `onclose` handlers |
| `TODO: REAL AUTH` | `app/game/[code]/page.tsx`, both form components | `sessionStorage` reads → your auth session (e.g. NextAuth `useSession`) |
| `TODO: DISCONNECT HANDLING` | `hooks/useGameSocket.ts` | Reconnect logic or forfeit behavior on `ws.onclose` |

Set these env vars when the backend is ready:

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

## Expected Python API contract

The backend should be a **FastAPI** app with:

```
POST   /games                       → { gameCode, playerId, playerSymbol }
POST   /games/{code}/join           → { gameCode, playerId, playerSymbol }
                                      404 if not found, 409 if full
WS     /games/{code}/ws?playerId=…  → real-time game channel
```

### WebSocket message protocol

**Server → Client:**

```jsonc
{ "type": "game_state",      "payload": { /* full GameState */ } }
{ "type": "player_joined",   "payload": { "players": [...] } }
{ "type": "move_made",       "payload": { "board": [...], "currentTurnPlayerId": "…" } }
{ "type": "game_over",       "payload": { "board": [...], "winner": "playerId | draw" } }
{ "type": "rematch_request", "payload": { "requestedBy": "playerId" } }
{ "type": "rematch_start",   "payload": { /* full fresh GameState */ } }
{ "type": "error",           "payload": { "message": "…" } }
```

**Client → Server:**

```jsonc
{ "type": "make_move",       "payload": { "cellIndex": 0 } }   // 0–8
{ "type": "request_rematch", "payload": {} }
```

All types are defined in `lib/types.ts`.

## Game flow

```
Home → Create Game → /game/[code] (waiting room, shows shareable code)
                         ↓  opponent joins
                     Playing (real-time moves)
                         ↓  win or draw
                     Game over (rematch or leave)
```

Two players max per game — the backend should enforce this via the 409 response on join.
