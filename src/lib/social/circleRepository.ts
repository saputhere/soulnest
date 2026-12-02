import { getSql } from "@/lib/db";

export interface CirclePerson {
  readonly id: string;
  readonly name: string;
}

/** Accepted followers: members who follow this user. */
export async function listFollowers(userId: string): Promise<CirclePerson[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    WHERE f.followee_id = ${userId}::uuid AND f.status = 'accepted'
    ORDER BY name ASC
  `) as { id: string; name: string }[];
  return rows;
}

/** Accepted follows: members this user follows. */
export async function listFollowing(userId: string): Promise<CirclePerson[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name
    FROM follows f
    JOIN users u ON u.id = f.followee_id
    WHERE f.follower_id = ${userId}::uuid AND f.status = 'accepted'
    ORDER BY name ASC
  `) as { id: string; name: string }[];
  return rows;
}