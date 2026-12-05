"use server";

import { revalidatePath } from "next/cache";
import { requireSignedIn } from "@/lib/account/access";
import { checkSignature, type Signature } from "@/lib/signature/signatureRules";
import { saveProfileSignature } from "@/lib/signature/signatureRepository";

export type SignatureResult = { status: "ok"; message: string } | { status: "error"; message: string };

export async function saveProfileSignatureAction(input: Signature): Promise<SignatureResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  const checked = checkSignature(input);
  if (!checked.ok) return { status: "error", message: checked.message };
  if (!checked.value) return { status: "error", message: "Add a signature first." };

  await saveProfileSignature(access.viewer.id, checked.value);
  revalidatePath("/account");
  return { status: "ok", message: "Your signature is saved." };
}

export async function removeProfileSignatureAction(): Promise<SignatureResult> {
  const access = await requireSignedIn();
  if (!access.ok) return { status: "error", message: access.error };

  await saveProfileSignature(access.viewer.id, null);
  revalidatePath("/account");
  return { status: "ok", message: "Your signature was removed." };
}