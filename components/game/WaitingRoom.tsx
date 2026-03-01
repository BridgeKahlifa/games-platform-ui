"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface WaitingRoomProps {
  gameCode: string;
  playerName: string;
}

export function WaitingRoom({ gameCode, playerName }: WaitingRoomProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(gameCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col items-center gap-8 py-8">
      <div className="flex flex-col items-center gap-2">
        <p className="text-muted-foreground text-sm">You are</p>
        <p className="text-xl font-semibold">{playerName}</p>
        <Badge variant="secondary">Playing as X</Badge>
      </div>

      <Separator />

      <div className="flex flex-col items-center gap-4">
        <p className="text-muted-foreground text-sm text-center">
          Share this code with your opponent
        </p>
        <div className="font-mono text-5xl font-bold tracking-[0.3em] select-all">
          {gameCode}
        </div>
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? "Copied!" : "Copy code"}
        </Button>
      </div>

      <Separator />

      <div className="flex items-center gap-2 text-muted-foreground text-sm animate-pulse">
        <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
        Waiting for opponent to join…
      </div>
    </div>
  );
}
