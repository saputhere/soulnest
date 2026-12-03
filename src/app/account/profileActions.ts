"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSignedIn } from "@/lib/account/access";
import { confirmEmailChange, EmailChangeError, getAccountEmail, requestEmailChange } from "@/lib/account/emailChange";
import { checkEmailDomain } from "@/lib/auth/emailDomain";
import { emailSchema } from "@/lib/auth/schemas";
import { displayNameSchema } from "@/lib/community/postSchema";
import { getSql } from "@/lib/db";

export type ProfileResult =
  | { readonly status: "ok"; readonly message: string }
  | { readonly status: "error"; readonly message: string };

const ok = (message: string): ProfileResult => ({ status: "ok", message });
const fail = (message: string): ProfileResult => ({ status: "error", message });

export async function updateDisplayNameAction(name: string): Promise<ProfileResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);

  const parsed = displayNameSchema.safeParse({ name: name.trim() });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Choose a valid display name.");

  const me = access.viewer.id;
  const newName = parsed.data.name;
  const sql = getSql();

  try {
    await sql`
      UPDATE users SET display_name = ${newName}::text, display_name_set_at = now()
      WHERE id = ${me}::uuid
    `;
  } catch (error) {
    // 23505: another member already uses this display name (case-insensitive).
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23505") {
      return fail("That display name is already taken. Try another.");
    }
    throw error;
  }

  // Keep the name on existing posts and comments in step with the profile.
  await sql`UPDATE posts SET display_name = ${newName}::text WHERE user_id = ${me}::uuid`;
  await sql`UPDATE comments SET display_name = ${newName}::text WHERE user_id = ${me}::uuid`;

  revalidatePath("/", "layout");
  return ok("Your display name is updated.");
}

export async function requestEmailChangeAction(newEmail: string): Promise<ProfileResult> {
  const access = await requireSignedIn();
  if (!access.ok) return fail(access.error);

  const parsed = emailSchema.safeParse(newEmail.trim());
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please enter a valid email address.");

  const domain = await checkEmailDomain(parsed.data);
  if (domain.status === "invalid") return fail(domain.message);

  const me = access.viewer.id;
  const account = await getAccountEmail(me);
  if (!account.isLocal) return fail("Your email comes from Patreon. To change it, update your email on Patreon.");
  if (account.email?.toLowerCase() === parsed.data) return fail("That's already your email address.");

  const sql = getSql();
  const taken = (await sql`
    SELECT 1 AS ok FROM users
    WHERE lower(coalesce(login_email, email)) = ${parsed.data}::text AND id <> ${me}::uuid
    LIMIT 1
  `) as { ok: number }[];
  if (taken.length > 0) return fail("That email is already used by another account.");

  const nameRows = (await sql`SELECT full_name FROM users WHERE id = ${me}::uuid`) as { full_name: string | null }[];

  try {
    await requestEmailChange(me, parsed.data, nameRows[0]?.full_name ?? "");
  } catch (error) {
    return fail(
      error instanceof EmailChangeError ? error.message : "We couldn't send the confirmation email. Please try again later.",
    );
  }

  return ok("We've sent a confirmation link to your new email. Open it to finish the change.");
}

/** Used by the confirmation page. Applies the change, then redirects with the result. */
export async function confirmEmailChangeAction(formData: FormData): Promise<void> {
  const token = formData.get("token");
  const result = typeof token === "string" && token ? await confirmEmailChange(token) : "invalid";
  redirect(`/account/confirm-email?status=${result}`);
}