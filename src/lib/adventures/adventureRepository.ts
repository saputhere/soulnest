import { getSql } from "@/lib/db";

/** Each adventure's stored level id (used for its best score), its label, and its allowed score range. */
export const ADVENTURES = {
  rush: { id: 100, label: "Letter Rush", min: 0, max: 6000 },
  race: { id: 101, label: "Wind Race", min: 100, max: 1000 },
} as const;

export type AdventureMode = keyof typeof ADVENTURES;

/** One-time bonus the first time a member finishes each adventure. */
export const FIRST_ADVENTURE_BONUS = 500;

/** The best score for each adventure, or null if the member hasn't finished it yet. */
export async function getAdventureBests(userId: string): Promise<Record<AdventureMode, number | null>> {
  const sql = getSql();
  const rows = (await sql`
    SELECT level, best_score FROM windbell_scores
    WHERE user_id = ${userId}::uuid AND level IN (100, 101)
  `) as { level: number; best_score: number }[];

  const byId = new Map(rows.map((row) => [row.level, row.best_score]));
  return {
    rush: byId.get(ADVENTURES.rush.id) ?? null,
    race: byId.get(ADVENTURES.race.id) ?? null,
  };
}

/**
 * Credits an adventure run. The full score is added every time. The first finish also adds the bonus.
 * The best score is kept for display.
 */
export async function awardAdventure(
  userId: string,
  mode: AdventureMode,
  score: number,
): Promise<{ points: number; firstTime: boolean }> {
  const sql = getSql();
  const config = ADVENTURES[mode];

  const [previous] = (await sql`
    SELECT best_score FROM windbell_scores WHERE user_id = ${userId}::uuid AND level = ${config.id}::int
  `) as { best_score: number }[];
  const firstTime = previous === undefined;
  const points = score + (firstTime ? FIRST_ADVENTURE_BONUS : 0);

  await sql`
    INSERT INTO windbell_scores (user_id, level, best_score, updated_at)
    VALUES (${userId}::uuid, ${config.id}::int, ${score}::int, now())
    ON CONFLICT (user_id, level) DO UPDATE
      SET best_score = GREATEST(windbell_scores.best_score, EXCLUDED.best_score), updated_at = now()
  `;

  const reason = `${config.label}${firstTime ? " · first finish" : ""}`;
  await sql`
    INSERT INTO points_ledger (user_id, amount, reason)
    VALUES (${userId}::uuid, ${points}::int, ${reason}::text)
  `;

  return { points, firstTime };
}