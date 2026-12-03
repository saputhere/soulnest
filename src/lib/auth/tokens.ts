import { createHash, randomBytes } from "node:crypto";
import { getSql } from "@/lib/db";

export type TokenPurpose = "verify_email" | "reset_password" | "change_email";

const LIFETIME_MS: Record<TokenPurpose, number> = {
  verify_email: 24 * 60 * 60 * 1000,
  reset_password: 60 * 60 * 1000,
  change_email: 60 * 60 * 1000,
};

/** Only a hash of the token is stored, so a database leak can't be used to take over accounts. */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a single-use token. Earlier unused tokens of the same purpose are removed first. */
export async function createAuthToken(userId: string, purpose: TokenPurpose): Promise<string> {
  const sql = getSql();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + LIFETIME_MS[purpose]).toISOString();

  await sql`
    DELETE FROM auth_tokens
    WHERE user_id = ${userId}::uuid AND purpose = ${purpose}::text AND used_at IS NULL
  `;
  await sql`
    INSERT INTO auth_tokens (user_id, purpose, token_hash, expires_at)
    VALUES (${userId}::uuid, ${purpose}::text, ${hashToken(token)}::text, ${expiresAt}::timestamptz)
  `;

  return token;
}

/** Marks a token as used and returns its user ID. Null if unknown, expired, or already used. */
export async function consumeAuthToken(token: string, purpose: TokenPurpose): Promise<string | null> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE auth_tokens
    SET used_at = now()
    WHERE token_hash = ${hashToken(token)}::text
      AND purpose = ${purpose}::text
      AND used_at IS NULL
      AND expires_at > now()
    RETURNING user_id
  `) as { user_id: string }[];

  return rows[0]?.user_id ?? null;
}