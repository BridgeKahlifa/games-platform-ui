"use client";

import type { BoardCell, GameState } from "@/lib/types";

interface GameBoardProps {
  gameState: GameState;
  myPlayerId: string;
  onMove: (cellIndex: number) => void;
}

export function GameBoard({ gameState, myPlayerId, onMove }: GameBoardProps) {
  const { board, current_turn_player_id, status } = gameState;

  const isMyTurn = current_turn_player_id === myPlayerId;
  const isGameOver = status === "game_over";

  return (
    <div className="grid grid-cols-3 gap-2 w-full max-w-[360px] mx-auto">
      {board.map((cell, index) => (
        <Cell
          key={index}
          value={cell}
          index={index}
          isMyTurn={isMyTurn}
          isGameOver={isGameOver}
          onClick={onMove}
        />
      ))}
    </div>
  );
}

interface CellProps {
  value: BoardCell;
  index: number;
  isMyTurn: boolean;
  isGameOver: boolean;
  onClick: (index: number) => void;
}

function Cell({ value, index, isMyTurn, isGameOver, onClick }: CellProps) {
  const isEmpty = value === null;
  const canClick = isEmpty && isMyTurn && !isGameOver;

  return (
    <button
      onClick={() => canClick && onClick(index)}
      disabled={!canClick}
      className={`
        aspect-square flex items-center justify-center
        rounded-lg border-2 text-5xl font-bold
        transition-all duration-150
        ${isEmpty && !isGameOver && isMyTurn
          ? "border-muted-foreground/30 hover:border-primary hover:bg-primary/5 cursor-pointer"
          : "border-muted cursor-default"
        }
        ${value === "X" ? "text-blue-500" : ""}
        ${value === "O" ? "text-rose-500" : ""}
        ${isEmpty ? "text-transparent" : ""}
      `}
      aria-label={
        value ? `${value} at cell ${index + 1}` : `Empty cell ${index + 1}`
      }
    >
      {value ?? "·"}
    </button>
  );
}
