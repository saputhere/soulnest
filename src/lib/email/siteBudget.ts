import { todayInColombo } from "@/lib/account/deliveryRules";
import { getSql } from "@/lib/db";

/** Total emails the whole site may send in one day (Sri Lanka time). Matches the Brevo free-plan allowance with headroom. */
export const SITE_EMAIL_DAILY_CAP = 250;

/** Follower notifications stop at this count, so the rest is reserved for verification and reset emails. */
export const NOTIFICATION_EMAIL_CAP = 150;

export type EmailPriority = "transactional" | "notification";

/**
 * Reserves one send from today's site-wide budget. The check and increment happen in a single
 * statement, so concurrent requests can't both take the last slot. Returns false once the cap is reached.
 */
export async function reserveSiteEmail(priority: EmailPriority): Promise<boolean> {
  const sql = getSql();
  const cap = priority === "transactional" ? SITE_EMAIL_DAILY_CAP : NOTIFICATION_EMAIL_CAP;
  const bucket = `site-email:${todayInColombo()}`;

  const rows = (await sql`
    INSERT INTO rate_limits (bucket, hits, window_start)
    VALUES (${bucket}::text, 1, now())
    ON CONFLICT (bucket) DO UPDATE SET hits = rate_limits.hits + 1
    WHERE rate_limits.hits < ${cap}::int
    RETURNING hits
  `) as { hits: number }[];

  return rows.length > 0;
}