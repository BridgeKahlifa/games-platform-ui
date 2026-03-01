export type PlayerSymbol = "X" | "O";

export type GameStatus = "waiting" | "playing" | "game_over";

export type BoardCell = PlayerSymbol | null;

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
  /** ID of the player whose turn it is */
  currentTurnPlayerId: string | null;
  /** ID of the winning player, or "draw", or null if game not over */
  winner: string | "draw" | null;
}

// ─── WebSocket message shapes (mirror the Python API's message protocol) ──────

export type ServerMessageType =
  | "game_state"      // Full state sync (sent on join and after each move)
  | "player_joined"   // Second player connected
  | "move_made"       // A move was played
  | "game_over"       // Game ended — winner or draw
  | "rematch_request" // A player requested a rematch
  | "rematch_start"   // Both players agreed; fresh game beginning
  | "error";          // Something went wrong

export interface ServerMessage {
  type: ServerMessageType;
  payload: Partial<GameState> & { message?: string };
}

export type ClientMessageType = "make_move" | "request_rematch";

export interface ClientMessage {
  type: ClientMessageType;
  payload: {
    /** Board cell index (0–8) for make_move */
    cellIndex?: number;
  };
}

// ─── HTTP API response shapes ──────────────────────────────────────────────────

export interface CreateGameResponse {
  gameCode: string;
  playerId: string;
  playerSymbol: PlayerSymbol;
}

export interface JoinGameResponse {
  gameCode: string;
  playerId: string;
  playerSymbol: PlayerSymbol;
}
