import { getSql } from "@/lib/db";
import { tierForCents, type TierId } from "@/lib/membership/tiers";

export interface AdminMember {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly patronStatus: string | null;
  readonly cents: number;
  readonly tier: TierId | null;
  readonly active: boolean;
}

/** Every member linked to Patreon, or with a stored Patreon status. Highest pledge first. */
export async function listPatronMembers(): Promise<AdminMember[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id,
      COALESCE(display_name, full_name, 'Member') AS name,
      COALESCE(login_email, email, '') AS email,
      patron_status,
      COALESCE(entitled_cents, 0)::int AS cents
    FROM users
    WHERE patreon_id IS NOT NULL OR patron_status IS NOT NULL
    ORDER BY COALESCE(entitled_cents, 0) DESC, name ASC
  `) as {
    id: string;
    name: string;
    email: string;
    patron_status: string | null;
    cents: number;
  }[];

  return rows.map((row) => {
    const active = row.patron_status === "active_patron";
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      patronStatus: row.patron_status,
      cents: row.cents,
      tier: active ? tierForCents(row.cents) : null,
      active,
    };
  });
}