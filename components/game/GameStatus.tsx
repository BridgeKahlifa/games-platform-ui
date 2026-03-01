"use client";

import { Badge } from "@/components/ui/badge";
import type { GameState } from "@/lib/types";

interface GameStatusProps {
  gameState: GameState;
  myPlayerId: string;
}

export function GameStatus({ gameState, myPlayerId }: GameStatusProps) {
  const { status, current_turn_player_id, winner, players } = gameState;

  const me = players.find((p) => p.id === myPlayerId);
  const opponent = players.find((p) => p.id !== myPlayerId);

  if (status === "game_over") {
    if (winner === "draw") {
      return (
        <div className="flex flex-col items-center gap-1">
          <Badge variant="secondary" className="text-base px-4 py-1">
            It&apos;s a draw!
          </Badge>
        </div>
      );
    }
    const iWon = winner === myPlayerId;
    return (
      <div className="flex flex-col items-center gap-1">
        <Badge
          variant={iWon ? "default" : "destructive"}
          className="text-base px-4 py-1"
        >
          {iWon ? "You win! 🎉" : `${opponent?.name ?? "Opponent"} wins`}
        </Badge>
      </div>
    );
  }

  const isMyTurn = current_turn_player_id === myPlayerId;

  return (
    <div className="flex items-center justify-between w-full px-2">
      <PlayerPill
        name={me?.name ?? "You"}
        symbol={me?.symbol ?? "X"}
        isActive={isMyTurn}
      />
      <span className="text-muted-foreground text-xs">vs</span>
      <PlayerPill
        name={opponent?.name ?? "Opponent"}
        symbol={opponent?.symbol ?? "O"}
        isActive={!isMyTurn}
      />
    </div>
  );
}

function PlayerPill({
  name,
  symbol,
  isActive,
}: {
  name: string;
  symbol: string;
  isActive: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors ${
        isActive
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-muted text-muted-foreground border-transparent"
      }`}
    >
      <span className="font-mono font-bold">{symbol}</span>
      <span className="text-sm">{name}</span>
      {isActive && (
        <span className="inline-block h-2 w-2 rounded-full bg-current opacity-75 animate-pulse" />
      )}
    </div>
  );
}
