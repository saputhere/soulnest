import { getSql } from "@/lib/db";

export const EMAIL_LIMIT_PER_DAY = 50;

/**
 * Reserves one email for a member for today (Sri Lanka time). Returns false once the
 * member has used all 50 for the day. The counter resets on a new day.
 */
export async function reserveEmailForUser(userId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE users
    SET
      email_sends_today = CASE
        WHEN email_sends_day IS DISTINCT FROM (now() AT TIME ZONE 'Asia/Colombo')::date THEN 1
        ELSE email_sends_today + 1
      END,
      email_sends_day = (now() AT TIME ZONE 'Asia/Colombo')::date
    WHERE id = ${userId}::uuid
      AND (
        email_sends_day IS DISTINCT FROM (now() AT TIME ZONE 'Asia/Colombo')::date
        OR email_sends_today < ${EMAIL_LIMIT_PER_DAY}::int
      )
    RETURNING id
  `) as { id: string }[];

  return rows.length > 0;
}