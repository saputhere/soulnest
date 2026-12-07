"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { DAILY_LIMIT_MESSAGE, takeDailyAllowance } from "@/lib/membership/dailyLimits";
import * as penPal from "@/lib/social/penPalRepository";
import * as social from "@/lib/social/socialRepository";

export type SocialResult =
  | { readonly status: "ok"; readonly message: string }
  | { readonly status: "error"; readonly message: string };

const ok = (message: string): SocialResult => ({ status: "ok", message });
const fail = (message: string): SocialResult => ({ status: "error", message });
const uuid = z.uuid();

async function viewerId(): Promise<string | null> {
  const access = await requireSignedIn();
  return access.ok ? access.viewer.id : null;
}

function refresh(): void {
  revalidatePath("/community", "layout");
}

export async function setPrivacyAction(isPrivate: boolean): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");

  await social.setPrivacy(me, isPrivate);
  refresh();
  return ok(isPrivate ? "Your account is now private." : "Your account is now public.");
}

export async function setEmailNotificationsAction(on: boolean): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");

  await social.setEmailNotifications(me, on);
  refresh();
  return ok(on ? "You'll get an email when people you follow post." : "Follower emails are turned off.");
}

export async function followAction(targetId: string): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(targetId).success) return fail("That member couldn't be found.");

  // Free members get a few follows a day. Counted just before the follow is saved.
  if (!(await takeDailyAllowance(me, "follow"))) return fail(DAILY_LIMIT_MESSAGE);

  await social.requestFollow(me, targetId);
  refresh();
  return ok("Done. If they're private, they'll need to accept your request.");
}

export async function unfollowAction(targetId: string): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(targetId).success) return fail("That member couldn't be found.");

  await social.unfollow(me, targetId);
  refresh();
  return ok("Unfollowed.");
}

export async function respondToRequestAction(followerId: string, accept: boolean): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(followerId).success) return fail("That request is no longer available.");

  if (accept) {
    const accepted = await social.acceptRequest(me, followerId);
    refresh();
    return accepted
      ? ok("Request accepted. You can now message each other.")
      : fail("That request is no longer available.");
  }

  await social.declineRequest(me, followerId);
  refresh();
  return ok("Request declined.");
}

export async function joinPenPalAction(): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");

  const result = await penPal.joinPenPal(me);
  refresh();
  return ok(
    result === "matched"
      ? "You've been matched with a pen pal. Say hello."
      : "You're on the list. We'll match you soon.",
  );
}

export async function endPenPalAction(): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");

  await penPal.endPenPal(me);
  refresh();
  return ok("Pen pal friendship ended.");
}

export async function connectPenPalAction(partnerId: string): Promise<SocialResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(partnerId).success) return fail("That member couldn't be found.");

  let connected = false;
  try {
    connected = await penPal.connectWithPartner(me, partnerId);
  } catch {
    connected = false;
  }

  refresh();
  return connected
    ? ok("Matched. Say hello.")
    : fail("That member is no longer waiting, or you need to join the pen pal list first.");
}