"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGame } from "@/lib/mock-api";

export function CreateGameForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const { gameCode, playerId, playerSymbol } = await createGame(name.trim());

      // Persist session info so the game page can read it without a login system.
      // TODO: REAL AUTH — if you add authentication, store the player's JWT/session
      // here instead of using sessionStorage. The game page reads these keys.
      sessionStorage.setItem("playerId", playerId);
      sessionStorage.setItem("playerName", name.trim());
      sessionStorage.setItem("playerSymbol", playerSymbol);
      sessionStorage.setItem("isHost", "true");

      router.push(`/game/${gameCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create game");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="create-name">Your name</Label>
        <Input
          id="create-name"
          placeholder="Enter your display name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          disabled={loading}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={!name.trim() || loading}>
        {loading ? "Creating…" : "Create Game"}
      </Button>
    </form>
  );
}
