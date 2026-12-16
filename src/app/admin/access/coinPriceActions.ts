"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { AdminResult } from "@/lib/access/accessRules";
import { MAX_COIN_PRICE, setCoinPrice } from "@/lib/access/itemAccess";
import { getAdminViewer } from "@/lib/admin/requireAdmin";

const priceSchema = z.object({
  key: z.string().min(3).max(120),
  price: z.number().int().min(1).max(MAX_COIN_PRICE),
});

/** Saves the coin price for an item set to Coins. Admin only. */
export async function setCoinPriceAction(input: { key: string; price: number }): Promise<AdminResult> {
  if ((await getAdminViewer()) === null) return { status: "error", message: "Only admins can do this." };

  const parsed = priceSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: `Enter a whole number from 1 to ${MAX_COIN_PRICE}.` };

  const saved = await setCoinPrice(parsed.data.key, parsed.data.price);
  if (!saved) return { status: "error", message: "Set this item to Coins first." };

  revalidatePath("/admin/access");
  revalidatePath("/community/shop");
  return { status: "ok", message: "Price saved." };
}