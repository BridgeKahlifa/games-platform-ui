/**
 * mock-api.ts
 *
 * HTTP calls to the Python backend (FastAPI).
 * All field names match the API's snake_case response models exactly.
 *
 * Endpoints:
 *   POST   /games            → CreateGameResponse
 *   POST   /games/:code/join → JoinGameResponse
 *   WS     /games/:code/ws?token=<jwt>
 */

import type { CreateGameResponse, JoinGameResponse } from "./types";

export async function createGame(playerName: string): Promise<CreateGameResponse> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/games`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ player_name: playerName }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to create game");
  }

  return res.json() as Promise<CreateGameResponse>;
}

export async function joinGame(code: string, playerName: string): Promise<JoinGameResponse> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/games/${code.toUpperCase()}/join`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player_name: playerName }),
    }
  );

  if (res.status === 404) throw new Error("Game not found. Check the code and try again.");
  if (res.status === 409) throw new Error("This game is already full.");
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to join game");
  }

  return res.json() as Promise<JoinGameResponse>;
}

/**
 * Builds the WebSocket URL for a game channel.
 * @param gameCode    The game's code
 * @param playerToken The JWT returned by create/join — proves player identity to the server
 */
export function buildWebSocketUrl(gameCode: string, playerToken: string): string {
  const base = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8090";
  return `${base}/api/games/${gameCode}/ws?token=${playerToken}`;
}
