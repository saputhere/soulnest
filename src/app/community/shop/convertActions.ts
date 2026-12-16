"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { convertPoints, MAX_COINS_PER_DAY, POINTS_PER_COIN } from "@/lib/shop/pointsRepository";

type ConvertResult = { status: "ok" | "error"; message: string };

const coinsSchema = z.number().int().min(1).max(MAX_COINS_PER_DAY);

/** Converts points to coins for the signed-in member. */
export async function convertPointsAction(coins: number): Promise<ConvertResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  const parsed = coinsSchema.safeParse(coins);
  if (!parsed.success) return { status: "error", message: "Choose a whole number of coins." };

  const result = await convertPoints(access.viewer.id, parsed.data);
  revalidatePath("/community/shop");

  if (result === "ok") {
    return {
      status: "ok",
      message: `${parsed.data} coin${parsed.data === 1 ? "" : "s"} added (${parsed.data * POINTS_PER_COIN} points used).`,
    };
  }
  if (result === "not_enough_points") return { status: "error", message: "Not enough points for that many coins." };
  return { status: "error", message: "You've reached today's coin limit. Come back tomorrow." };
}