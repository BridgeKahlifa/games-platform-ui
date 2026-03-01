"use client";

/**
 * Game page — /game/[code]
 *
 * Reads session data written by CreateGameForm / JoinGameForm, connects to the
 * game socket, and renders the appropriate view based on game state.
 *
 * TODO: REAL AUTH — if you add server-side auth (e.g. NextAuth), replace the
 * sessionStorage reads below with a call to useSession() or similar, and pass
 * the authenticated user's ID / name / assigned symbol from the server.
 */

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WaitingRoom } from "@/components/game/WaitingRoom";
import { GameBoard } from "@/components/game/GameBoard";
import { GameStatus } from "@/components/game/GameStatus";
import { useGameSocket } from "@/hooks/useGameSocket";
import type { PlayerSymbol } from "@/lib/types";

interface SessionData {
  playerId: string;
  playerName: string;
  playerSymbol: PlayerSymbol;
  isHost: boolean;
}

function readSession(): SessionData | null {
  // TODO: REAL AUTH — replace this block with your auth provider's session hook.
  try {
    const playerId = sessionStorage.getItem("playerId");
    const playerName = sessionStorage.getItem("playerName");
    const playerSymbol = sessionStorage.getItem("playerSymbol") as PlayerSymbol | null;
    const isHost = sessionStorage.getItem("isHost") === "true";

    if (!playerId || !playerName || !playerSymbol) return null;
    return { playerId, playerName, playerSymbol, isHost };
  } catch {
    return null;
  }
}

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const gameCode = (params.code as string).toUpperCase();

  const [session, setSession] = useState<SessionData | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  // Read session on mount (sessionStorage is only available client-side)
  useEffect(() => {
    const s = readSession();
    setSession(s);
    setSessionChecked(true);
  }, []);

  if (!sessionChecked) return null;

  if (!session) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm text-center">
          <CardHeader>
            <CardTitle>No active session</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              You need to create or join a game first.
            </p>
          </CardContent>
          <CardFooter className="justify-center">
            <Button onClick={() => router.push("/")}>Go home</Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  return <GameView gameCode={gameCode} session={session} />;
}

// ─── GameView (rendered once session is confirmed) ─────────────────────────────

function GameView({
  gameCode,
  session,
}: {
  gameCode: string;
  session: SessionData;
}) {
  const router = useRouter();
  const { gameState, connected, error, makeMove, requestRematch, opponentWantsRematch } =
    useGameSocket({
      gameCode,
      playerId: session.playerId,
      playerName: session.playerName,
      playerSymbol: session.playerSymbol,
      isHost: session.isHost,
    });

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm text-center">
          <CardHeader>
            <CardTitle>Connection error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">{error}</p>
          </CardContent>
          <CardFooter className="justify-center">
            <Button onClick={() => router.push("/")}>Go home</Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  if (!connected || !gameState) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground animate-pulse">Connecting…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Tic Tac Toe</h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono tracking-widest">
              {gameCode}
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
              Leave
            </Button>
          </div>
        </div>

        <Card>
          {gameState.status === "waiting" ? (
            <CardContent className="pt-6">
              <WaitingRoom
                gameCode={gameCode}
                playerName={session.playerName}
              />
            </CardContent>
          ) : (
            <>
              <CardHeader className="pb-2">
                <GameStatus
                  gameState={gameState}
                  myPlayerId={session.playerId}
                />
              </CardHeader>

              <CardContent>
                <GameBoard
                  gameState={gameState}
                  myPlayerId={session.playerId}
                  onMove={makeMove}
                />
              </CardContent>

              {gameState.status === "game_over" && (
                <CardFooter className="flex flex-col gap-3 pt-0">
                  {opponentWantsRematch && (
                    <p className="text-sm text-muted-foreground text-center">
                      Opponent wants a rematch!
                    </p>
                  )}
                  <div className="flex gap-2 w-full">
                    <Button
                      className="flex-1"
                      onClick={requestRematch}
                    >
                      {opponentWantsRematch ? "Accept rematch" : "Rematch"}
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => router.push("/")}
                    >
                      Leave
                    </Button>
                  </div>
                </CardFooter>
              )}
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
