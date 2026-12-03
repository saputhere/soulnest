"use server";

import { revalidatePath } from "next/cache";
import { requireSignedIn } from "@/lib/account/access";
import { getSql } from "@/lib/db";
import { checkAvatarDataUrl } from "@/lib/social/socialRules";
import { consumeRateLimit } from "@/lib/security/rateLimit";

export type AvatarResult =
  | { readonly status: "ok"; readonly message: string }
  | { readonly status: "error"; readonly message: string };

function refreshPages(): void {
  revalidatePath("/account");
  revalidatePath("/");
  revalidatePath("/community");
}

export async function saveAvatarAction(dataUrl: string): Promise<AvatarResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  // Ten uploads an hour is plenty for a profile photo.
  if (!(await consumeRateLimit(`avatar:${access.viewer.id}`, 10, 3600))) {
    return { status: "error", message: "You've changed your photo a lot today. Please try again later." };
  }

  const check = checkAvatarDataUrl(dataUrl);
  if (!check.ok) return { status: "error", message: check.message };
  if (!check.value) return { status: "error", message: "Please choose a photo." };

  const sql = getSql();
  await sql`UPDATE users SET avatar_data = ${check.value}::text WHERE id = ${access.viewer.id}::uuid`;

  refreshPages();
  return { status: "ok", message: "Your profile photo is saved." };
}

export async function removeAvatarAction(): Promise<AvatarResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  const sql = getSql();
  await sql`UPDATE users SET avatar_data = NULL WHERE id = ${access.viewer.id}::uuid`;

  refreshPages();
  return { status: "ok", message: "Your profile photo was removed." };
}