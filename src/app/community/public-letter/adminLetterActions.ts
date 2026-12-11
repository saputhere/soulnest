"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSignedIn } from "@/lib/account/access";
import { canEditOwnPublicLetters, letterEditOptionsFor } from "@/lib/access/letterEditAccess";
import { accessFor } from "@/lib/penpal/paperRepository";
import { deletePublicLetter, updatePublicLetter } from "@/lib/penpal/publicLetterRepository";
import { MAX_LETTER_LENGTH, type Stationery } from "@/lib/penpal/slowMailRules";
import { checkSignature, type Signature } from "@/lib/signature/signatureRules";

export type LetterActionResult = { status: "ok"; message: string } | { status: "error"; message: string };

export interface LetterEditInput {
  readonly letterId: string;
  readonly body: string;
  readonly stationery: string;
  /** Used only when the viewer is an admin. Ignored for everyone else. */
  readonly stamp: string;
  readonly signature: Signature | null;
}

const fail = (message: string): LetterActionResult => ({ status: "error", message });
const ok = (message: string): LetterActionResult => ({ status: "ok", message });
const idSchema = z.uuid();

/** Changes a letter's text, paper, and signature. Only admins can also change the stamp. */
export async function updatePublicLetterAction(input: LetterEditInput): Promise<LetterActionResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);
  const me = access.viewer.id;

  const role = await accessFor(me);
  if (!role.isAdmin && !(await canEditOwnPublicLetters(me))) {
    return fail("Editing public letters isn't included in your membership yet.");
  }

  if (!idSchema.safeParse(input.letterId).success) return fail("That letter couldn't be found.");

  if (input.body.trim().length === 0) return fail("The letter can't be empty.");
  if (input.body.length > MAX_LETTER_LENGTH) {
    return fail(`The letter is too long. Keep it under ${MAX_LETTER_LENGTH} characters, including formatting.`);
  }

  const options = await letterEditOptionsFor(me);
  if (!options.papers.includes(input.stationery as Stationery)) {
    return fail("You can't use that paper.");
  }

  // Only admins can change the stamp. For everyone else, the repository keeps the stamp the letter already has.
  if (role.isAdmin && !options.stamps.some((stamp) => stamp.id === input.stamp)) {
    return fail("You can't use that stamp.");
  }

  const signature = checkSignature(input.signature ?? null);
  if (!signature.ok) return fail(signature.message);

  const updated = await updatePublicLetter(
    input.letterId,
    {
      body: input.body,
      stationery: input.stationery as Stationery,
      stampId: input.stamp,
      signature: signature.value,
    },
    me,
    role.isAdmin,
  );
  if (!updated) return fail("You can only change letters you wrote.");

  revalidatePath("/community");
  return ok("Letter updated.");
}

/** Deletes a public letter. Admin only. */
export async function deletePublicLetterAction(letterId: string): Promise<LetterActionResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);

  const role = await accessFor(access.viewer.id);
  if (!role.isAdmin) return fail("Only admins can delete public letters.");

  if (!idSchema.safeParse(letterId).success) return fail("That letter couldn't be found.");

  const removed = await deletePublicLetter(letterId);
  if (!removed) return fail("That letter couldn't be found.");

  revalidatePath("/community");
  return ok("Letter deleted.");
}