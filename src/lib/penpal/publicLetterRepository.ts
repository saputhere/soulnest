import { getSql } from "@/lib/db";
import type { Stationery } from "./slowMailRules";

export interface PublicLetter {
  readonly id: string;
  readonly authorName: string;
  readonly mine: boolean;
  readonly body: string;
  readonly imageData: string | null;
  readonly stationery: Stationery;
  readonly stampId: string;
  readonly createdAt: string;
}

interface PublicLetterRow {
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  image_data: string | null;
  stationery: Stationery;
  stamp_id: string;
  created_at: string;
}

/**
 * Public letters the viewer may read. A private author's letters show only to their accepted followers,
 * matching the rules for posts.
 */
export async function listPublicLetters(viewerId: string, limit = 30): Promise<PublicLetter[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT pl.id, pl.author_id,
      COALESCE(u.display_name, 'Member') AS author_name,
      pl.body, pl.image_data, pl.stationery, pl.stamp_id,
      pl.created_at::text AS created_at
    FROM public_letters pl
    JOIN users u ON u.id = pl.author_id
    WHERE u.is_private = false
      OR pl.author_id = ${viewerId}::uuid
      OR EXISTS (
        SELECT 1 FROM follows f
        WHERE f.follower_id = ${viewerId}::uuid
          AND f.followee_id = pl.author_id
          AND f.status = 'accepted'
      )
    ORDER BY pl.created_at DESC
    LIMIT ${limit}::int
  `) as PublicLetterRow[];

  return rows.map((row) => ({
    id: row.id,
    authorName: row.author_name,
    mine: row.author_id === viewerId,
    body: row.body,
    imageData: row.image_data,
    stationery: row.stationery,
    stampId: row.stamp_id,
    createdAt: row.created_at,
  }));
}

/** Writes a public letter using the member's saved name. Returns null if the member hasn't chosen one. */
export async function addPublicLetter(
  authorId: string,
  input: { body: string; imageData: string | null; stationery: Stationery; stampId: string },
): Promise<string | null> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO public_letters (author_id, body, image_data, stationery, stamp_id)
    SELECT u.id, ${input.body}::text, ${input.imageData}::text, ${input.stationery}::text, ${input.stampId}::text
    FROM users u
    WHERE u.id = ${authorId}::uuid AND u.display_name IS NOT NULL
    RETURNING id
  `) as { id: string }[];

  return rows[0]?.id ?? null;
}
/**
 * Records that a member opened a public letter. Only letters the reader is allowed to see can be recorded,
 * using the same privacy rule as the feed.
 */
export async function markPublicLetterRead(readerId: string, letterId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO public_letter_reads (user_id, letter_id)
    SELECT ${readerId}::uuid, pl.id
    FROM public_letters pl
    JOIN users u ON u.id = pl.author_id
    WHERE pl.id = ${letterId}::uuid
      AND pl.author_id <> ${readerId}::uuid
      AND (
        u.is_private = false
        OR EXISTS (
          SELECT 1 FROM follows f
          WHERE f.follower_id = ${readerId}::uuid
            AND f.followee_id = pl.author_id
            AND f.status = 'accepted'
        )
      )
    ON CONFLICT (user_id, letter_id) DO NOTHING
    RETURNING letter_id
  `) as { letter_id: string }[];

  return rows.length > 0;
}