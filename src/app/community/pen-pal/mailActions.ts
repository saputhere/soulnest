"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { addPublicLetter, markPublicLetterRead } from "@/lib/penpal/publicLetterRepository";
import { MAX_LETTER_LENGTH, STATIONERY_IDS, type Stationery } from "@/lib/penpal/slowMailRules";
import * as repo from "@/lib/penpal/slowMailRepository";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { grantEarnedStamps, ownsStamp } from "@/lib/stamps/stampRepository";
import { isStampId } from "@/lib/stamps/stampCatalog";
import { checkImageDataUrl } from "@/lib/social/socialRules";

export type MailResult = { status: "ok"; message: string } | { status: "error"; message: string };

const ok = (message: string): MailResult => ({ status: "ok", message });
const fail = (message: string): MailResult => ({ status: "error", message });

const MIN_LEAD_MS = 10 * 60 * 1000;
const MAX_LEAD_MS = 365 * 24 * 60 * 60 * 1000;

export interface LetterInput {
  readonly body: string;
  readonly imageData: string | null;
  readonly stationery: string;
  readonly stamp: string;
  /** ISO time with offset, chosen by the sender. Omit for the default delay. */
  readonly deliverAt?: string | null;
}

const letterSchema = z.object({
  body: z.string().trim().max(MAX_LETTER_LENGTH, `Letters can be up to ${MAX_LETTER_LENGTH} characters.`),
  stationery: z.enum(STATIONERY_IDS),
});

type Checked =
  | { readonly ok: true; readonly body: string; readonly imageData: string | null; readonly stationery: Stationery; readonly stamp: string }
  | { readonly ok: false; readonly message: string };

/** Checks the text, drawing, paper, and stamp. The stamp must exist and be one the member has collected. */
async function checkLetter(input: LetterInput, viewerId: string): Promise<Checked> {
  const parsed = letterSchema.safeParse({ body: input.body, stationery: input.stationery });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your letter." };

  const image = checkImageDataUrl(input.imageData);
  if (!image.ok) return { ok: false, message: image.message };
  if (!parsed.data.body && !image.value) return { ok: false, message: "Write a letter or add a drawing." };

  if (!isStampId(input.stamp)) return { ok: false, message: "That stamp doesn't exist." };
  if (!(await ownsStamp(viewerId, input.stamp))) {
    return { ok: false, message: "You haven't collected that stamp yet." };
  }

  return {
    ok: true,
    body: parsed.data.body,
    imageData: image.value,
    stationery: parsed.data.stationery,
    stamp: input.stamp,
  };
}

/** Turns the sender's chosen time into a valid arrival time. Null means "use the default delay". */
function resolveArrival(raw: string | null | undefined): { error: string } | { iso: string | null } {
  if (!raw) return { iso: null };
  const time = Date.parse(raw);
  if (Number.isNaN(time)) return { error: "That delivery time isn't valid." };
  const now = Date.now();
  if (time < now + MIN_LEAD_MS) return { error: "Choose a time at least 10 minutes from now." };
  if (time > now + MAX_LEAD_MS) return { error: "Letters can be scheduled up to a year ahead." };
  return { iso: new Date(time).toISOString() };
}

export async function sendLetterAction(input: LetterInput & { partnerId: string }): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;

  if (!z.uuid().safeParse(input.partnerId).success) return fail("That pen pal couldn't be found.");

  const checked = await checkLetter(input, me);
  if (!checked.ok) return fail(checked.message);

  const arrival = resolveArrival(input.deliverAt);
  if ("error" in arrival) return fail(arrival.error);
  const deliverAt = arrival.iso ?? repo.defaultDeliverAt();

  // Twenty letters an hour is far more than a real exchange needs.
  if (!(await consumeRateLimit(`letter:${me}`, 20, 3600))) {
    return fail("You've written a lot in one hour. Please take a break and try again later.");
  }

  const outcome = await repo.sendLetter(
    me,
    input.partnerId,
    checked.body,
    checked.imageData,
    checked.stationery,
    checked.stamp,
    deliverAt,
  );

  await grantEarnedStamps(me);
  revalidatePath(`/community/pen-pal/${input.partnerId}`);
  revalidatePath("/community/pen-pal");

  if (outcome === "sent") {
    return ok(arrival.iso ? "Your letter is scheduled." : "Your letter is on its way.");
  }
  if (outcome === "in_transit") return fail("Your last letter is still on its way. You can write again once it arrives.");
  return fail("You can send letters only to your pen pals.");
}

export async function sendPublicLetterAction(input: LetterInput): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;

  const checked = await checkLetter(input, me);
  if (!checked.ok) return fail(checked.message);

  if (!(await consumeRateLimit(`public-letter:${me}`, 5, 3600))) {
    return fail("You've shared several public letters this hour. Please try again a little later.");
  }

  const id = await addPublicLetter(me, {
    body: checked.body,
    imageData: checked.imageData,
    stationery: checked.stationery,
    stampId: checked.stamp,
  });
  if (!id) return fail("Choose your community name before sharing a letter.");

  await grantEarnedStamps(me);
  revalidatePath("/community");
  return ok("Your letter is shared with the community.");
}

export async function openLetterAction(letterId: string): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  if (!z.uuid().safeParse(letterId).success) return fail("This letter couldn't be opened.");

  await repo.markLetterRead(access.viewer.id, letterId);
  revalidatePath("/community/pen-pal");
  return ok("Opened.");
}

export async function markPublicLetterReadAction(letterId: string): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  if (!z.uuid().safeParse(letterId).success) return fail("This letter couldn't be opened.");

  const recorded = await markPublicLetterRead(access.viewer.id, letterId);
  if (recorded) await grantEarnedStamps(access.viewer.id);
  return ok("Opened.");
}