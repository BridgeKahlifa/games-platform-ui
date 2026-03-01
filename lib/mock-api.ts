/**
 * mock-api.ts
 *
 * Simulates the HTTP calls that will be made to the Python backend.
 * Each function is wrapped in a TODO block that shows exactly what the real
 * call will look like. Search for "TODO: REAL API" to find every swap point.
 *
 * Python API overview (FastAPI):
 *   POST   /games            → create a new game, returns { gameCode, playerId, playerSymbol }
 *   POST   /games/:code/join → join an existing game, returns { gameCode, playerId, playerSymbol }
 *   WS     /games/:code/ws?playerId=<id> → real-time game channel
 */

import type { CreateGameResponse, JoinGameResponse } from "./types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MOCK_DELAY_MS = 400;

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomCode(length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

// ─── In-memory mock store ─────────────────────────────────────────────────────
// This keeps track of "created" games so joining validates the code.
const mockGameStore: Record<string, { hostPlayerId: string }> = {};

// ─── API functions ────────────────────────────────────────────────────────────

/**
 * Creates a new game on the server and returns the game code + this player's info.
 * @param playerName Display name the host chose
 */
export async function createGame(
  playerName: string
): Promise<CreateGameResponse> {
  // TODO: REAL API — replace everything below with:
  // ┌─────────────────────────────────────────────────────────────────────────
  // │ const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/games`, {
  // │   method: "POST",
  // │   headers: { "Content-Type": "application/json" },
  // │   body: JSON.stringify({ playerName }),
  // │ });
  // │ if (!res.ok) throw new Error(await res.text());
  // │ return res.json() as Promise<CreateGameResponse>;
  // └─────────────────────────────────────────────────────────────────────────

  await delay(MOCK_DELAY_MS);

  const gameCode = randomCode();
  const playerId = randomId();

  mockGameStore[gameCode] = { hostPlayerId: playerId };

  console.log(`[mock-api] createGame → code=${gameCode} player=${playerName} id=${playerId}`);

  return {
    gameCode,
    playerId,
    playerSymbol: "X",
  };
}

/**
 * Joins an existing game identified by `code`.
 * Throws if the code is unknown or the game is already full.
 * @param code    The 6-character game code
 * @param playerName Display name the joiner chose
 */
export async function joinGame(
  code: string,
  playerName: string
): Promise<JoinGameResponse> {
  // TODO: REAL API — replace everything below with:
  // ┌─────────────────────────────────────────────────────────────────────────
  // │ const res = await fetch(
  // │   `${process.env.NEXT_PUBLIC_API_URL}/games/${code}/join`,
  // │   {
  // │     method: "POST",
  // │     headers: { "Content-Type": "application/json" },
  // │     body: JSON.stringify({ playerName }),
  // │   }
  // │ );
  // │ if (res.status === 404) throw new Error("Game not found");
  // │ if (res.status === 409) throw new Error("Game is already full");
  // │ if (!res.ok) throw new Error(await res.text());
  // │ return res.json() as Promise<JoinGameResponse>;
  // └─────────────────────────────────────────────────────────────────────────

  await delay(MOCK_DELAY_MS);

  const upperCode = code.toUpperCase();

  if (!mockGameStore[upperCode]) {
    throw new Error("Game not found. Check the code and try again.");
  }

  const playerId = randomId();

  console.log(`[mock-api] joinGame → code=${upperCode} player=${playerName} id=${playerId}`);

  return {
    gameCode: upperCode,
    playerId,
    playerSymbol: "O",
  };
}

/**
 * Builds the WebSocket URL for a game channel.
 * @param gameCode The game's code
 * @param playerId This player's server-assigned ID
 */
export function buildWebSocketUrl(gameCode: string, playerId: string): string {
  // TODO: REAL API — replace with:
  // ┌─────────────────────────────────────────────────────────────────────────
  // │ const base = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";
  // │ return `${base}/games/${gameCode}/ws?playerId=${playerId}`;
  // └─────────────────────────────────────────────────────────────────────────

  // Mock: returns a placeholder (useGameSocket won't actually connect to this)
  return `ws://mock/games/${gameCode}/ws?playerId=${playerId}`;
}
