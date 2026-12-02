"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import * as repo from "@/lib/penpal/penPalContactsRepository";

export type PenPalResult =
  | { readonly status: "ok"; readonly message: string }
  | { readonly status: "error"; readonly message: string };

const ok = (message: string): PenPalResult => ({ status: "ok", message });
const fail = (message: string): PenPalResult => ({ status: "error", message });
const uuid = z.uuid();

async function viewerId(): Promise<string | null> {
  const access = await requireSignedIn();
  return access.ok ? access.viewer.id : null;
}

function refresh(): void {
  revalidatePath("/community/pen-pal");
  revalidatePath("/community");
}

export async function sendPenPalRequestAction(targetId: string): Promise<PenPalResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(targetId).success) return fail("That member couldn't be found.");
  if (me === targetId) return fail("You can't add yourself.");

  const result = await repo.sendPenRequest(me, targetId);
  refresh();

  switch (result) {
    case "sent":
      return ok("Request sent. They'll need to accept it.");
    case "already":
      return ok("Your request is already waiting for a reply.");
    case "incoming":
      return ok("They've already asked you. Accept their request on the Pen pals page.");
    case "connected":
      return ok("You're already pen pals.");
    case "missing":
      return fail("That member couldn't be found.");
  }
}

export async function respondPenPalRequestAction(requestId: string, accept: boolean): Promise<PenPalResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(requestId).success) return fail("This request is no longer available.");

  const done = await repo.respondPenRequest(me, requestId, accept);
  refresh();
  if (!done) return fail("This request is no longer available.");
  return ok(accept ? "You're now pen pals. Choose what you'd like to share." : "Request declined.");
}

export async function setPenPalSharingAction(
  friendId: string,
  sharePhone: boolean,
  shareAddress: boolean,
): Promise<PenPalResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(friendId).success) return fail("That contact couldn't be found.");

  const saved = await repo.setPenSharing(me, friendId, sharePhone, shareAddress);
  refresh();
  if (!saved) return fail("That contact couldn't be found.");
  return ok("Your sharing choices are saved.");
}

export async function removePenPalAction(friendId: string): Promise<PenPalResult> {
  const me = await viewerId();
  if (!me) return fail("Please sign in first.");
  if (!uuid.safeParse(friendId).success) return fail("That contact couldn't be found.");

  await repo.removePenContact(me, friendId);
  refresh();
  return ok("Pen pal removed.");
}