import { getSql } from "@/lib/db";

export interface GoogleMember {
  readonly id: string;
  readonly role: "member" | "admin";
}

interface MemberRow {
  id: string;
  role: "member" | "admin";
}

/**
 * Finds or creates the member for a Google sign-in. Google only tells us about accounts whose email
 * it has verified, so an email match is safe to link to an existing account.
 */
export async function linkGoogleMember(input: { googleId: string; email: string; name: string | null }): Promise<GoogleMember> {
  const sql = getSql();
  const email = input.email.trim().toLowerCase();

  // 1. A member who has signed in with Google before.
  const known = (await sql`
    SELECT id, role FROM users WHERE google_id = ${input.googleId}::text LIMIT 1
  `) as MemberRow[];
  if (known[0]) return known[0];

  // 2. An existing account with the same email. Google has verified it, so link the Google ID to it.
  const linked = (await sql`
    UPDATE users
    SET google_id = ${input.googleId}::text,
        email_verified_at = COALESCE(email_verified_at, now())
    WHERE id = (
      SELECT id FROM users
      WHERE lower(coalesce(login_email, email)) = ${email}::text AND google_id IS NULL
      ORDER BY created_at ASC
      LIMIT 1
    )
    RETURNING id, role
  `) as MemberRow[];
  if (linked[0]) return linked[0];

  // 3. A brand-new member.
  const created = (await sql`
    INSERT INTO users (google_id, email, login_email, full_name, email_verified_at)
    VALUES (${input.googleId}::text, ${email}::text, ${email}::text, ${input.name}::text, now())
    RETURNING id, role
  `) as MemberRow[];
  return created[0];
}