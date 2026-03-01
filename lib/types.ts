/**
 * types.ts
 *
 * All field names match the Python API's snake_case schema exactly.
 * The API is the source of truth — do not rename fields here without
 * updating the corresponding Pydantic models in games-platform-api.
 */

export type PlayerSymbol = "X" | "O";

export type GameStatus = "waiting" | "playing" | "game_over";

export type BoardCell = PlayerSymbol | null;

// ─── Core game models (mirrors GameState + Player Pydantic models) ─────────────

export interface Player {
  id: string;
  name: string;
  symbol: PlayerSymbol;
}

export interface GameState {
  code: string;
  status: GameStatus;
  /** 9-cell flat array, index 0–8 maps to rows top→bottom, columns left→right */
  board: BoardCell[];
  players: Player[];
  /** ID of the player whose turn it is, null when game is over */
  current_turn_player_id: string | null;
  /** Winning player's ID, "draw", or null if game not over */
  winner: string | "draw" | null;
}

// ─── WebSocket message shapes (mirrors Python WS message protocol) ────────────

export type ServerMessageType =
  | "game_state"      // Full state sync — sent on connect and after every move
  | "rematch_request" // One player asked for a rematch; payload has requested_by
  | "rematch_start"   // Both agreed; payload is a fresh GameState
  | "error";          // Server-side validation failure; payload has message

export interface ServerMessage {
  type: ServerMessageType;
  payload: Partial<GameState> & {
    message?: string;
    /** Player ID of whoever requested the rematch */
    requested_by?: string;
  };
}

export type ClientMessageType = "make_move" | "request_rematch";

export interface ClientMessage {
  type: ClientMessageType;
  payload: {
    /** Board cell index (0–8) — only used with make_move */
    cell_index?: number;
  };
}

// ─── HTTP API response shapes (mirrors FastAPI response models) ───────────────

export interface CreateGameResponse {
  game_code: string;
  player_id: string;
  player_symbol: PlayerSymbol;
  /** Short-lived JWT (HS256, 2hr expiry). Pass as ?token= on WS connect. */
  player_token: string;
}

export interface JoinGameResponse {
  game_code: string;
  player_id: string;
  player_symbol: PlayerSymbol;
  /** Short-lived JWT (HS256, 2hr expiry). Pass as ?token= on WS connect. */
  player_token: string;
}
