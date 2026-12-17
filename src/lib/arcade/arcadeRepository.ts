import { getSql } from "@/lib/db";

/** Each arcade game's stored id (for its best score), label, and allowed score range. */
export const ARCADE = {
  "lantern-catch": { id: 200, label: "Lantern Catch", min: 0, max: 1500 },
  "postal-sort": { id: 201, label: "Postal Sort", min: 0, max: 1500 },
} as const;

export type ArcadeGame = keyof typeof ARCADE;

/** One-time bonus the first time a member finishes each arcade game. */
export const FIRST_ARCADE_BONUS = 300;

/** Credits an arcade run. The full score is added every time, and the first finish adds the bonus. */
export async function awardArcade(
  userId: string,
  game: ArcadeGame,
  score: number,
): Promise<{ points: number; firstTime: boolean }> {
  const sql = getSql();
  const config = ARCADE[game];

  const [previous] = (await sql`
    SELECT best_score FROM windbell_scores WHERE user_id = ${userId}::uuid AND level = ${config.id}::int
  `) as { best_score: number }[];
  const firstTime = previous === undefined;
  const points = score + (firstTime ? FIRST_ARCADE_BONUS : 0);

  await sql`
    INSERT INTO windbell_scores (user_id, level, best_score, updated_at)
    VALUES (${userId}::uuid, ${config.id}::int, ${score}::int, now())
    ON CONFLICT (user_id, level) DO UPDATE
      SET best_score = GREATEST(windbell_scores.best_score, EXCLUDED.best_score), updated_at = now()
  `;

  const reason = `${config.label}${firstTime ? " · first game" : ""}`;
  await sql`
    INSERT INTO points_ledger (user_id, amount, reason)
    VALUES (${userId}::uuid, ${points}::int, ${reason}::text)
  `;

  return { points, firstTime };
}