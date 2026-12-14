import { getSql } from "@/lib/db";

export interface Partner {
  readonly id: string;
  readonly name: string;
  /** The partner's profile picture as a data URL, or null if they haven't chosen one. */
  readonly avatarData: string | null;
  readonly lastAt: string | null;
}

/** Members the viewer may message: accepted follows in either direction, plus pen pals. */
export async function listApprovedPartners(userId: string): Promise<Partner[]> {
  const sql = getSql();
  const rows = (await sql`
    WITH partners AS (
      SELECT followee_id AS id FROM follows WHERE follower_id = ${userId}::uuid AND status = 'accepted'
      UNION
      SELECT follower_id AS id FROM follows WHERE followee_id = ${userId}::uuid AND status = 'accepted'
      UNION
      SELECT friend_id AS id FROM pen_pal_contacts WHERE owner_id = ${userId}::uuid
    )
    SELECT u.id,
      COALESCE(u.display_name, 'Member') AS name,
      u.avatar_data,
      (SELECT max(m.created_at)::text FROM direct_messages m
        WHERE (m.sender_id = ${userId}::uuid AND m.recipient_id = u.id)
           OR (m.sender_id = u.id AND m.recipient_id = ${userId}::uuid)) AS last_at
    FROM users u
    JOIN partners p ON p.id = u.id
    ORDER BY last_at DESC NULLS LAST, name ASC
  `) as { id: string; name: string; avatar_data: string | null; last_at: string | null }[];

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    avatarData: row.avatar_data,
    lastAt: row.last_at,
  }));
}

/** True only if the two members are approved partners. Checked on every read and send. */
export async function isApprovedPartner(a: string, b: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    SELECT 1 AS ok FROM follows f
    WHERE f.status = 'accepted'
      AND ((f.follower_id = ${a}::uuid AND f.followee_id = ${b}::uuid)
        OR (f.follower_id = ${b}::uuid AND f.followee_id = ${a}::uuid))
    UNION ALL
    SELECT 1 FROM pen_pal_contacts c
    WHERE c.owner_id = ${a}::uuid AND c.friend_id = ${b}::uuid
    LIMIT 1
  `) as { ok: number }[];

  return rows.length > 0;
}

/** Saves a message. Callers must check isApprovedPartner first. */
export async function insertDirectMessage(
  senderId: string,
  recipientId: string,
  body: string,
  imageData: string | null,
): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO direct_messages (sender_id, recipient_id, body, image_data)
    VALUES (${senderId}::uuid, ${recipientId}::uuid, ${body}::text, ${imageData}::text)
  `;
}