"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import type { AdminResult } from "@/lib/access/accessRules";
import { getCoinPrice } from "@/lib/access/itemAccess";
import { buyItem } from "@/lib/shop/coinRepository";

const keySchema = z.string().min(3).max(120);

/** Buys one item with coins. The price is read from the database, never from the browser. */
export async function buyWithCoinsAction(itemKey: string): Promise<AdminResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  const key = keySchema.safeParse(itemKey);
  if (!key.success) return { status: "error", message: "That item couldn't be found." };

  const price = await getCoinPrice(key.data);
  if (price === null) return { status: "error", message: "This item isn't for sale with coins." };

  const result = await buyItem(access.viewer.id, key.data, price);
  revalidatePath("/community");
  revalidatePath("/community/shop");

  if (result === "bought") return { status: "ok", message: "Bought. It's now in your collection." };
  if (result === "owned") return { status: "error", message: "You already own this." };
  return { status: "error", message: "Not enough coins for this item." };
}