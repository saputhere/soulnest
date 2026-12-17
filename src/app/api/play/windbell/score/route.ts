import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { awardRunPoints, getPointsBalance, maxScoreForLevel } from "@/lib/shop/pointsRepository";

const scoreSchema = z.object({
  level: z.number().int().min(0).max(4),
  score: z.number().int().min(0),
});

/** Called by the game when a solo run finishes. Every run earns its points. */
export async function POST(request: Request) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to save your score." }, { status: 401 });

  const parsed = scoreSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { level, score } = parsed.data;
  if (score > maxScoreForLevel(level)) {
    return NextResponse.json({ error: "That score isn't possible." }, { status: 400 });
  }

  const { points, firstTime } = await awardRunPoints(viewer.id, level, score);
  const balance = await getPointsBalance(viewer.id);
  return NextResponse.json({ credited: points, firstTime, balance });
}