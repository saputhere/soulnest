import { getSql } from "@/lib/db";
import { DEFAULT_STAMP_IDS, STAMPS, type EarnMetric, type StampId } from "./stampCatalog";

/** Every stamp this member may use: the defaults, plus anything earned. Returned in catalogue order. */
export async function ownedStampIds(userId: string): Promise<StampId[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT stamp_id FROM user_stamps WHERE user_id = ${userId}::uuid
  `) as { stamp_id: string }[];

  const owned = new Set<string>([...DEFAULT_STAMP_IDS, ...rows.map((row) => row.stamp_id)]);
  return STAMPS.filter((stamp) => owned.has(stamp.id)).map((stamp) => stamp.id);
}

/** True if the member may use this stamp. Defaults are always allowed. */
export async function ownsStamp(userId: string, stampId: StampId): Promise<boolean> {
  if (DEFAULT_STAMP_IDS.includes(stampId)) return true;
  const sql = getSql();
  const rows = (await sql`
    SELECT 1 AS ok FROM user_stamps WHERE user_id = ${userId}::uuid AND stamp_id = ${stampId}::text LIMIT 1
  `) as { ok: number }[];
  return rows.length > 0;
}

/**
 * Checks activity and records any stamp whose condition is now met. Safe to run often:
 * existing stamps are ignored by the conflict clause.
 */
export async function grantEarnedStamps(userId: string): Promise<void> {
  const sql = getSql();
  const [counts] = (await sql`
    SELECT
      (SELECT count(*)::int FROM public_letters WHERE author_id = ${userId}::uuid) AS public_letters,
      (SELECT count(*)::int FROM pen_pal_mail WHERE sender_id = ${userId}::uuid) AS pen_letters,
      (SELECT count(*)::int FROM pen_pal_contacts WHERE owner_id = ${userId}::uuid) AS pen_pals,
      (SELECT count(*)::int FROM game_scores WHERE user_id = ${userId}::uuid) AS games
  `) as { public_letters: number; pen_letters: number; pen_pals: number; games: number }[];

  const metrics: Record<EarnMetric, number> = {
    publicLetters: counts.public_letters,
    penLetters: counts.pen_letters,
    penPals: counts.pen_pals,
    games: counts.games,
  };

  const qualifying = STAMPS.filter((stamp) => stamp.earn && metrics[stamp.earn.metric] >= stamp.earn.threshold).map(
    (stamp) => stamp.id,
  );
  if (qualifying.length === 0) return;

  await sql`
    INSERT INTO user_stamps (user_id, stamp_id)
    SELECT ${userId}::uuid, s FROM unnest(${qualifying}::text[]) AS s
    ON CONFLICT (user_id, stamp_id) DO NOTHING
  `;
}