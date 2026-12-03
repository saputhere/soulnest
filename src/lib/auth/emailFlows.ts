import { reserveEmailForUser } from "@/lib/email/emailBudget";
import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";
import { reserveSiteEmail } from "@/lib/email/siteBudget";
import { consumeRateLimit } from "@/lib/security/rateLimit";
import { createAuthToken } from "./tokens";

/** Limits applied to verification and password-reset emails for one address. */
const ADDRESS_LIMIT_PER_DAY = 3;
const DAY_SECONDS = 24 * 60 * 60;

export class EmailLimitError extends Error {
  constructor(message = "Too many emails were requested today. Please try again tomorrow.") {
    super(message);
    this.name = "EmailLimitError";
  }
}

function appLink(path: string, token: string): string {
  const base = process.env.AUTH_URL;
  if (!base) throw new Error("AUTH_URL is not set.");
  return `${base.replace(/\/$/, "")}${path}?token=${encodeURIComponent(token)}`;
}

/**
 * Runs every check before a verification or reset email is sent:
 * 1. The address hasn't received too many emails today, whoever requested them.
 * 2. The member hasn't used their own daily allowance.
 * 3. The site still has budget left today.
 */
async function reserveTransactionalSend(userId: string, email: string): Promise<void> {
  const addressAllowed = await consumeRateLimit(`mail-addr:${email}`, ADDRESS_LIMIT_PER_DAY, DAY_SECONDS);
  if (!addressAllowed) {
    throw new EmailLimitError("Too many emails have been sent to this address today. Please try again tomorrow.");
  }
  if (!(await reserveEmailForUser(userId))) throw new EmailLimitError();
  if (!(await reserveSiteEmail("transactional"))) {
    throw new EmailLimitError("Email is busy right now. Please try again in a few hours.");
  }
}

export async function sendVerificationEmail(userId: string, email: string, name: string): Promise<void> {
  await reserveTransactionalSend(userId, email);

  const token = await createAuthToken(userId, "verify_email");
  const url = appLink("/verify-email", token);
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi,";

  await sendEmail(
    email,
    "Verify your SoulNest email",
    `<p>${greeting}</p>
     <p>Please confirm your email to finish creating your SoulNest account.</p>
     <p><a href="${url}">Verify my email</a></p>
     <p>This link expires in 24 hours. If you didn't sign up, you can ignore this email.</p>`,
    `${greeting}\n\nConfirm your email: ${url}\n\nThis link expires in 24 hours. If you didn't sign up, ignore this email.`,
  );
}

export async function sendPasswordResetEmail(userId: string, email: string, name: string): Promise<void> {
  await reserveTransactionalSend(userId, email);

  const token = await createAuthToken(userId, "reset_password");
  const url = appLink("/reset-password", token);
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi,";

  await sendEmail(
    email,
    "Reset your SoulNest password",
    `<p>${greeting}</p>
     <p>We received a request to reset your password.</p>
     <p><a href="${url}">Choose a new password</a></p>
     <p>This link expires in one hour. If you didn't ask for this, you can ignore this email. Your password won't change.</p>`,
    `${greeting}\n\nChoose a new password: ${url}\n\nThis link expires in one hour. If you didn't ask for this, ignore this email.`,
  );
}