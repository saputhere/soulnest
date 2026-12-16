import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { getBalance } from "@/lib/shop/coinRepository";
import {
  convertedCoinsToday,
  convertPoints,
  getPointsBalance,
  MAX_COINS_PER_DAY,
  POINTS_PER_COIN,
} from "@/lib/shop/pointsRepository";

/** The member's points, coins, and today's conversions, for the game's wallet panel. */
export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see your wallet." }, { status: 401 });

  const [points, coins, convertedToday] = await Promise.all([
    getPointsBalance(viewer.id),
    getBalance(viewer.id),
    convertedCoinsToday(viewer.id),
  ]);

  return NextResponse.json({
    points,
    coins,
    convertedToday,
    pointsPerCoin: POINTS_PER_COIN,
    maxPerDay: MAX_COINS_PER_DAY,
  });
}

const convertSchema = z.object({
  coins: z.number().int().min(1).max(MAX_COINS_PER_DAY),
});

/** Converts points to coins. The limits are checked on the server. */
export async function POST(request: Request) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to convert points." }, { status: 401 });

  const parsed = convertSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a whole number of coins." }, { status: 400 });

  const result = await convertPoints(viewer.id, parsed.data.coins);
  if (result === "ok") {
    const coins = parsed.data.coins;
    return NextResponse.json({
      ok: true,
      message: `${coins} coin${coins === 1 ? "" : "s"} added (${coins * POINTS_PER_COIN} points used).`,
    });
  }

  const error =
    result === "not_enough_points"
      ? "Not enough points for that many coins."
      : "You've reached today's coin limit. Come back tomorrow.";
  return NextResponse.json({ error }, { status: 400 });
}