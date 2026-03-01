"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinGame } from "@/lib/mock-api";

export function JoinGameForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const { game_code, player_id, player_symbol, player_token } = await joinGame(
        code.trim(),
        name.trim()
      );

      // TODO: REAL AUTH — same note as CreateGameForm; swap for proper session storage.
      sessionStorage.setItem("playerId", player_id);
      sessionStorage.setItem("playerName", name.trim());
      sessionStorage.setItem("playerSymbol", player_symbol);
      sessionStorage.setItem("playerToken", player_token);
      sessionStorage.setItem("isHost", "false");

      router.push(`/game/${game_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join game");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="join-name">Your name</Label>
        <Input
          id="join-name"
          placeholder="Enter your display name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          disabled={loading}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="join-code">Game code</Label>
        <Input
          id="join-code"
          placeholder="e.g. AB3X7Q"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={6}
          disabled={loading}
          className="uppercase tracking-widest font-mono"
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={!name.trim() || code.trim().length < 6 || loading}>
        {loading ? "Joining…" : "Join Game"}
      </Button>
    </form>
  );
}
