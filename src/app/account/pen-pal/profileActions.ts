"use server";

import { revalidatePath } from "next/cache";
import { requireSignedIn } from "@/lib/account/access";
import { lookupPostalCode } from "@/lib/penpal/geoLookup";
import { normalisePostal, penProfileSchema } from "@/lib/penpal/penProfileRules";
import { getOwnPenProfile, saveOwnPenProfile } from "@/lib/penpal/penPalProfileRepository";
import { consumeRateLimit } from "@/lib/security/rateLimit";

export type PenProfileResult = { status: "ok"; message: string } | { status: "error"; message: string };

const fail = (message: string): PenProfileResult => ({ status: "error", message });

/** Creates or updates the member's pen pal profile. Changes apply straight away. */
export async function savePenPalProfileAction(input: unknown): Promise<PenProfileResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;

  const parsed = penProfileSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your details.");

  if (!(await consumeRateLimit(`penprofile:${me}`, 10, 3600))) {
    return fail("You've saved your profile several times this hour. Please try again later.");
  }

  const postalCode = normalisePostal(parsed.data.postalCode);
  const geo = await lookupPostalCode(parsed.data.country, postalCode);
  if (!geo.ok) return fail(geo.message);

  const wasNew = (await getOwnPenProfile(me)) === null;
  await saveOwnPenProfile(me, { ...parsed.data, postalCode }, geo.lat, geo.lng);

  revalidatePath("/account");
  revalidatePath("/account/pen-pal");
  revalidatePath("/community/pen-pal");
  return {
    status: "ok",
    message: wasNew ? "Your pen pal profile is saved." : "Your pen pal profile is updated.",
  };
}