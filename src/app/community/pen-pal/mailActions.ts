"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { MAX_LETTER_LENGTH, STATIONERY_IDS } from "@/lib/penpal/slowMailRules";
import * as repo from "@/lib/penpal/slowMailRepository";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { checkImageDataUrl } from "@/lib/social/socialRules";

export type MailResult = { status: "ok"; message: string } | { status: "error"; message: string };

const ok = (message: string): MailResult => ({ status: "ok", message });
const fail = (message: string): MailResult => ({ status: "error", message });

const sendSchema = z.object({
  partnerId: z.uuid(),
  body: z.string().trim().max(MAX_LETTER_LENGTH, `Letters can be up to ${MAX_LETTER_LENGTH} characters.`),
  stationery: z.enum(STATIONERY_IDS),
});

export async function sendLetterAction(input: {
  partnerId: string;
  body: string;
  imageData: string | null;
  stationery: string;
  stamp: string;
}): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);

  const parsed = sendSchema.safeParse({ partnerId: input.partnerId, body: input.body, stationery: input.stationery });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your letter.");

  const image = checkImageDataUrl(input.imageData);
  if (!image.ok) return fail(image.message);
  if (!parsed.data.body && !image.value) return fail("Write a letter or add a photo.");

  // Twenty letters an hour is far more than a real exchange needs.
  if (!(await consumeRateLimit(`letter:${access.viewer.id}`, 20, 3600))) {
    return fail("You've written a lot in one hour. Please take a break and try again later.");
  }

  const outcome = await repo.sendLetter(
    access.viewer.id,
    parsed.data.partnerId,
    parsed.data.body,
    image.value,
    parsed.data.stationery,
  );

  revalidatePath(`/community/pen-pal/${parsed.data.partnerId}`);
  revalidatePath("/community/pen-pal");

  if (outcome === "sent") return ok("Your letter is on its way.");
  if (outcome === "in_transit") return fail("Your last letter is still on its way. You can write again once it arrives.");
  return fail("You can send letters only to your pen pals.");
}

export async function openLetterAction(letterId: string): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  if (!z.uuid().safeParse(letterId).success) return fail("This letter couldn't be opened.");

  await repo.markLetterRead(access.viewer.id, letterId);
  revalidatePath("/community/pen-pal");
  return ok("Opened.");
}