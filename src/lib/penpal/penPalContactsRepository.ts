import { getSql } from "@/lib/db";
import { takeDailyAllowance } from "@/lib/membership/dailyLimits";
import type { Relation } from "@/lib/social/socialRepository";

export type PenState = "none" | "requested" | "incoming" | "connected";

export interface Relations {
  readonly follow: Relation;
  readonly pen: PenState;
}

export interface IncomingPenRequest {
  readonly id: string;
  readonly requesterId: string;
  readonly name: string;
}

export interface PenContact {
  readonly id: string;
  readonly name: string;
  /** The pen pal's profile picture as a data URL, or null if they haven't chosen one. */
  readonly avatarData: string | null;
  /** What I share with them. */
  readonly iShare: { readonly phone: boolean; readonly address: boolean };
  /** What they share with me. */
  readonly theyShare: { readonly phone: boolean; readonly address: boolean };
  /** Only set when they share it with me and it exists. */
  readonly phone: string | null;
  readonly address: string | null;
}

/** Follow and pen pal state between the viewer and each listed member, in one query. */
export async function getRelationsFor(viewerId: string, ids: readonly string[]): Promise<Map<string, Relations>> {
  const result = new Map<string, Relations>();
  if (ids.length === 0) return result;

  const sql = getSql();
  const rows = (await sql`
    SELECT u.id,
      (SELECT f.status FROM follows f WHERE f.follower_id = ${viewerId}::uuid AND f.followee_id = u.id) AS out_follow,
      (SELECT f.status FROM follows f WHERE f.follower_id = u.id AND f.followee_id = ${viewerId}::uuid) AS in_follow,
      EXISTS (SELECT 1 FROM pen_pal_contacts c WHERE c.owner_id = ${viewerId}::uuid AND c.friend_id = u.id) AS connected,
      (SELECT r.status FROM pen_pal_requests r WHERE r.requester_id = ${viewerId}::uuid AND r.target_id = u.id) AS out_pen,
      (SELECT r.status FROM pen_pal_requests r WHERE r.requester_id = u.id AND r.target_id = ${viewerId}::uuid) AS in_pen
    FROM users u
    WHERE u.id = ANY(${ids}::uuid[])
  `) as {
    id: string;
    out_follow: string | null;
    in_follow: string | null;
    connected: boolean;
    out_pen: string | null;
    in_pen: string | null;
  }[];

  for (const row of rows) {
    let follow: Relation = "none";
    if (row.out_follow === "accepted") follow = "following";
    else if (row.out_follow === "pending") follow = "requested";
    else if (row.in_follow === "pending") follow = "incoming";

    let pen: PenState = "none";
    if (row.connected) pen = "connected";
    else if (row.out_pen === "pending") pen = "requested";
    else if (row.in_pen === "pending") pen = "incoming";

    result.set(row.id, { follow, pen });
  }
  return result;
}

export type SendPenResult = "sent" | "already" | "incoming" | "connected" | "missing" | "daily_limit";

export async function sendPenRequest(requesterId: string, targetId: string): Promise<SendPenResult> {
  const sql = getSql();

  const exists = (await sql`SELECT 1 AS ok FROM users WHERE id = ${targetId}::uuid`) as { ok: number }[];
  if (!exists[0]) return "missing";

  const connected = (await sql`
    SELECT 1 AS ok FROM pen_pal_contacts
    WHERE owner_id = ${requesterId}::uuid AND friend_id = ${targetId}::uuid
  `) as { ok: number }[];
  if (connected[0]) return "connected";

  // If they already asked us, accepting their request is the right step, not sending another.
  const reverse = (await sql`
    SELECT 1 AS ok FROM pen_pal_requests
    WHERE requester_id = ${targetId}::uuid AND target_id = ${requesterId}::uuid AND status = 'pending'
  `) as { ok: number }[];
  if (reverse[0]) return "incoming";

  // Counted only for a request that is really about to be sent.
  if (!(await takeDailyAllowance(requesterId, "penpal_request"))) return "daily_limit";

  // A declined request can be sent again. A pending one is left as it is.
  const rows = (await sql`
    INSERT INTO pen_pal_requests (requester_id, target_id)
    VALUES (${requesterId}::uuid, ${targetId}::uuid)
    ON CONFLICT (requester_id, target_id)
    DO UPDATE SET status = 'pending', responded_at = NULL, created_at = now()
    WHERE pen_pal_requests.status = 'declined'
    RETURNING id
  `) as { id: string }[];

  return rows[0] ? "sent" : "already";
}

