"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isRule, type AdminResult } from "@/lib/access/accessRules";
import { setOverride } from "@/lib/access/itemAccess";
import { EDIT_PUBLIC_LETTER_KEY } from "@/lib/access/letterEditAccess";
import { getAdminViewer } from "@/lib/admin/requireAdmin";
import { avatarKey } from "@/lib/library/avatarAccess";
import {
  addAvatar,
  addCustomStamp,
  deleteAvatar,
  deleteCustomStamp,
  isAcceptableAvatar,
  isAcceptableStamp,
  setCustomStampActive,
} from "@/lib/library/libraryRepository";
import { STATIONERY_IDS } from "@/lib/penpal/slowMailRules";
import { customStampKey } from "@/lib/stamps/customStampIds";
import { STAMPS } from "@/lib/stamps/stampCatalog";

const fail = (message: string): AdminResult => ({ status: "error", message });
const done = (message: string): AdminResult => ({ status: "ok", message });

const labelSchema = z.string().trim().min(1, "Add a name.").max(40, "Keep the name under 40 characters.");
const uuidSchema = z.uuid();

async function isAdmin(): Promise<boolean> {
  return (await getAdminViewer()) !== null;
}

function refreshAll(): void {
  revalidatePath("/admin/access");
  revalidatePath("/account");
  revalidatePath("/community");
  revalidatePath("/community/pen-pal");
}

/** Only keys this app knows about can be changed, so the permissions table can't fill with junk. */
function isKnownKey(key: string): boolean {
  if (key === EDIT_PUBLIC_LETTER_KEY) return true;
  if (key.startsWith("paper:")) return (STATIONERY_IDS as readonly string[]).includes(key.slice(6));
  if (key.startsWith("avatar:")) return uuidSchema.safeParse(key.slice(7)).success;
  if (key.startsWith("stamp:custom:")) return uuidSchema.safeParse(key.slice(13)).success;
  if (key.startsWith("stamp:")) return STAMPS.some((stamp) => stamp.id === key.slice(6));
  return false;
}

export async function uploadAvatarAction(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return fail("Only admins can do this.");

  const label = labelSchema.safeParse(formData.get("label"));
  if (!label.success) return fail(label.error.issues[0]?.message ?? "Add a name.");

  const imageData = String(formData.get("imageData") ?? "");
  const problem = isAcceptableAvatar(imageData);
  if (problem) return fail(problem);

  await addAvatar(label.data, imageData);
  refreshAll();
  return done("Picture added to the library.");
}

export async function deleteAvatarAction(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return fail("Only admins can do this.");

  const id = uuidSchema.safeParse(formData.get("id"));
  if (!id.success) return fail("That picture couldn't be found.");

  await deleteAvatar(id.data);
  await setOverride(avatarKey(id.data), null);
  refreshAll();
  return done("Picture removed.");
}

export async function uploadStampAction(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return fail("Only admins can do this.");

  const label = labelSchema.safeParse(formData.get("label"));
  if (!label.success) return fail(label.error.issues[0]?.message ?? "Add a name.");

  const imageData = String(formData.get("imageData") ?? "");
  const problem = isAcceptableStamp(imageData);
  if (problem) return fail(problem);

  await addCustomStamp(label.data, imageData);
  refreshAll();
  return done("Stamp added. Set who can use it in the permissions grid.");
}

export async function toggleCustomStampAction(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return fail("Only admins can do this.");

  const id = uuidSchema.safeParse(formData.get("id"));
  if (!id.success) return fail("That stamp couldn't be found.");

  await setCustomStampActive(id.data, formData.get("active") === "true");
  refreshAll();
  return done("Stamp updated.");
}

export async function deleteCustomStampAction(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return fail("Only admins can do this.");

  const id = uuidSchema.safeParse(formData.get("id"));
  if (!id.success) return fail("That stamp couldn't be found.");

  await deleteCustomStamp(id.data);
  await setOverride(customStampKey(id.data), null);
  refreshAll();
  return done("Stamp removed.");
}

export async function setRuleAction(formData: FormData): Promise<AdminResult> {
  if (!(await isAdmin())) return fail("Only admins can do this.");

  const key = String(formData.get("key") ?? "");
  const rule = String(formData.get("rule") ?? "");
  if (!isKnownKey(key)) return fail("That item couldn't be found.");

  if (rule === "default") {
    await setOverride(key, null);
  } else if (isRule(rule)) {
    await setOverride(key, rule);
  } else {
    return fail("Choose a valid option.");
  }

  refreshAll();
  return done("Saved.");
}