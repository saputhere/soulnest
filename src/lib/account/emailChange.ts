import { createAuthToken, consumeAuthToken } from "@/lib/auth/tokens";
import { getSql } from "@/lib/db";
import { reserveEmailForUser } from "@/lib/email/emailBudget";
import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";
import { reserveSiteEmail } from "@/lib/email/siteBudget";
import { consumeRateLimit } from "@/lib/security/rateLimit";

const ADDRESS_LIMIT_PER_DAY = 3;
const DAY_SECONDS = 24 * 60 * 60;

export class EmailChangeError extends Error {}

/** The member's sign-in email, and whether they have a password (so can change it here). */
export async function getAccountEmail(userId: string): Promise<{ email: string | null; isLocal: boolean }> {
  const sql = getSql();
  const rows = (await sql`
    SELECT login_email, email, password_hash FROM users WHERE id = ${userId}::uuid
  `) as { login_email: string | null; email: string | null; password_hash: string | null }[];

  const row = rows[0];
  return {
    email: row?.login_email ?? row?.email ?? null,
    isLocal: row?.password_hash != null,
  };
}

/** Sends a confirmation link to the NEW address. The change happens only after the link is opened. */
export async function requestEmailChange(userId: string, newEmail: string, name: string): Promise<void> {
  if (!(await consumeRateLimit(`email-change:${userId}`, 3, 60 * 60))) {
    throw new EmailChangeError("You've asked to change your email several times. Please try again later.");
  }
  if (!(await consumeRateLimit(`mail-addr:${newEmail}`, ADDRESS_LIMIT_PER_DAY, DAY_SECONDS))) {
    throw new EmailChangeError("Too many emails have been sent to that address today. Please try again tomorrow.");
  }
  if (!(await reserveEmailForUser(userId))) {
    throw new EmailChangeError("Too many emails were requested today. Please try again tomorrow.");
  }
  if (!(await reserveSiteEmail("transactional"))) {
    throw new EmailChangeError("Email is busy right now. Please try again in a few hours.");
  }

  const base = (process.env.AUTH_URL ?? "").replace(/\/$/, "");
  if (!base) throw new EmailChangeError("This site isn't fully configured yet.");

  const sql = getSql();
  await sql`UPDATE users SET pending_email = ${newEmail}::text WHERE id = ${userId}::uuid`;

  const token = await createAuthToken(userId, "change_email");
  const url = `${base}/account/confirm-email?token=${encodeURIComponent(token)}`;
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi,";

  await sendEmail(
    newEmail,
    "Confirm your new SoulNest email",
    `<p>${greeting}</p>
     <p>Please confirm this address to use it for signing in to SoulNest.</p>
     <p><a href="${url}">Confirm my new email</a></p>
     <p>This link expires in one hour. If you didn't ask for this, you can ignore this email and your address won't change.</p>`,
    `${greeting}\n\nConfirm your new email: ${url}\n\nThis link expires in one hour. If you didn't ask for this, ignore this email.`,
  );
}

export type ConfirmResult = "ok" | "invalid" | "taken";

/** Applies a confirmed email change. Returns why it failed, if it did. */
export async function confirmEmailChange(token: string): Promise<ConfirmResult> {
  const userId = await consumeAuthToken(token, "change_email");
  if (!userId) return "invalid";

  const sql = getSql();
  const pendingRows = (await sql`
    SELECT pending_email FROM users WHERE id = ${userId}::uuid
  `) as { pending_email: string | null }[];
  const pending = pendingRows[0]?.pending_email;
  if (!pending) return "invalid";

  const taken = (await sql`
    SELECT 1 AS ok FROM users
    WHERE lower(coalesce(login_email, email)) = ${pending}::text AND id <> ${userId}::uuid
    LIMIT 1
  `) as { ok: number }[];
  if (taken.length > 0) return "taken";

  try {
    await sql`
      UPDATE users
      SET login_email = ${pending}::text,
          email = ${pending}::text,
          pending_email = NULL,
          email_verified_at = now()
      WHERE id = ${userId}::uuid
    `;
  } catch (error) {
    // 23505: another account claimed the address a moment earlier.
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23505") return "taken";
    throw error;
  }

  return "ok";
}