"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { checkEmailDomain, suggestEmailFix } from "@/lib/auth/emailDomain";
import { EmailLimitError, sendPasswordResetEmail, sendVerificationEmail } from "@/lib/auth/emailFlows";
import {
  createLocalAccount,
  findLocalAccount,
  markEmailVerified,
  setPasswordHash,
} from "@/lib/auth/localAccounts";
import { hashPassword, verifyPassword } from "@/lib/auth/passwords";
import {
  emailSchema,
  getPasswordChecks,
  loginSchema,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  signupSchema,
} from "@/lib/auth/schemas";
import { consumeAuthToken } from "@/lib/auth/tokens";
import { consumeRateLimit } from "@/lib/security/rateLimit";

export type AuthFormState =
  | { readonly status: "idle" }
  | { readonly status: "ok"; readonly message: string }
  | { readonly status: "error"; readonly message: string }
  | { readonly status: "unverified"; readonly message: string; readonly email: string };

const GENERIC_RESET_MESSAGE = "If an account exists for that email, we've sent a reset link.";
const GENERIC_RESEND_MESSAGE = "If that account is waiting for verification, we've sent a new link.";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Only paths on this site are allowed, so sign-in can't send people elsewhere. */
function safeRedirect(formData: FormData): string {
  const target = text(formData, "redirectTo");
  return target.startsWith("/") && !target.startsWith("//") ? target : "/";
}

async function clientAddress(): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

async function signInLocal(email: string, password: string, redirectTo: string): Promise<AuthFormState> {
  try {
    await signIn("local", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      return { status: "error", message: "That email or password isn't right." };
    }
    throw error;
  }
  return { status: "idle" };
}

export async function signInWithPatreonTo(formData: FormData): Promise<void> {
  await signIn("patreon", { redirectTo: safeRedirect(formData) });
}

export async function signInWithPassword(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const ip = await clientAddress();
  const email = text(formData, "email").trim().toLowerCase();
  const allowed =
    (await consumeRateLimit(`login-ip:${ip}`, 30, 900)) && (await consumeRateLimit(`login-email:${email}`, 8, 900));
  if (!allowed) {
    return { status: "error", message: "Too many attempts. Please wait 15 minutes and try again." };
  }

  const parsed = loginSchema.safeParse({ email, password: text(formData, "password") });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  // Explains why login failed when the password is right but the email isn't verified yet.
  const account = await findLocalAccount(parsed.data.email);
  if (account && !account.verified && (await verifyPassword(parsed.data.password, account.passwordHash))) {
    return {
      status: "unverified",
      email: parsed.data.email,
      message: "Please verify your email first. Open the link we sent you, or request a new one below.",
    };
  }

  return signInLocal(parsed.data.email, parsed.data.password, safeRedirect(formData));
}

export async function signUpWithPassword(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const ip = await clientAddress();
  if (!(await consumeRateLimit(`signup-ip:${ip}`, 5, 3600))) {
    return { status: "error", message: "Too many sign-ups from this connection. Please try again later." };
  }

  const parsed = signupSchema.safeParse({
    name: text(formData, "name"),
    displayName: text(formData, "displayName"),
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  const suggestion = suggestEmailFix(parsed.data.email);
  if (suggestion) return { status: "error", message: `Did you mean ${suggestion}?` };

  const domain = await checkEmailDomain(parsed.data.email);
  if (domain.status === "invalid") return { status: "error", message: domain.message };

  const created = await createLocalAccount({
    email: parsed.data.email,
    name: parsed.data.name,
    displayName: parsed.data.displayName,
    passwordHash: await hashPassword(parsed.data.password),
  });

  if (created.status === "patreon_account_exists") {
    return { status: "error", message: "This email already has a Patreon account. Continue with Patreon instead." };
  }
  if (created.status === "unverified_exists") {
    return {
      status: "error",
      message: "An account with this email is waiting for verification. Log in to request a new link.",
    };
  }
  if (created.status === "taken") {
    return { status: "error", message: "That email or display name is already taken." };
  }

  try {
    await sendVerificationEmail(created.id, parsed.data.email, parsed.data.name);
  } catch (error) {
    const message =
      error instanceof EmailLimitError
        ? error.message
        : "Your account is ready, but we couldn't send the verification email. Log in to request a new link.";
    return { status: "error", message };
  }

  return {
    status: "ok",
    message: "Account created. Check your email and confirm the link to finish. Then you can log in.",
  };
}

export async function resendVerificationAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(text(formData, "email"));
  if (parsed.success && (await consumeRateLimit(`resend:${parsed.data}`, 5, 3600))) {
    const account = await findLocalAccount(parsed.data);
    if (account && !account.verified) {
      await sendVerificationEmail(account.id, parsed.data, account.name).catch(() => undefined);
    }
  }
  // Same answer whether or not the account exists, so this can't reveal accounts.
  return { status: "ok", message: GENERIC_RESEND_MESSAGE };
}

export async function requestPasswordResetAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(text(formData, "email"));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please enter a valid email address." };
  }

  const ip = await clientAddress();
  if ((await consumeRateLimit(`reset-ip:${ip}`, 5, 3600)) && (await consumeRateLimit(`reset:${parsed.data}`, 3, 3600))) {
    const account = await findLocalAccount(parsed.data);
    if (account) {
      await sendPasswordResetEmail(account.id, parsed.data, account.name).catch(() => undefined);
    }
  }
  // Same answer whether or not the account exists.
  return { status: "ok", message: GENERIC_RESET_MESSAGE };
}

export async function resetPasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const token = text(formData, "token");
  const password = text(formData, "password");

  if (!token) return { status: "error", message: "This reset link is invalid. Request a new one." };
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return { status: "error", message: `Use between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.` };
  }
  if (!getPasswordChecks(password).every((check) => check.passed)) {
    return {
      status: "error",
      message: "Your password needs a letter and a number, and can't be a common password.",
    };
  }

  // Checked before the token is used, so a weak password doesn't burn the link.
  const userId = await consumeAuthToken(token, "reset_password");
  if (!userId) {
    return { status: "error", message: "This reset link has expired or was already used. Request a new one." };
  }

  await setPasswordHash(userId, await hashPassword(password));
  // Using the reset link proves the member controls this email, so it counts as verified.
  await markEmailVerified(userId);

  return { status: "ok", message: "Your password is updated. You can log in now." };
}

/** Called from the verify-email page. Consumes the token, then redirects with the result. */
export async function confirmEmailAction(formData: FormData): Promise<void> {
  const token = text(formData, "token");
  const userId = token ? await consumeAuthToken(token, "verify_email") : null;

  if (userId) {
    await markEmailVerified(userId);
    redirect("/verify-email?status=ok");
  }
  redirect("/verify-email?status=invalid");
}

export async function signOutFromHome(): Promise<void> {
  await signOut({ redirectTo: "/" });
}