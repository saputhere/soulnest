import { getSql } from "@/lib/db";

export interface LocalAccount {
  readonly id: string;
  readonly name: string;
  readonly role: "member" | "admin";
  readonly passwordHash: string;
  readonly verified: boolean;
}

interface LocalAccountRow {
  id: string;
  full_name: string | null;
  role: "member" | "admin";
  password_hash: string;
  email_verified_at: string | null;
}

export type CreateLocalAccountResult =
  | { readonly status: "created"; readonly id: string }
  | { readonly status: "taken" }
  | { readonly status: "unverified_exists" }
  | { readonly status: "patreon_account_exists" };

/** Finds a local account by email, verified or not. Patreon-only accounts never match. */
export async function findLocalAccount(email: string): Promise<LocalAccount | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, full_name, role, password_hash, email_verified_at
    FROM users
    WHERE lower(login_email) = ${email}::text AND password_hash IS NOT NULL
    LIMIT 1
  `) as LocalAccountRow[];

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    name: row.full_name ?? "",
    role: row.role,
    passwordHash: row.password_hash,
    verified: row.email_verified_at !== null,
  };
}

export async function markEmailVerified(userId: string): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users SET email_verified_at = COALESCE(email_verified_at, now())
    WHERE id = ${userId}::uuid
  `;
}

export async function setPasswordHash(userId: string, passwordHash: string): Promise<void> {
  const sql = getSql();
  await sql`UPDATE users SET password_hash = ${passwordHash}::text WHERE id = ${userId}::uuid`;
}

/** Creates an unverified email account. Refuses when the email already belongs to any account. */
export async function createLocalAccount(input: {
  readonly email: string;
  readonly name: string;
  readonly displayName: string;
  readonly passwordHash: string;
}): Promise<CreateLocalAccountResult> {
  const sql = getSql();

  const existing = (await sql`
    SELECT id, patreon_id, password_hash, email_verified_at
    FROM users
    WHERE lower(coalesce(login_email, email)) = ${input.email}::text
    LIMIT 1
  `) as { id: string; patreon_id: string | null; password_hash: string | null; email_verified_at: string | null }[];

  const found = existing[0];
  if (found?.patreon_id) return { status: "patreon_account_exists" };
  if (found?.password_hash && !found.email_verified_at) return { status: "unverified_exists" };
  if (found) return { status: "taken" };

  try {
    const rows = (await sql`
      INSERT INTO users (login_email, full_name, display_name, password_hash)
      VALUES (${input.email}::text, ${input.name}::text, ${input.displayName}::text, ${input.passwordHash}::text)
      RETURNING id
    `) as { id: string }[];

    return { status: "created", id: rows[0].id };
  } catch (error) {
    // 23505 is PostgreSQL's unique-violation code: a taken display name or a sign-up race.
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23505") {
      return { status: "taken" };
    }
    throw error;
  }
}