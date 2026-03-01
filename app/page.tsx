import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CreateGameForm } from "@/components/home/CreateGameForm";
import { JoinGameForm } from "@/components/home/JoinGameForm";

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight">Tic Tac Toe</h1>
          <p className="text-muted-foreground mt-2">Play with a friend in real time</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create a game</CardTitle>
            <CardDescription>
              Start a new game and invite someone with a code
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateGameForm />
          </CardContent>
        </Card>

        <div className="flex items-center gap-4">
          <Separator className="flex-1" />
          <span className="text-muted-foreground text-sm">or</span>
          <Separator className="flex-1" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Join a game</CardTitle>
            <CardDescription>
              Enter the code your friend shared with you
            </CardDescription>
          </CardHeader>
          <CardContent>
            <JoinGameForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
