import { getSql } from "@/lib/db";

export interface CirclePerson {
  readonly id: string;
  readonly name: string;
  /** The member's profile picture as a data URL, or null if they haven't chosen one. */
  readonly avatarData: string | null;
}

/** Accepted followers: members who follow this user. */
export async function listFollowers(userId: string): Promise<CirclePerson[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name, u.avatar_data
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    WHERE f.followee_id = ${userId}::uuid AND f.status = 'accepted'
    ORDER BY name ASC
  `) as { id: string; name: string; avatar_data: string | null }[];

  return rows.map((row) => ({ id: row.id, name: row.name, avatarData: row.avatar_data }));
}

/** Accepted follows: members this user follows. */
export async function listFollowing(userId: string): Promise<CirclePerson[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name, u.avatar_data
    FROM follows f
    JOIN users u ON u.id = f.followee_id
    WHERE f.follower_id = ${userId}::uuid AND f.status = 'accepted'
    ORDER BY name ASC
  `) as { id: string; name: string; avatar_data: string | null }[];

  return rows.map((row) => ({ id: row.id, name: row.name, avatarData: row.avatar_data }));
}