"use client";

/**
 * useGameSocket.ts
 *
 * Manages the real-time game connection. In production this opens a WebSocket
 * to the Python backend. For now, all WebSocket logic is replaced with a local
 * state simulation so the UI can be built and tested end-to-end.
 *
 * Search for "TODO: REAL WEBSOCKET" to find every swap point.
 *
 * Python WebSocket message protocol:
 *   Server → Client messages:
 *     { type: "game_state",      payload: GameState }
 *     { type: "player_joined",   payload: { players } }
 *     { type: "move_made",       payload: { board, currentTurnPlayerId } }
 *     { type: "game_over",       payload: { board, winner } }
 *     { type: "rematch_start",   payload: GameState }   // fresh board
 *     { type: "rematch_request", payload: { requestedBy: playerId } }
 *     { type: "error",           payload: { message } }
 *
 *   Client → Server messages:
 *     { type: "make_move",      payload: { cellIndex } }
 *     { type: "request_rematch", payload: {} }
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardCell, GameState, PlayerSymbol } from "@/lib/types";

export interface UseGameSocketOptions {
  gameCode: string;
  playerId: string;
  playerName: string;
  playerSymbol: PlayerSymbol;
  /** Only true for the player who created the game */
  isHost: boolean;
}

export interface UseGameSocketReturn {
  gameState: GameState | null;
  /** Whether we're currently connected (or "connected" in mock mode) */
  connected: boolean;
  /** Error string if something went wrong */
  error: string | null;
  /** Send a move to the server */
  makeMove: (cellIndex: number) => void;
  /** Request a rematch after the game ends */
  requestRematch: () => void;
  /** True when the opponent has requested a rematch and we haven't yet */
  opponentWantsRematch: boolean;
}

