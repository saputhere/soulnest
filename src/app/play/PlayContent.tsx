import { Moon } from "lucide-react";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { GameTiles } from "@/components/play/GameTiles";
import { getViewer } from "@/lib/community/viewer";
import { GAMES } from "@/lib/games/gameCatalog";
import { bestPointsFor } from "@/lib/games/gameRepository";

export async function PlayContent() {
  await connection();

  const viewer = await getViewer();

  if (!viewer) {
    return (
      <div className="mt-10 rounded-3xl border border-white/10 bg-[#241a40]/75 p-8 text-center shadow-xl">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#b5f5da]">
          <Moon className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-3 font-serif text-2xl text-white">Sign in to play.</p>
        <p className="mt-2 text-sm text-white/55">Your scores are kept private to your account.</p>
        <div className="mt-6 flex justify-center">
          <AuthDialog redirectTo="/play" />
        </div>
      </div>
    );
  }

  const bests = await bestPointsFor(viewer.id);

  return <GameTiles games={GAMES} bests={bests} />;
}