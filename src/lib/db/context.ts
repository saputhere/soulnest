import { getSql } from "@/lib/db";

export type DbRole = "member" | "admin" | "anonymous";

/**
 * Runs queries as a specific member. The context is set for this transaction only, then cleared.
 * Only server code passes userId and role, so a member can't impersonate someone else through a form field.
 */
export async function inDbContext(
  userId: string | null,
  role: DbRole,
  queries: readonly unknown[],
): Promise<unknown[]> {
  const sql = getSql();
  const context = sql`SELECT set_config('app.user_id', ${userId ?? ""}, true), set_config('app.role', ${role}, true)`;

  const results = await sql.transaction([context, ...queries] as Parameters<typeof sql.transaction>[0]);
  return results.slice(1);
}