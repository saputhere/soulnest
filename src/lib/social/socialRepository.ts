import { getSql } from "@/lib/db";

export type Relation = "self" | "none" | "requested" | "following" | "incoming";

export interface ProfileSummary {
  readonly id: string;
  readonly name: string;
  /** The member's profile picture as a data URL, or null if they haven't chosen one. */
  readonly avatarData: string | null;
  readonly isPrivate: boolean;
  readonly relation: Relation;
  readonly canSeePosts: boolean;
}

export interface AuthorPost {
  readonly id: string;
  readonly kind: string;
  readonly body: string;
  readonly imageData: string | null;
  readonly createdAt: string;
}

export interface ChatItem {
  readonly id: string;
  readonly mine: boolean;
  readonly body: string;
  readonly imageData: string | null;
  readonly createdAt: string;
}

export interface Connection {
  readonly id: string;
  readonly name: string;
  readonly avatarData: string | null;
  readonly lastAt: string | null;
}

export interface IncomingRequest {
  readonly followerId: string;
  readonly name: string;
}

export interface SocialSettings {
  readonly isPrivate: boolean;
  readonly emailNotifications: boolean;
}

export async function getProfile(viewerId: string | null, targetId: string): Promise<ProfileSummary | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name, u.avatar_data, u.is_private,
      (SELECT f.status FROM follows f WHERE f.follower_id = ${viewerId}::uuid AND f.followee_id = u.id) AS out_status,
      (SELECT f.status FROM follows f WHERE f.follower_id = u.id AND f.followee_id = ${viewerId}::uuid) AS in_status
    FROM users u
    WHERE u.id = ${targetId}::uuid
  `) as {
    id: string;
    name: string;
    avatar_data: string | null;
    is_private: boolean;
    out_status: string | null;
    in_status: string | null;
  }[];

  const row = rows[0];
  if (!row) return null;

  const isSelf = viewerId === row.id;
  let relation: Relation = "none";
  if (isSelf) relation = "self";
  else if (row.out_status === "accepted") relation = "following";
  else if (row.out_status === "pending") relation = "requested";
  else if (row.in_status === "pending") relation = "incoming";

  return {
    id: row.id,
    name: row.name,
    avatarData: row.avatar_data,
    isPrivate: row.is_private,
    relation,
    canSeePosts: !row.is_private || isSelf || relation === "following",
  };
}

export async function getAuthorName(userId: string): Promise<string | null> {
  const sql = getSql();
  const rows = (await sql`SELECT display_name FROM users WHERE id = ${userId}::uuid`) as { display_name: string | null }[];
  return rows[0]?.display_name ?? null;
}

export async function listAuthorPosts(authorId: string): Promise<AuthorPost[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, kind, body, image_data, created_at
    FROM posts
    WHERE user_id = ${authorId}::uuid AND status = 'visible'
    ORDER BY created_at DESC
    LIMIT 30
  `) as { id: string; kind: string; body: string; image_data: string | null; created_at: string }[];

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    body: row.body,
    imageData: row.image_data,
    createdAt: row.created_at,
  }));
}

export async function getSocialSettings(userId: string): Promise<SocialSettings> {
  const sql = getSql();
  const rows = (await sql`
    SELECT is_private, email_notifications FROM users WHERE id = ${userId}::uuid
  `) as { is_private: boolean; email_notifications: boolean }[];
  return {
    isPrivate: rows[0]?.is_private ?? false,
    emailNotifications: rows[0]?.email_notifications ?? true,
  };
}

export async function setPrivacy(userId: string, isPrivate: boolean): Promise<void> {
  const sql = getSql();
  await sql`UPDATE users SET is_private = ${isPrivate}::boolean WHERE id = ${userId}::uuid`;
}

export async function setEmailNotifications(userId: string, on: boolean): Promise<void> {
  const sql = getSql();
  await sql`UPDATE users SET email_notifications = ${on}::boolean WHERE id = ${userId}::uuid`;
}

