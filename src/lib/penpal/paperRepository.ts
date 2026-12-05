import { getSql } from "@/lib/db";
import { DEFAULT_PAPER_IDS, STATIONERY, STATIONERY_IDS, type Stationery } from "@/lib/penpal/slowMailRules";

/** The value of users.patron_status for a current paying member. Check it with the SQL in the notes. */
const ACTIVE_MEMBER_STATUS = "active_patron";

interface Access {
  readonly isAdmin: boolean;
  readonly isMember: boolean;
}

async function accessFor(userId: string): Promise<Access> {
  const sql = getSql();
  const rows = (await sql`
    SELECT role, patron_status FROM users WHERE id = ${userId}::uuid
  `) as { role: string | null; patron_status: string | null }[];

  const row = rows[0];
  return {
    isAdmin: row?.role === "admin",
    isMember: row?.patron_status === ACTIVE_MEMBER_STATUS,
  };
}

/** Every paper this member may use. Admins get all of them. */
export async function ownedPaperIds(userId: string): Promise<Stationery[]> {
  const access = await accessFor(userId);
  if (access.isAdmin) return [...STATIONERY_IDS];

  const sql = getSql();
  const rows = (await sql`
    SELECT paper_id FROM user_papers WHERE user_id = ${userId}::uuid
  `) as { paper_id: string }[];

  const owned = new Set<string>([...DEFAULT_PAPER_IDS, ...rows.map((row) => row.paper_id)]);
  if (access.isMember) {
    for (const id of STATIONERY_IDS) {
      if (STATIONERY[id].member) owned.add(id);
    }
  }
  return STATIONERY_IDS.filter((id) => owned.has(id));
}

export async function ownsPaper(userId: string, paperId: string): Promise<boolean> {
  const owned = await ownedPaperIds(userId);
  return owned.includes(paperId as Stationery);
}

/** Records any activity paper whose condition is now met. Membership papers are never stored; they follow the membership. */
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