import { getSql } from "@/lib/db";
import { DEFAULT_PAPER_IDS, STATIONERY, STATIONERY_IDS, type Stationery } from "@/lib/penpal/slowMailRules";

/** Every paper this member may use: the defaults plus anything earned. */
export async function ownedPaperIds(userId: string): Promise<Stationery[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT paper_id FROM user_papers WHERE user_id = ${userId}::uuid
  `) as { paper_id: string }[];

  const owned = new Set<string>([...DEFAULT_PAPER_IDS, ...rows.map((row) => row.paper_id)]);
  return STATIONERY_IDS.filter((id) => owned.has(id));
}

export async function ownsPaper(userId: string, paperId: string): Promise<boolean> {
  if (DEFAULT_PAPER_IDS.includes(paperId as Stationery)) return true;
  const sql = getSql();
  const rows = (await sql`
    SELECT 1 AS ok FROM user_papers WHERE user_id = ${userId}::uuid AND paper_id = ${paperId}::text LIMIT 1
  `) as { ok: number }[];
  return rows.length > 0;
}

/** Records any paper whose condition is now met. Safe to call often. */
export async function grantEarnedPapers(userId: string): Promise<void> {
  const sql = getSql();
  const [counts] = (await sql`
    SELECT
      (SELECT count(*)::int FROM public_letters WHERE author_id = ${userId}::uuid) AS public_letters,
      (SELECT count(*)::int FROM (
        SELECT created_at FROM public_letters WHERE author_id = ${userId}::uuid
        UNION ALL
        SELECT sent_at AS created_at FROM pen_pal_mail WHERE sender_id = ${userId}::uuid
      ) t WHERE extract(hour FROM (created_at AT TIME ZONE 'Asia/Colombo')) < 5) AS late_night
  `) as { public_letters: number; late_night: number }[];

  const metrics: Record<"publicLetters" | "lateNightLetters", number> = {
    publicLetters: counts.public_letters,
    lateNightLetters: counts.late_night,
  };

  const qualifying = STATIONERY_IDS.filter((id) => {
    const earn = STATIONERY[id].earn;
    return earn !== null && metrics[earn.metric] >= earn.threshold;
  });
  if (qualifying.length === 0) return;

  await sql`
    INSERT INTO user_papers (user_id, paper_id)
    SELECT ${userId}::uuid, p FROM unnest(${qualifying}::text[]) AS p
    ON CONFLICT (user_id, paper_id) DO NOTHING
  `;
}