import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { ADVENTURES, awardAdventure, getAdventureBests } from "@/lib/adventures/adventureRepository";
import { getPointsBalance } from "@/lib/shop/pointsRepository";

const adventureSchema = z.object({
  mode: z.enum(["rush", "race"]),
  score: z.number().int().min(0).max(10000),
});

/** The member's best score for each adventure. */
export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to play adventures." }, { status: 401 });

  const bests = await getAdventureBests(viewer.id);
  return NextResponse.json({ bests });
}

/** Called by the game when an adventure ends. The score must be within the range for that adventure. */
export async function POST(request: Request) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to play adventures." }, { status: 401 });

  const parsed = adventureSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { mode, score } = parsed.data;
  const config = ADVENTURES[mode];
  if (score < config.min || score > config.max) {
    return NextResponse.json({ error: "That score isn't possible." }, { status: 400 });
  }

  const { points, firstTime } = await awardAdventure(viewer.id, mode, score);
  const balance = await getPointsBalance(viewer.id);
  return NextResponse.json({ credited: points, firstTime, balance });
}