// ─── Win-detection helper (used by the mock; real logic lives in the backend) ─

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: BoardCell[]): PlayerSymbol | "draw" | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as PlayerSymbol;
    }
  }
  if (board.every(Boolean)) return "draw";
  return null;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useGameSocket({
  gameCode,
  playerId,
  playerName,
  playerSymbol,
  isHost,
}: UseGameSocketOptions): UseGameSocketReturn {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opponentWantsRematch, setOpponentWantsRematch] = useState(false);

  // TODO: REAL WEBSOCKET — replace with: const wsRef = useRef<WebSocket | null>(null);
  const mockOpponentIdRef = useRef<string>("opponent-" + Math.random().toString(36).slice(2, 6));

  // ── Initial state builder ──────────────────────────────────────────────────
  const buildInitialState = useCallback((): GameState => {
    const myPlayer = { id: playerId, name: playerName, symbol: playerSymbol };
    return {
      code: gameCode,
      status: isHost ? "waiting" : "playing",
      board: Array(9).fill(null),
      players: isHost
        ? [myPlayer]
        : [
            // When joining, we create a placeholder for the host; the real
            // server sends the authoritative player list in the first game_state message.
            { id: "host-placeholder", name: "Opponent", symbol: "X" },
            myPlayer,
          ],
      currentTurnPlayerId: isHost ? null : "host-placeholder",
      winner: null,
    };
  }, [gameCode, isHost, playerId, playerName, playerSymbol]);

  // ── Connection effect ──────────────────────────────────────────────────────
  useEffect(() => {
    // TODO: REAL WEBSOCKET — replace this entire effect with:
    // ┌─────────────────────────────────────────────────────────────────────────
    // │ const ws = new WebSocket(wsUrl); // wsUrl comes from buildWebSocketUrl()
    // │ wsRef.current = ws;
    // │
    // │ ws.onopen = () => setConnected(true);
    // │
    // │ ws.onmessage = (event) => {
    // │   const msg: ServerMessage = JSON.parse(event.data);
    // │   handleServerMessage(msg);
    // │ };
    // │
    // │ ws.onerror = () => setError("Connection error. Please refresh.");
    // │
    // │ ws.onclose = () => {
    // │   setConnected(false);
    // │   // TODO: DISCONNECT HANDLING — implement reconnect logic or forfeit here
    // │ };
    // │
    // │ return () => ws.close();
    // └─────────────────────────────────────────────────────────────────────────

    // MOCK: Simulate instant connection
    setConnected(true);
    setGameState(buildInitialState());

    if (!isHost) {
      // Joiner: the game starts immediately (host is already waiting)
      return;
    }

    // Host: simulate opponent joining after a short delay
    const joinTimer = setTimeout(() => {
      const opponentId = mockOpponentIdRef.current;
      setGameState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: "playing",
          players: [
            prev.players[0],
            { id: opponentId, name: "Opponent (Mock)", symbol: "O" },
          ],
          currentTurnPlayerId: prev.players[0].id, // X goes first
        };
      });
    }, 2000);

    return () => clearTimeout(joinTimer);
  }, [buildInitialState, isHost]);

  // ── Make move ─────────────────────────────────────────────────────────────
  const makeMove = useCallback(
    (cellIndex: number) => {
      // TODO: REAL WEBSOCKET — replace with:
      // ┌───────────────────────────────────────────────────────────────────────
      // │ if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      // │ const msg: ClientMessage = {
      // │   type: "make_move",
      // │   payload: { cellIndex },
      // │ };
      // │ wsRef.current.send(JSON.stringify(msg));
      // │ // State update comes back from the server via onmessage
      // └───────────────────────────────────────────────────────────────────────

      // MOCK: apply move locally and simulate opponent response
      setGameState((prev) => {
        if (!prev || prev.status !== "playing") return prev;
        if (prev.board[cellIndex]) return prev; // cell already taken
        if (prev.currentTurnPlayerId !== playerId) return prev; // not our turn

        const newBoard = [...prev.board];
        newBoard[cellIndex] = playerSymbol;

        const winnerSymbol = checkWinner(newBoard);
        const winnerPlayer = winnerSymbol
          ? winnerSymbol === "draw"
            ? "draw"
            : prev.players.find((p) => p.symbol === winnerSymbol)?.id ?? null
          : null;

        const opponentId = prev.players.find((p) => p.id !== playerId)?.id ?? null;

        return {
          ...prev,
          board: newBoard,
          status: winnerSymbol ? "game_over" : "playing",
          currentTurnPlayerId: winnerSymbol ? null : opponentId,
          winner: winnerPlayer,
        };
      });

      // MOCK: simulate opponent move after a short think delay
      setTimeout(() => {
        setGameState((prev) => {
          if (!prev || prev.status !== "playing") return prev;
          // Only move if it's actually the opponent's turn (i.e. our move didn't end the game)
          if (prev.currentTurnPlayerId === playerId) return prev;

          const emptyIndices = prev.board
            .map((cell, i) => (cell === null ? i : -1))
            .filter((i) => i !== -1);
          if (emptyIndices.length === 0) return prev;

          const opponentSymbol: PlayerSymbol = playerSymbol === "X" ? "O" : "X";
          const pick = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
          const newBoard = [...prev.board];
          newBoard[pick] = opponentSymbol;

          const winnerSymbol = checkWinner(newBoard);
          const winnerPlayer = winnerSymbol
            ? winnerSymbol === "draw"
              ? "draw"
              : prev.players.find((p) => p.symbol === winnerSymbol)?.id ?? null
            : null;

          return {
            ...prev,
            board: newBoard,
            status: winnerSymbol ? "game_over" : "playing",
            currentTurnPlayerId: winnerSymbol ? null : playerId,
            winner: winnerPlayer,
          };
        });
      }, 800);
    },
    [playerId, playerSymbol]
  );

  // ── Request rematch ────────────────────────────────────────────────────────
  const requestRematch = useCallback(() => {
    // TODO: REAL WEBSOCKET — replace with:
    // ┌───────────────────────────────────────────────────────────────────────
    // │ if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    // │ const msg: ClientMessage = { type: "request_rematch", payload: {} };
    // │ wsRef.current.send(JSON.stringify(msg));
    // │ // Server will broadcast rematch_request to the other player,
    // │ // and rematch_start to both when both have agreed.
    // └───────────────────────────────────────────────────────────────────────

    // MOCK: immediately reset the board (as if both agreed)
    setOpponentWantsRematch(false);
    setGameState((prev) => {
      if (!prev) return prev;
      // Swap who goes first on rematch (opposite of last game)
      const [p1, p2] = prev.players;
      return {
        ...prev,
        status: "playing",
        board: Array(9).fill(null),
        winner: null,
        currentTurnPlayerId: p1.symbol === "X" ? p1.id : p2?.id ?? p1.id,
      };
    });
  }, []);

  return {
    gameState,
    connected,
    error,
    makeMove,
    requestRematch,
    opponentWantsRematch,
  };
}
