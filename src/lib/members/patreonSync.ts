import { getSql } from "@/lib/db";

const MAX_PAGES = 50;

interface MemberResource {
  readonly id: string;
  readonly attributes: {
    readonly patron_status?: string | null;
    readonly currently_entitled_amount_cents?: number | null;
  };
  readonly relationships?: {
    readonly user?: { readonly data?: { readonly id: string } | null };
  };
}

interface MembersPage {
  readonly data?: MemberResource[];
  readonly links?: { readonly next?: string | null };
}

export interface SyncResult {
  readonly total: number;
  readonly updated: number;
  readonly unmatched: number;
}

/**
 * Reads every campaign member from Patreon and copies their status and pledge amount onto the
 * matching SoulNest user. Members who have not linked their Patreon account are counted as unmatched.
 */
export async function syncPatreonMembers(): Promise<SyncResult> {
  const token = process.env.PATREON_CREATOR_ACCESS_TOKEN;
  const campaignId = process.env.PATREON_CAMPAIGN_ID;
  if (!token || !campaignId) {
    throw new Error("Patreon is not configured. Check PATREON_CREATOR_ACCESS_TOKEN and PATREON_CAMPAIGN_ID.");
  }

  const sql = getSql();
  const params = new URLSearchParams({
    "fields[member]": "patron_status,currently_entitled_amount_cents",
    "page[count]": "100",
  });

  let url: string | null = `https://www.patreon.com/api/oauth2/v2/campaigns/${campaignId}/members?${params}`;
  let pages = 0;
  let total = 0;
  let updated = 0;
  let unmatched = 0;

  while (url && pages < MAX_PAGES) {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("[patreon-sync] Patreon returned", response.status);
      throw new Error(`Patreon returned ${response.status}. Check the token has member read access.`);
    }

    const page = (await response.json()) as MembersPage;
    for (const member of page.data ?? []) {
      total += 1;
      const patreonUserId = member.relationships?.user?.data?.id;
      if (!patreonUserId) {
        unmatched += 1;
        continue;
      }

      const status = member.attributes.patron_status ?? null;
      const cents = member.attributes.currently_entitled_amount_cents ?? 0;

      const rows = (await sql`
        UPDATE users
        SET patron_status = ${status}::text,
            entitled_cents = ${cents}::int
        WHERE patreon_id = ${patreonUserId}::text
        RETURNING id
      `) as { id: string }[];

      if (rows.length > 0) updated += 1;
      else unmatched += 1;
    }

    url = page.links?.next ?? null;
    pages += 1;
  }

  console.info(`[patreon-sync] total ${total}, updated ${updated}, unmatched ${unmatched}`);
  return { total, updated, unmatched };
}