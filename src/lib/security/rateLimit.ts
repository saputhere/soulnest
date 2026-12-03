import { getSql } from "@/lib/db";

/**
 * Counts attempts per bucket in a fixed window. Returns false once the limit is exceeded.
 * Buckets are keys such as "login-ip:1.2.3.4", so one attacker can't lock out everyone else.
 */
export async function consumeRateLimit(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO rate_limits (bucket, hits, window_start)
    VALUES (${bucket}::text, 1, now())
    ON CONFLICT (bucket) DO UPDATE SET
      hits = CASE
        WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}::int) THEN 1
        ELSE rate_limits.hits + 1
      END,
      window_start = CASE
        WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}::int) THEN now()
        ELSE rate_limits.window_start
      END
    RETURNING hits
  `) as { hits: number }[];

  return (rows[0]?.hits ?? 0) <= limit;
}