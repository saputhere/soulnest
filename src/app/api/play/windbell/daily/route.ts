import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { getSql } from "@/lib/db";

/** Letters per route, from the easiest to the hardest. A letter is worth at most 125 points (100 + 25 quick bonus). */
const LETTERS_PER_LEVEL = [3, 4, 5, 6, 7];
const MAX_POINTS_PER_LETTER = 125;
/** Streak length that earns a stamp. */
const STREAK_REWARD_DAYS = 7;
const STREAK_REWARD_STAMP = "lotus";

/** Today's date in Sri Lanka, as YYYY-MM-DD. */
function todayInColombo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Shifts a YYYY-MM-DD date by a number of days. */
function shiftDay(day: string, delta: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + delta * 86400000).toISOString().slice(0, 10);
}

/** Everyone gets the same route on the same day. The route rotates through the five levels. */
function levelForDay(day: string): number {
  const dayNumber = Math.floor(Date.parse(day + "T00:00:00Z") / 86400000);
  return ((dayNumber % LETTERS_PER_LEVEL.length) + LETTERS_PER_LEVEL.length) % LETTERS_PER_LEVEL.length;
}

/** Counts consecutive completed days, ending today, or yesterday if today isn't done yet. */
function streakEndingAt(days: Set<string>, today: string): number {
  let cursor = days.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = shiftDay(cursor, -1);
  }
  return count;
}

async function completedDays(userId: string): Promise<Set<string>> {
  const sql = getSql();
  const rows = (await sql`
    SELECT to_char(day, 'YYYY-MM-DD') AS day
    FROM windbell_daily
    WHERE user_id = ${userId}::uuid
    ORDER BY day DESC
    LIMIT 400
  `) as { day: string }[];
  return new Set(rows.map((row) => row.day));
}

/** Gives the streak stamp once, when the streak first reaches the reward length. */
async function grantStreakStamp(userId: string): Promise<void> {
  const sql = getSql();
  // Check the column names against your user_stamps table before running.
  await sql`
    INSERT INTO user_stamps (user_id, stamp_id)
    VALUES (${userId}::uuid, ${STREAK_REWARD_STAMP}::text)
    ON CONFLICT DO NOTHING
  `;
}

/** Today's delivery for the signed-in member: the route, whether they have scored, and their streak. */
export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to play the daily delivery." }, { status: 401 });

  const today = todayInColombo();
  const days = await completedDays(viewer.id);
  const sql = getSql();
  const [mine] = (await sql`
    SELECT score FROM windbell_daily WHERE user_id = ${viewer.id}::uuid AND day = ${today}::date
  `) as { score: number }[];

  return NextResponse.json({
    day: today,
    level: levelForDay(today),
    attemptedToday: mine !== undefined,
    todayScore: mine?.score ?? null,
    streak: streakEndingAt(days, today),
    rewardDays: STREAK_REWARD_DAYS,
  });
}

const submitSchema = z.object({
  level: z.number().int().min(0).max(4),
  score: z.number().int().min(0),
});

/** Records the first scored completion of today's delivery. Later attempts don't change it. */
export async function POST(request: Request) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to play the daily delivery." }, { status: 401 });

  const parsed = submitSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const today = todayInColombo();
  const { level, score } = parsed.data;

  // The client can only submit the route chosen for today, and a score can't exceed what that route allows.
  if (level !== levelForDay(today)) {
    return NextResponse.json({ error: "That isn't today's route." }, { status: 400 });
  }
  const maxScore = LETTERS_PER_LEVEL[level] * MAX_POINTS_PER_LETTER;
  if (score > maxScore) return NextResponse.json({ error: "That score isn't possible." }, { status: 400 });

  const sql = getSql();
  const inserted = (await sql`
    INSERT INTO windbell_daily (user_id, day, level, score)
    VALUES (${viewer.id}::uuid, ${today}::date, ${level}::int, ${score}::int)
    ON CONFLICT (user_id, day) DO NOTHING
    RETURNING score
  `) as { score: number }[];

  if (inserted.length === 0) {
    const [mine] = (await sql`
      SELECT score FROM windbell_daily WHERE user_id = ${viewer.id}::uuid AND day = ${today}::date
    `) as { score: number }[];
    return NextResponse.json({ alreadyScored: true, todayScore: mine?.score ?? null });
  }

  // Keep the maximum score for this level, across all days.
  await sql`
    INSERT INTO windbell_scores (user_id, level, best_score, updated_at)
    VALUES (${viewer.id}::uuid, ${level}::int, ${score}::int, now())
    ON CONFLICT (user_id, level) DO UPDATE
      SET best_score = GREATEST(windbell_scores.best_score, EXCLUDED.best_score), updated_at = now()
  `;

  const days = await completedDays(viewer.id);
  const streak = streakEndingAt(days, today);
  const reward = streak === STREAK_REWARD_DAYS;
  if (reward) await grantStreakStamp(viewer.id);

  return NextResponse.json({
    alreadyScored: false,
    todayScore: score,
    streak,
    reward: reward ? STREAK_REWARD_STAMP : null,
  });
}