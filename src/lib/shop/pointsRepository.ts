import { getSql } from "@/lib/db";

/** How many points make one coin. */
export const POINTS_PER_COIN = 100;
/** The most coins one member can convert in a day (Sri Lanka time). */
export const MAX_COINS_PER_DAY = 20;

/** Letters per level, from the easiest route to the hardest. */
const LETTERS_PER_LEVEL = [3, 4, 5, 6, 7];
const MAX_POINTS_PER_LETTER = 125;

/** The highest score a level can produce. Used to reject impossible scores. */
export function maxScoreForLevel(level: number): number {
  return LETTERS_PER_LEVEL[level] * MAX_POINTS_PER_LETTER;
}

/** Today's date in Sri Lanka, as YYYY-MM-DD. */
function todayInColombo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** The member's current points: every earned and spent amount added together. */
export async function getPointsBalance(userId: string): Promise<number> {
  const sql = getSql();
  const rows = (await sql`
    SELECT coalesce(sum(amount), 0)::int AS balance FROM points_ledger WHERE user_id = ${userId}::uuid
  `) as { balance: number }[];
  return rows[0]?.balance ?? 0;
}

/** Coins converted today, counted from the coin ledger. */
export async function convertedCoinsToday(userId: string): Promise<number> {
  const sql = getSql();
  const dayStart = `${todayInColombo()}T00:00:00+05:30`;
  const rows = (await sql`
    SELECT coalesce(sum(amount), 0)::int AS coins FROM coin_ledger
    WHERE user_id = ${userId}::uuid
      AND reason = 'Points converted'
      AND created_at >= ${dayStart}::timestamptz
  `) as { coins: number }[];
  return rows[0]?.coins ?? 0;
}

/**
 * Saves a finished level's score as the best if it's higher, and credits the points for the improvement.
 * Returns the points credited, which is 0 when the score didn't beat the previous best.
 */
export async function creditLevelScore(userId: string, level: number, score: number): Promise<number> {
  const sql = getSql();
  const [previous] = (await sql`
    SELECT best_score FROM windbell_scores WHERE user_id = ${userId}::uuid AND level = ${level}::int
  `) as { best_score: number }[];

  const before = previous?.best_score ?? 0;
  if (score <= before) return 0;

  const credited = score - before;
  await sql`
    INSERT INTO windbell_scores (user_id, level, best_score, updated_at)
    VALUES (${userId}::uuid, ${level}::int, ${score}::int, now())
    ON CONFLICT (user_id, level) DO UPDATE
      SET best_score = GREATEST(windbell_scores.best_score, EXCLUDED.best_score), updated_at = now()
  `;
  await sql`
    INSERT INTO points_ledger (user_id, amount, reason)
    VALUES (${userId}::uuid, ${credited}::int, ${"Level " + (level + 1) + " improved"}::text)
  `;
  return credited;
}

/**
 * Converts points to coins in one statement. The points are spent and the coins added together,
 * or neither happens. Checks the points balance and the daily limit.
 */
export async function convertPoints(
  userId: string,
  coins: number,
): Promise<"ok" | "not_enough_points" | "daily_limit"> {
  const sql = getSql();
  const cost = coins * POINTS_PER_COIN;
  const dayStart = `${todayInColombo()}T00:00:00+05:30`;

  const rows = (await sql`
    WITH bal AS (
      SELECT coalesce(sum(amount), 0)::int AS b FROM points_ledger WHERE user_id = ${userId}::uuid
    ),
    today AS (
      SELECT coalesce(sum(amount), 0)::int AS c FROM coin_ledger
      WHERE user_id = ${userId}::uuid
        AND reason = 'Points converted'
        AND created_at >= ${dayStart}::timestamptz
    ),
    ok AS (
      SELECT 1 FROM bal, today
      WHERE bal.b >= ${cost}::int
        AND today.c + ${coins}::int <= ${MAX_COINS_PER_DAY}::int
    ),
    spend AS (
      INSERT INTO points_ledger (user_id, amount, reason)
      SELECT ${userId}::uuid, ${-cost}::int, 'Converted to coins' FROM ok
      RETURNING amount
    )
    INSERT INTO coin_ledger (user_id, amount, reason)
    SELECT ${userId}::uuid, ${coins}::int, 'Points converted' FROM ok
    WHERE EXISTS (SELECT 1 FROM spend)
    RETURNING amount
  `) as { amount: number }[];

  if (rows.length > 0) return "ok";

  const balance = await getPointsBalance(userId);
  return balance < cost ? "not_enough_points" : "daily_limit";
}