"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { DAILY_LIMIT_MESSAGE } from "@/lib/membership/dailyLimits";
import { SPEED_POST_AVAILABLE, transitBetween } from "@/lib/penpal/deliveryZones";
import { accessFor, grantEarnedPapers, ownsPaper } from "@/lib/penpal/paperRepository";
import { addPublicLetter, markPublicLetterRead } from "@/lib/penpal/publicLetterRepository";
import { MAX_LETTER_LENGTH, MAX_LETTERS_IN_TRANSIT, STATIONERY_IDS, type Stationery } from "@/lib/penpal/slowMailRules";
import * as repo from "@/lib/penpal/slowMailRepository";
import { checkSignature, type Signature } from "@/lib/signature/signatureRules";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { grantEarnedStamps } from "@/lib/stamps/stampRepository";
import { isStampId } from "@/lib/stamps/stampCatalog";
import { checkImageDataUrl } from "@/lib/social/socialRules";
import { isStampAllowed } from "@/lib/stamps/stampAccess";
import { isCustomStampId } from "@/lib/stamps/customStampIds";

export type MailResult = { status: "ok"; message: string } | { status: "error"; message: string };

const ok = (message: string): MailResult => ({ status: "ok", message });
const fail = (message: string): MailResult => ({ status: "error", message });

const MIN_LEAD_MS = 10 * 60 * 1000;
const MAX_LEAD_MS = 365 * 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

export interface LetterInput {
  readonly body: string;
  readonly imageData: string | null;
  readonly stationery: string;
  readonly stamp: string;
  /** ISO time with offset, chosen by the sender. Omit for the standard route time. */
  readonly deliverAt?: string | null;
  /** "standard" is the only working option. "speed" is reserved for the premium service. */
  readonly service?: "standard" | "speed";
  /** The signature to sign the letter with. Null for no signature. */
  readonly signature?: Signature | null;
}

const letterSchema = z.object({
  body: z.string().trim().max(MAX_LETTER_LENGTH, `Letters can be up to ${MAX_LETTER_LENGTH} characters.`),
  stationery: z.enum(STATIONERY_IDS),
});

type Checked =
  | {
      readonly ok: true;
      readonly body: string;
      readonly imageData: string | null;
      readonly stationery: Stationery;
      readonly stamp: string;
      readonly signature: Signature | null;
    }
  | { readonly ok: false; readonly message: string };

/**
 * Checks the text, drawing, paper, stamp, and signature. Paper and stamp must be unlocked by the member.
 * Admins skip the stamp ownership check, since every stamp is open to them.
 */
async function checkLetter(input: LetterInput, viewerId: string, isAdmin: boolean): Promise<Checked> {
  const parsed = letterSchema.safeParse({ body: input.body, stationery: input.stationery });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your letter." };
  }

  if (!(await ownsPaper(viewerId, parsed.data.stationery))) {
    return { ok: false, message: "You haven't unlocked that paper yet." };
  }

  const image = checkImageDataUrl(input.imageData);
  if (!image.ok) return { ok: false, message: image.message };
  if (!parsed.data.body && !image.value) return { ok: false, message: "Write a letter or add a drawing." };

  if (!isStampId(input.stamp) && !isCustomStampId(input.stamp)) {
    return { ok: false, message: "That stamp doesn't exist." };
  }
  if (!(await isStampAllowed(viewerId, input.stamp))) {
    return { ok: false, message: "You haven't unlocked that stamp yet." };
  }

  const signature = checkSignature(input.signature ?? null);
  if (!signature.ok) return { ok: false, message: signature.message };

  return {
    ok: true,
    body: parsed.data.body,
    imageData: image.value,
    stationery: parsed.data.stationery,
    stamp: input.stamp,
    signature: signature.value,
  };
}

/**
 * Validates a scheduled arrival. It must be in the future, within a year, and no earlier than the
 * route allows. Null means the member didn't schedule, so the standard route time applies.
 */
function resolveArrival(
  raw: string | null | undefined,
  routeHours: number,
  minLeadMs: number,
): { error: string } | { iso: string | null } {
  if (!raw) return { iso: null };

  const time = Date.parse(raw);
  if (Number.isNaN(time)) return { error: "That delivery time isn't valid." };

  const now = Date.now();
  const earliest = now + Math.max(minLeadMs, routeHours * HOUR_MS);
  if (time < earliest) {
    return { error: `This route takes at least ${routeHours} hours. Choose a later time.` };
  }
  if (time > now + MAX_LEAD_MS) return { error: "Letters can be scheduled up to a year ahead." };

  return { iso: new Date(time).toISOString() };
}

export async function sendLetterAction(input: LetterInput & { partnerId: string }): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;
  const isAdmin = (await accessFor(me)).isAdmin;

  if (!z.uuid().safeParse(input.partnerId).success) return fail("That pen pal couldn't be found.");
  if (input.service === "speed" && !SPEED_POST_AVAILABLE) return fail("Speed Post is coming soon.");

  const checked = await checkLetter(input, me, isAdmin);
  if (!checked.ok) return fail(checked.message);

  // The route is worked out on the server from saved postal-code coordinates. The browser can't change it.
  // Admins send without a route, so the postal-code requirement and the time gap don't apply to them.
  const route = await transitBetween(me, input.partnerId);
  if (!isAdmin && !route.ready) {
    return fail("Both of you need a pen pal profile with a postal code before letters can be sent.");
  }

  const hours = isAdmin ? 0 : route.hours;
  const arrival = resolveArrival(input.deliverAt, hours, isAdmin ? 0 : MIN_LEAD_MS);
  if ("error" in arrival) return fail(arrival.error);

  const deliverAt = arrival.iso ?? new Date(Date.now() + hours * HOUR_MS).toISOString();

  // Twenty letters an hour is far more than a real exchange needs. Admins are not limited.
  if (!isAdmin && !(await consumeRateLimit(`letter:${me}`, 20, 3600))) {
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
    checked.signature,
    isAdmin,
  );

  await grantEarnedStamps(me);
  await grantEarnedPapers(me);
  revalidatePath(`/community/pen-pal/${input.partnerId}`);
  revalidatePath("/community/pen-pal");

  if (outcome === "sent") {
    if (arrival.iso) return ok("Your letter is scheduled.");
    if (isAdmin) return ok("Sent. It arrives straight away.");
    return ok(`Your letter is on its way. ${route.label}`);
  }
  if (outcome === "daily_limit") return fail(DAILY_LIMIT_MESSAGE);
  if (outcome === "in_transit") {
    return fail(
      `You already have ${MAX_LETTERS_IN_TRANSIT} letters on the way. You can write again when one arrives.`,
    );
  }
  return fail("You can send letters only to your pen pals.");
}

export async function sendPublicLetterAction(input: LetterInput): Promise<MailResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;
  const isAdmin = (await accessFor(me)).isAdmin;

  const checked = await checkLetter(input, me, isAdmin);
  if (!checked.ok) return fail(checked.message);

  if (!isAdmin && !(await consumeRateLimit(`public-letter:${me}`, 5, 3600))) {
    return fail("You've shared several public letters this hour. Please try again a little later.");
  }

  const id = await addPublicLetter(me, {
    body: checked.body,
    imageData: checked.imageData,
    stationery: checked.stationery,
    stampId: checked.stamp,
    signature: checked.signature,
  });
  if (!id) return fail("Choose your community name before sharing a letter.");

  await grantEarnedStamps(me);
  await grantEarnedPapers(me);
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