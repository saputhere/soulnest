import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { ARCADE, awardArcade } from "@/lib/arcade/arcadeRepository";

const scoreSchema = z.object({
  game: z.enum(["lantern-catch", "postal-sort"]),
  score: z.number().int().min(0).max(10000),
});

/** Called by an arcade game page when a round ends. The score must be within the game's range. */
export async function POST(request: Request) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to save your score." }, { status: 401 });

  const parsed = scoreSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { game, score } = parsed.data;
  const config = ARCADE[game];
  if (score < config.min || score > config.max) {
    return NextResponse.json({ error: "That score isn't possible." }, { status: 400 });
  }

  const { points, firstTime } = await awardArcade(viewer.id, game, score);
  return NextResponse.json({ credited: points, firstTime });
}