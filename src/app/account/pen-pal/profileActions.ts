"use server";

import { revalidatePath } from "next/cache";
import { requireSignedIn } from "@/lib/account/access";
import { lookupPostalCode } from "@/lib/penpal/geoLookup";
import { normalisePostal, penProfileSchema } from "@/lib/penpal/penProfileRules";
import { getOwnPenProfile, saveOwnPenProfile } from "@/lib/penpal/penPalProfileRepository";
import { consumeRateLimit } from "@/lib/security/rateLimit";

export type PenProfileResult = { status: "ok"; message: string } | { status: "error"; message: string };

const fail = (message: string): PenProfileResult => ({ status: "error", message });

const LOCKED_MESSAGE =
  "Your pen pal profile is saved and can't be changed here. Message us on WhatsApp or email, and we'll update it for you.";

/** Creates the member's pen pal profile once. Once saved, the profile is locked and can only be changed by SoulNest. */
export async function savePenPalProfileAction(input: unknown): Promise<PenProfileResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;

  // Checked first, so a locked member doesn't use up the rate limit or a postal lookup.
  if (await getOwnPenProfile(me)) return fail(LOCKED_MESSAGE);

  const parsed = penProfileSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your details.");

  if (!(await consumeRateLimit(`penprofile:${me}`, 10, 3600))) {
    return fail("You've tried to save your profile several times this hour. Please try again later.");
  }

  const postalCode = normalisePostal(parsed.data.postalCode);
  const geo = await lookupPostalCode(parsed.data.country, postalCode);
  if (!geo.ok) return fail(geo.message);

  const result = await saveOwnPenProfile(me, { ...parsed.data, postalCode }, geo.lat, geo.lng);
  if (result === "locked") return fail(LOCKED_MESSAGE);

  revalidatePath("/account");
  revalidatePath("/account/pen-pal");
  revalidatePath("/community/pen-pal");
  return { status: "ok", message: "Your pen pal profile is saved. It can't be changed from here after this." };
}