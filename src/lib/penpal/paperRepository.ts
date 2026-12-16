import { getSql } from "@/lib/db";
import { ruleAllows } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { purchasedKeys } from "@/lib/shop/coinRepository";
import { hasTier, tierForCents, type TierId } from "@/lib/membership/tiers";
import { DEFAULT_PAPER_IDS, STATIONERY, STATIONERY_IDS, type Stationery } from "@/lib/penpal/slowMailRules";

/** The value of users.patron_status for a current paying member. */
const ACTIVE_MEMBER_STATUS = "active_patron";

export interface Access {
  readonly isAdmin: boolean;
  /** The member's tier. Signed-in members without an active membership are Free. */
  readonly tier: TierId;
  /** True when the tier unlocks the built-in membership papers. */
  readonly canUseMemberPapers: boolean;
}

/** Who the viewer is for premium access. Admins bypass every premium check. */
export async function accessFor(userId: string): Promise<Access> {
  const sql = getSql();
  const rows = (await sql`
    SELECT role, patron_status, entitled_cents FROM users WHERE id = ${userId}::uuid
  `) as { role: string | null; patron_status: string | null; entitled_cents: number | null }[];

  const row = rows[0];
  const isActive = row?.patron_status === ACTIVE_MEMBER_STATUS;
  const tier = tierForCents(isActive ? (row?.entitled_cents ?? 0) : 0);

  return {
    isAdmin: row?.role === "admin",
    tier,
    canUseMemberPapers: hasTier(tier, "heart"),
  };
}

/**
 * Every paper this member may use:
 * - Admins: all papers.
 * - A paper set to Coins: only after the member has bought it.
 * - A paper with another rule set in the admin panel: that rule decides.
 * - Otherwise: the built-in rule (default papers, activity unlocks, membership papers for Heart and up).
 */
export async function ownedPaperIds(userId: string): Promise<Stationery[]> {
  const access = await accessFor(userId);
  if (access.isAdmin) return [...STATIONERY_IDS];

  const sql = getSql();
  const rows = (await sql`
    SELECT paper_id FROM user_papers WHERE user_id = ${userId}::uuid
  `) as { paper_id: string }[];

  const earned = new Set(rows.map((row) => row.paper_id));
  const overrides = await getOverrides();
  const bought = await purchasedKeys(userId);

  return STATIONERY_IDS.filter((id) => {
    const rule = overrides.get(`paper:${id}`);
    if (rule === "coins") return bought.has(`paper:${id}`);
    if (rule) return ruleAllows(rule, access);
    if (DEFAULT_PAPER_IDS.includes(id) || earned.has(id)) return true;
    return STATIONERY[id].member && access.canUseMemberPapers;
  });
}

/** Server check used before a letter is sent. The browser's choice is never trusted. */
export async function ownsPaper(userId: string, paperId: string): Promise<boolean> {
  const owned = await ownedPaperIds(userId);
  return owned.includes(paperId as Stationery);
}

/** Records every activity paper whose condition is now met. Membership papers are not stored. */
export async function grantEarnedPapers(userId: string): Promise<void> {
  const sql = getSql();
  const [counts] = (await sql`
    SELECT
      (SELECT count(*)::int FROM public_letters WHERE author_id = ${userId}::uuid) AS public_letters,
      (SELECT count(*)::int FROM pen_pal_mail WHERE sender_id = ${userId}::uuid) AS private_letters,
      (SELECT count(*)::int FROM (
        SELECT created_at FROM public_letters WHERE author_id = ${userId}::uuid
        UNION ALL
        SELECT sent_at AS created_at FROM pen_pal_mail WHERE sender_id = ${userId}::uuid
      ) t WHERE extract(hour FROM (created_at AT TIME ZONE 'Asia/Colombo')) < 5) AS late_night
  `) as { public_letters: number; private_letters: number; late_night: number }[];

  const metrics: Record<"publicLetters" | "lateNightLetters" | "lettersSent", number> = {
    publicLetters: counts.public_letters,
    lateNightLetters: counts.late_night,
    lettersSent: counts.public_letters + counts.private_letters,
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