/** Accepting creates both directions of the contact in the same statement. */
export async function respondPenRequest(targetId: string, requestId: string, accept: boolean): Promise<boolean> {
  const sql = getSql();

  if (!accept) {
    const rows = (await sql`
      UPDATE pen_pal_requests
      SET status = 'declined', responded_at = now()
      WHERE id = ${requestId}::uuid AND target_id = ${targetId}::uuid AND status = 'pending'
      RETURNING id
    `) as { id: string }[];
    return rows.length > 0;
  }

  const rows = (await sql`
    WITH upd AS (
      UPDATE pen_pal_requests
      SET status = 'accepted', responded_at = now()
      WHERE id = ${requestId}::uuid AND target_id = ${targetId}::uuid AND status = 'pending'
      RETURNING requester_id, target_id
    ),
    ins AS (
      INSERT INTO pen_pal_contacts (owner_id, friend_id)
      SELECT requester_id, target_id FROM upd
      UNION ALL
      SELECT target_id, requester_id FROM upd
      ON CONFLICT (owner_id, friend_id) DO NOTHING
      RETURNING owner_id
    )
    SELECT (SELECT count(*) FROM upd)::int AS n
  `) as { n: number }[];

  return (rows[0]?.n ?? 0) > 0;
}

export async function listIncomingPenRequests(userId: string): Promise<IncomingPenRequest[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT r.id, r.requester_id, COALESCE(u.display_name, 'Member') AS name
    FROM pen_pal_requests r
    JOIN users u ON u.id = r.requester_id
    WHERE r.target_id = ${userId}::uuid AND r.status = 'pending'
    ORDER BY r.created_at ASC
  `) as { id: string; requester_id: string; name: string }[];

  return rows.map((row) => ({ id: row.id, requesterId: row.requester_id, name: row.name }));
}

/** Contacts with the details each side has agreed to share. Nothing is returned unless the other side switched it on. */
export async function listPenContacts(userId: string): Promise<PenContact[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT c.friend_id AS id,
      COALESCE(u.display_name, 'Member') AS name,
      u.avatar_data,
      c.share_phone AS my_phone,
      c.share_address AS my_address,
      COALESCE(f.share_phone, false) AS their_phone,
      COALESCE(f.share_address, false) AS their_address,
      a.phone AS a_phone,
      a.line1, a.line2, a.city, a.postal_code, a.country
    FROM pen_pal_contacts c
    JOIN users u ON u.id = c.friend_id
    LEFT JOIN pen_pal_contacts f ON f.owner_id = c.friend_id AND f.friend_id = c.owner_id
    LEFT JOIN member_addresses a ON a.user_id = c.friend_id
    WHERE c.owner_id = ${userId}::uuid
    ORDER BY name ASC
  `) as {
    id: string;
    name: string;
    avatar_data: string | null;
    my_phone: boolean;
    my_address: boolean;
    their_phone: boolean;
    their_address: boolean;
    a_phone: string | null;
    line1: string | null;
    line2: string | null;
    city: string | null;
    postal_code: string | null;
    country: string | null;
  }[];

  return rows.map((row) => {
    const phone = row.their_phone && row.a_phone ? row.a_phone : null;
    const address =
      row.their_address && row.line1
        ? [row.line1, row.line2, row.city, row.postal_code, row.country].filter(Boolean).join(", ")
        : null;

    return {
      id: row.id,
      name: row.name,
      avatarData: row.avatar_data,
      iShare: { phone: row.my_phone, address: row.my_address },
      theyShare: { phone: row.their_phone, address: row.their_address },
      phone,
      address,
    };
  });
}

export async function setPenSharing(
  ownerId: string,
  friendId: string,
  sharePhone: boolean,
  shareAddress: boolean,
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE pen_pal_contacts
    SET share_phone = ${sharePhone}::boolean, share_address = ${shareAddress}::boolean
    WHERE owner_id = ${ownerId}::uuid AND friend_id = ${friendId}::uuid
    RETURNING owner_id
  `) as { owner_id: string }[];
  return rows.length > 0;
}

/** Ends the pen pal connection for both people and clears their request history, so either can ask again later. */
export async function removePenContact(userId: string, friendId: string): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM pen_pal_contacts
    WHERE (owner_id = ${userId}::uuid AND friend_id = ${friendId}::uuid)
       OR (owner_id = ${friendId}::uuid AND friend_id = ${userId}::uuid)
  `;
  await sql`
    DELETE FROM pen_pal_requests
    WHERE (requester_id = ${userId}::uuid AND target_id = ${friendId}::uuid)
       OR (requester_id = ${friendId}::uuid AND target_id = ${userId}::uuid)
  `;
}