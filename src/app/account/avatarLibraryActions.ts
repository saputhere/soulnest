"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { getSql } from "@/lib/db";
import { canUseAvatar } from "@/lib/library/avatarAccess";

export type AvatarResult = { status: "ok"; message: string } | { status: "error"; message: string };

/** Copies a library picture onto the member's profile, if their plan includes it. */
export async function setAvatarFromLibraryAction(avatarId: string): Promise<AvatarResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  if (!z.uuid().safeParse(avatarId).success) {
    return { status: "error", message: "That picture couldn't be found." };
  }

  if (!(await canUseAvatar(access.viewer.id, avatarId))) {
    return { status: "error", message: "That picture isn't included in your plan." };
  }

  const sql = getSql();
  const rows = (await sql`
    UPDATE users
    SET avatar_data = (SELECT image_data FROM avatar_library WHERE id = ${avatarId}::uuid)
    WHERE id = ${access.viewer.id}::uuid
      AND EXISTS (SELECT 1 FROM avatar_library WHERE id = ${avatarId}::uuid)
    RETURNING id
  `) as { id: string }[];

  if (rows.length === 0) return { status: "error", message: "That picture couldn't be found." };

  revalidatePath("/", "layout");
  return { status: "ok", message: "Your profile picture is updated." };
}