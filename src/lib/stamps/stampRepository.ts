import { todayInColombo } from "@/lib/account/deliveryRules";
import { getSql } from "@/lib/db";
import { DEFAULT_STAMP_IDS, STAMPS, type EarnMetric, type StampId } from "./stampCatalog";

/** Shifts an ISO date (YYYY-MM-DD) by a number of days. */
function shiftDay(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Consecutive days with any activity, counting back from today (or yesterday, if today is still empty). */
function currentStreak(activeDays: ReadonlySet<string>, today: string): number {
  let cursor = activeDays.has(today) ? today : shiftDay(today, -1);
  let count = 0;
  while (activeDays.has(cursor)) {
    count++;
    cursor = shiftDay(cursor, -1);
  }
  return count;
}

/** Every stamp this member may use: the defaults plus anything earned, in catalogue order. */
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

/** Works out every metric from existing data, then records any stamp whose condition is now met. */
export async function grantEarnedStamps(userId: string): Promise<void> {
  const sql = getSql();

  const [c] = (await sql`
    SELECT
      (SELECT count(*)::int FROM public_letters WHERE author_id = ${userId}::uuid) AS public_letters,
      (SELECT count(*)::int FROM pen_pal_mail WHERE sender_id = ${userId}::uuid) AS private_letters,
      (SELECT count(*)::int FROM (
        SELECT 1 FROM public_letters WHERE author_id = ${userId}::uuid
        UNION ALL
        SELECT 1 FROM pen_pal_mail WHERE sender_id = ${userId}::uuid
      ) t) AS letters_sent,
      (SELECT coalesce(sum(cardinality(regexp_split_to_array(trim(body), '\\s+'))) FILTER (WHERE trim(body) <> ''), 0)::int
        FROM (
          SELECT body FROM public_letters WHERE author_id = ${userId}::uuid
          UNION ALL
          SELECT body FROM pen_pal_mail WHERE sender_id = ${userId}::uuid
        ) b) AS total_words,
      (SELECT count(*)::int FROM comments c
        JOIN posts p ON p.id = c.post_id
        WHERE p.user_id = ${userId}::uuid AND c.user_id <> ${userId}::uuid) AS replies,
      (SELECT count(*)::int FROM post_likes l
        JOIN posts p ON p.id = l.post_id
        WHERE p.user_id = ${userId}::uuid AND l.user_id <> ${userId}::uuid) AS stars,
      (SELECT count(*)::int FROM (
        SELECT created_at FROM public_letters WHERE author_id = ${userId}::uuid
        UNION ALL
        SELECT sent_at AS created_at FROM pen_pal_mail WHERE sender_id = ${userId}::uuid
      ) t WHERE extract(hour FROM (created_at AT TIME ZONE 'Asia/Colombo')) < 5) AS late_night,
      (SELECT count(*)::int FROM public_letter_reads r
        JOIN public_letters pl ON pl.id = r.letter_id
        WHERE r.user_id = ${userId}::uuid AND pl.author_id <> ${userId}::uuid) AS strangers_read,
      (SELECT floor(extract(epoch FROM (now() - created_at)) / 86400)::int FROM users WHERE id = ${userId}::uuid) AS account_age
  `) as {
    public_letters: number;
    private_letters: number;
    letters_sent: number;
    total_words: number;
    replies: number;
    stars: number;
    late_night: number;
    strangers_read: number;
    account_age: number;
  }[];

  // Days with any activity, in Sri Lanka time, for the streak.
  const dayRows = (await sql`
    SELECT DISTINCT (created_at AT TIME ZONE 'Asia/Colombo')::date::text AS day
    FROM (
      SELECT created_at FROM posts WHERE user_id = ${userId}::uuid
      UNION ALL
      SELECT created_at FROM public_letters WHERE author_id = ${userId}::uuid
      UNION ALL
      SELECT sent_at AS created_at FROM pen_pal_mail WHERE sender_id = ${userId}::uuid
    ) t
  `) as { day: string }[];
  const streak = currentStreak(new Set(dayRows.map((row) => row.day)), todayInColombo());

  // Not tracked yet: time capsules and saved letters are features still to be built.
  const metrics: Record<EarnMetric, number> = {
    publicLetters: c.public_letters,
    lettersSent: c.letters_sent,
    privateLetters: c.private_letters,
    totalWords: c.total_words,
    repliesReceived: c.replies,
    streakDays: streak,
    starsReceived: c.stars,
    lateNightLetters: c.late_night,
    strangersRead: c.strangers_read,
    capsulesOpened: 0,
    savedLetters: 0,
    accountAgeDays: c.account_age,
  };

  const qualifying = STAMPS.filter((stamp) => metrics[stamp.earn.metric] >= stamp.earn.threshold).map(
    (stamp) => stamp.id,
  );
  if (qualifying.length === 0) return;

  await sql`
    INSERT INTO user_stamps (user_id, stamp_id)
    SELECT ${userId}::uuid, s FROM unnest(${qualifying}::text[]) AS s
    ON CONFLICT (user_id, stamp_id) DO NOTHING
  `;
}