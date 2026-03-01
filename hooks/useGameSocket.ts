"use client";

/**
 * useGameSocket.ts
 *
 * Opens a WebSocket to the Python backend and manages real-time game state.
 *
 * Connection: WS /games/{code}/ws?token={player_token}
 * The server sends a full game_state snapshot on connect and after every event.
 * The client only sends intents (make_move, request_rematch) — never state.
 *
 * Server → Client message types:
 *   game_state      Full GameState snapshot (on connect, after every move, on rematch start)
 *   rematch_request One player asked for rematch; payload.requested_by = player_id
 *   rematch_start   Both agreed; payload is a fresh GameState
 *   error           Server-side validation failure; payload.message explains why
 *
 * Client → Server message types:
 *   make_move       { cell_index: 0–8 }
 *   request_rematch {}
 *
 * WebSocket close codes set by the server:
 *   4001  Invalid or expired player token
 *   4002  Game already has 2 players
 *   4004  Game not found
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState, ServerMessage } from "@/lib/types";

export interface UseGameSocketOptions {
  /** Pre-built WS URL including ?token= query param. Use buildWebSocketUrl(). */
  wsUrl: string;
  /** This player's server-assigned ID — used by UI components to identify "me". */
  playerId: string;
}

export interface UseGameSocketReturn {
  gameState: GameState | null;
  connected: boolean;
  /**
   * Fatal error — replaces the game UI entirely.
   * Set on close codes 4001/4002/4004 or a WS onerror.
   */
  error: string | null;
  /**
   * True when the socket closed unexpectedly mid-game (not a fatal code).
   * Shows a reconnect banner rather than replacing the whole page.
   */
  connectionLost: boolean;
  makeMove: (cellIndex: number) => void;
  requestRematch: () => void;
  /** True when the opponent has requested a rematch and we haven't responded yet. */
  opponentWantsRematch: boolean;
}

// ─── Close code → user-facing error message ────────────────────────────────────

const FATAL_CLOSE_MESSAGES: Record<number, string> = {
  4001: "Your session is no longer valid. Please return home and start a new game.",
  4002: "This game already has two players and cannot be joined.",
  4004: "This game doesn't exist. The code may be incorrect or the game may have ended.",
};

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useGameSocket({
  wsUrl,
  playerId,
}: UseGameSocketOptions): UseGameSocketReturn {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionLost, setConnectionLost] = useState(false);
  const [opponentWantsRematch, setOpponentWantsRematch] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);

    ws.onmessage = (event) => {
      const msg: ServerMessage = JSON.parse(event.data);

      if (msg.type === "game_state" || msg.type === "rematch_start") {
        setGameState(msg.payload as GameState);
        // Clear rematch flag whenever a state sync arrives (covers rematch_start too)
        setOpponentWantsRematch(false);
      }

      if (msg.type === "rematch_request") {
        setOpponentWantsRematch(true);
      }

      if (msg.type === "error") {
        // Non-fatal server validation error (e.g. "Not your turn") — log only.
        // The board stays visible; the player can keep playing.
        console.warn("[ws] server error:", msg.payload.message);
      }
    };

    ws.onerror = () => {
      setError("Connection error. Please refresh and try again.");
    };

    ws.onclose = (event) => {
      setConnected(false);

      const fatalMessage = FATAL_CLOSE_MESSAGES[event.code];
      if (fatalMessage) {
        // Replace the whole page with an error card
        setError(fatalMessage);
      } else if (event.code !== 1000 && event.code !== 1001) {
        // Unexpected mid-game disconnect — show a reconnect banner over the board
        setConnectionLost(true);
        // TODO: DISCONNECT HANDLING — implement reconnect logic or forfeit here.
        // Options: retry new WebSocket with exponential backoff,
        // or notify the server to forfeit after a grace period.
      }
    };

    return () => {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      ws.close();
    };
  }, [wsUrl]);

  const makeMove = useCallback((cellIndex: number) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({
      type: "make_move",
      payload: { cell_index: cellIndex },
    }));
    // Do NOT update local state here — wait for the server's game_state broadcast.
  }, []);

  const requestRematch = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "request_rematch", payload: {} }));
    // Server broadcasts rematch_request to opponent.
    // When both have requested, server sends rematch_start to both.
  }, []);

  // playerId is not used inside the hook — it's passed through for callers
  // (e.g. GameBoard and GameStatus) to identify which player is "me".
  void playerId;

  return {
    gameState,
    connected,
    error,
    connectionLost,
    makeMove,
    requestRematch,
    opponentWantsRematch,
  };
}
