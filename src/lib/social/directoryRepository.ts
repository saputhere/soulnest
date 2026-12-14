import { getSql } from "@/lib/db";
import type { Relation } from "./socialRepository";

export interface DirectoryPerson {
  readonly id: string;
  readonly name: string;
  /** The member's profile picture as a data URL, or null if they haven't chosen one. */
  readonly avatarData: string | null;
  readonly isPrivate: boolean;
  readonly relation: Relation;
  readonly waitingForPenPal: boolean;
}

export interface WaitingPenPal {
  readonly id: string;
  readonly name: string;
  readonly avatarData: string | null;
}

interface DirectoryRow {
  id: string;
  name: string;
  avatar_data: string | null;
  is_private: boolean;
  out_status: string | null;
  in_status: string | null;
  waiting: boolean;
}

function relationFrom(out: string | null, incoming: string | null): Relation {
  if (out === "accepted") return "following";
  if (out === "pending") return "requested";
  if (incoming === "pending") return "incoming";
  return "none";
}

/** Escapes LIKE wildcards, so a search for "50%" matches that text only. */
function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, "\\$&")}%`;
}

/** Members to browse, optionally filtered by display name. Excludes the viewer. */
export async function searchPeople(viewerId: string, query: string): Promise<DirectoryPerson[]> {
  const sql = getSql();
  const pattern = query.length > 0 ? likePattern(query.toLowerCase()) : null;

  const rows = (await sql`
    SELECT u.id,
      COALESCE(u.display_name, 'Member') AS name,
      u.avatar_data,
      u.is_private,
      (SELECT f.status FROM follows f WHERE f.follower_id = ${viewerId}::uuid AND f.followee_id = u.id) AS out_status,
      (SELECT f.status FROM follows f WHERE f.follower_id = u.id AND f.followee_id = ${viewerId}::uuid) AS in_status,
      EXISTS (SELECT 1 FROM pen_pal_pool p WHERE p.user_id = u.id) AS waiting
    FROM users u
    WHERE u.display_name IS NOT NULL
      AND u.id <> ${viewerId}::uuid
      AND (${pattern}::text IS NULL OR lower(u.display_name) LIKE ${pattern}::text)
    ORDER BY u.display_name ASC
    LIMIT 60
  `) as DirectoryRow[];

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    avatarData: row.avatar_data,
    isPrivate: row.is_private,
    relation: relationFrom(row.out_status, row.in_status),
    waitingForPenPal: row.waiting,
  }));
}

/** Members who have asked for a pen pal and aren't matched yet. Excludes the viewer. */
export async function listWaitingPenPals(viewerId: string): Promise<WaitingPenPal[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT p.user_id AS id, COALESCE(u.display_name, 'Member') AS name, u.avatar_data
    FROM pen_pal_pool p
    JOIN users u ON u.id = p.user_id
    WHERE p.user_id <> ${viewerId}::uuid
      AND NOT EXISTS (SELECT 1 FROM pen_pal_links l WHERE l.user_id = p.user_id)
    ORDER BY p.created_at ASC
    LIMIT 60
  `) as { id: string; name: string; avatar_data: string | null }[];

  return rows.map((row) => ({ id: row.id, name: row.name, avatarData: row.avatar_data }));
}