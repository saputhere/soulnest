import { getSql } from "@/lib/db";
import type { ChatItem } from "./socialRepository";

export type PenPalStatus =
  | { readonly status: "none" }
  | { readonly status: "waiting" }
  | { readonly status: "matched"; readonly partnerName: string };

export async function getPenPalStatus(userId: string): Promise<PenPalStatus> {
  const sql = getSql();
  const linked = (await sql`
    SELECT COALESCE(u.display_name, 'Member') AS name
    FROM pen_pal_links l
    JOIN users u ON u.id = l.partner_id
    WHERE l.user_id = ${userId}::uuid
    LIMIT 1
  `) as { name: string }[];

  if (linked[0]) return { status: "matched", partnerName: linked[0].name };

  const pooled = (await sql`SELECT 1 AS ok FROM pen_pal_pool WHERE user_id = ${userId}::uuid`) as { ok: number }[];
  return pooled.length > 0 ? { status: "waiting" } : { status: "none" };
}

/** Adds the member to the pool, then pairs them with a random waiting member if one exists. */
export async function joinPenPal(userId: string): Promise<"matched" | "waiting"> {
  const current = await getPenPalStatus(userId);
  if (current.status === "matched") return "matched";

  const sql = getSql();
  await sql`INSERT INTO pen_pal_pool (user_id) VALUES (${userId}::uuid) ON CONFLICT (user_id) DO NOTHING`;

  const candidates = (await sql`
    SELECT user_id FROM pen_pal_pool WHERE user_id <> ${userId}::uuid ORDER BY random() LIMIT 1
  `) as { user_id: string }[];

  const partner = candidates[0]?.user_id;
  if (!partner) return "waiting";

  try {
    // One statement, so the pair, both links, and the pool cleanup succeed or fail together.
    await sql`
      WITH new_pair AS (
        INSERT INTO pen_pals (user_a, user_b)
        VALUES (${userId}::uuid, ${partner}::uuid)
        RETURNING id
      ),
      new_links AS (
        INSERT INTO pen_pal_links (user_id, partner_id, pen_pal_id)
        SELECT v.user_id, v.partner_id, np.id
        FROM new_pair np
        CROSS JOIN (VALUES (${userId}::uuid, ${partner}::uuid), (${partner}::uuid, ${userId}::uuid))
          AS v(user_id, partner_id)
        RETURNING user_id
      ),
      removed AS (
        DELETE FROM pen_pal_pool WHERE user_id IN (${userId}::uuid, ${partner}::uuid)
        RETURNING user_id
      )
      SELECT (SELECT count(*) FROM new_links)::int AS linked
    `;
    return "matched";
  } catch (error) {
    // Another member was paired a moment earlier. Stay in the pool and try again on the next refresh.
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23505") {
      return "waiting";
    }
    throw error;
  }
}

/** Ends the friendship for both members. Their letters are removed with it. */
export async function endPenPal(userId: string): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM pen_pals
    WHERE id IN (SELECT pen_pal_id FROM pen_pal_links WHERE user_id = ${userId}::uuid)
  `;
  await sql`DELETE FROM pen_pal_pool WHERE user_id = ${userId}::uuid`;
}

export async function listPenPalLetters(userId: string): Promise<ChatItem[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT l.id, l.sender_id, l.body, l.image_data, l.created_at
    FROM pen_pal_letters l
    WHERE l.pen_pal_id = (SELECT pen_pal_id FROM pen_pal_links WHERE user_id = ${userId}::uuid)
    ORDER BY l.created_at DESC
    LIMIT 100
  `) as { id: string; sender_id: string; body: string; image_data: string | null; created_at: string }[];

  return rows
    .map((row) => ({
      id: row.id,
      mine: row.sender_id === userId,
      body: row.body,
      imageData: row.image_data,
      createdAt: row.created_at,
    }))
    .reverse();
}

export async function addPenPalLetter(userId: string, body: string, imageData: string | null): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO pen_pal_letters (pen_pal_id, sender_id, body, image_data)
    SELECT pen_pal_id, ${userId}::uuid, ${body}::text, ${imageData}::text
    FROM pen_pal_links
    WHERE user_id = ${userId}::uuid
    RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}
/**
 * Pairs the viewer with a chosen member who is waiting. Both must be in the pool, and the whole
 * change happens in one statement, so two people can't be paired twice.
 */
export async function connectWithPartner(userId: string, partnerId: string): Promise<boolean> {
  if (userId === partnerId) return false;

  const sql = getSql();
  try {
    const rows = (await sql`
      WITH new_pair AS (
        INSERT INTO pen_pals (user_a, user_b)
        SELECT ${userId}::uuid, ${partnerId}::uuid
        WHERE EXISTS (SELECT 1 FROM pen_pal_pool WHERE user_id = ${userId}::uuid)
          AND EXISTS (SELECT 1 FROM pen_pal_pool WHERE user_id = ${partnerId}::uuid)
        RETURNING id
      ),
      new_links AS (
        INSERT INTO pen_pal_links (user_id, partner_id, pen_pal_id)
        SELECT v.user_id, v.partner_id, np.id
        FROM new_pair np
        CROSS JOIN (VALUES (${userId}::uuid, ${partnerId}::uuid), (${partnerId}::uuid, ${userId}::uuid))
          AS v(user_id, partner_id)
        RETURNING user_id
      ),
      removed AS (
        DELETE FROM pen_pal_pool
        WHERE user_id IN (${userId}::uuid, ${partnerId}::uuid)
          AND EXISTS (SELECT 1 FROM new_pair)
        RETURNING user_id
      )
      SELECT (SELECT count(*) FROM new_pair)::int AS created
    `) as { created: number }[];

    return (rows[0]?.created ?? 0) > 0;
  } catch (error) {
    // 23505: one of them was matched a moment earlier.
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23505") {
      return false;
    }
    throw error;
  }
}