/** Public accounts are followed straight away. Private accounts receive a pending request. */
export async function requestFollow(followerId: string, followeeId: string): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO follows (follower_id, followee_id, status, accepted_at)
    SELECT ${followerId}::uuid, u.id,
      CASE WHEN u.is_private THEN 'pending' ELSE 'accepted' END,
      CASE WHEN u.is_private THEN NULL ELSE now() END
    FROM users u
    WHERE u.id = ${followeeId}::uuid AND u.id <> ${followerId}::uuid
    ON CONFLICT (follower_id, followee_id) DO NOTHING
  `;
}

export async function unfollow(followerId: string, followeeId: string): Promise<void> {
  const sql = getSql();
  await sql`DELETE FROM follows WHERE follower_id = ${followerId}::uuid AND followee_id = ${followeeId}::uuid`;
}

export async function acceptRequest(followeeId: string, followerId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE follows SET status = 'accepted', accepted_at = now()
    WHERE follower_id = ${followerId}::uuid AND followee_id = ${followeeId}::uuid AND status = 'pending'
    RETURNING follower_id
  `) as { follower_id: string }[];
  return rows.length > 0;
}

export async function declineRequest(followeeId: string, followerId: string): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM follows
    WHERE follower_id = ${followerId}::uuid AND followee_id = ${followeeId}::uuid AND status = 'pending'
  `;
}

export async function listIncomingRequests(userId: string): Promise<IncomingRequest[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT f.follower_id, COALESCE(u.display_name, 'Member') AS name
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    WHERE f.followee_id = ${userId}::uuid AND f.status = 'pending'
    ORDER BY f.created_at ASC
  `) as { follower_id: string; name: string }[];
  return rows.map((row) => ({ followerId: row.follower_id, name: row.name }));
}

/** Followers who asked for emails, and who have an address we can send to. */
export async function listNotifiableFollowers(
  authorId: string,
  limit: number,
): Promise<{ id: string; name: string; email: string }[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name, COALESCE(u.login_email, u.email) AS email
    FROM follows f
    JOIN users u ON u.id = f.follower_id
    WHERE f.followee_id = ${authorId}::uuid
      AND f.status = 'accepted'
      AND u.email_notifications = true
      AND COALESCE(u.login_email, u.email) IS NOT NULL
    LIMIT ${limit}::int
  `) as { id: string; name: string; email: string }[];
  return rows;
}

export async function isConnected(a: string, b: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    SELECT 1 AS ok FROM follows f
    WHERE f.status = 'accepted'
      AND ((f.follower_id = ${a}::uuid AND f.followee_id = ${b}::uuid)
        OR (f.follower_id = ${b}::uuid AND f.followee_id = ${a}::uuid))
    LIMIT 1
  `) as { ok: number }[];
  return rows.length > 0;
}

export async function listConnections(userId: string): Promise<Connection[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT u.id, COALESCE(u.display_name, 'Member') AS name, u.avatar_data,
      (SELECT max(m.created_at) FROM direct_messages m
        WHERE (m.sender_id = ${userId}::uuid AND m.recipient_id = u.id)
           OR (m.sender_id = u.id AND m.recipient_id = ${userId}::uuid)) AS last_at
    FROM users u
    WHERE u.id IN (
      SELECT followee_id FROM follows WHERE follower_id = ${userId}::uuid AND status = 'accepted'
      UNION
      SELECT follower_id FROM follows WHERE followee_id = ${userId}::uuid AND status = 'accepted'
    )
    ORDER BY last_at DESC NULLS LAST, name ASC
  `) as { id: string; name: string; avatar_data: string | null; last_at: string | null }[];

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    avatarData: row.avatar_data,
    lastAt: row.last_at,
  }));
}

export async function listMessages(me: string, other: string): Promise<ChatItem[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, sender_id, body, image_data, created_at
    FROM direct_messages
    WHERE (sender_id = ${me}::uuid AND recipient_id = ${other}::uuid)
       OR (sender_id = ${other}::uuid AND recipient_id = ${me}::uuid)
    ORDER BY created_at DESC
    LIMIT 100
  `) as { id: string; sender_id: string; body: string; image_data: string | null; created_at: string }[];

  return rows
    .map((row) => ({
      id: row.id,
      mine: row.sender_id === me,
      body: row.body,
      imageData: row.image_data,
      createdAt: row.created_at,
    }))
    .reverse();
}

/** Sends only if the two members are connected. Returns false otherwise. */
export async function sendMessage(
  me: string,
  other: string,
  body: string,
  imageData: string | null,
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO direct_messages (sender_id, recipient_id, body, image_data)
    SELECT ${me}::uuid, ${other}::uuid, ${body}::text, ${imageData}::text
    WHERE EXISTS (
      SELECT 1 FROM follows f
      WHERE f.status = 'accepted'
        AND ((f.follower_id = ${me}::uuid AND f.followee_id = ${other}::uuid)
          OR (f.follower_id = ${other}::uuid AND f.followee_id = ${me}::uuid))
    )
    RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}