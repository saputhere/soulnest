import { getSql } from "@/lib/db";
import { listIncomingPenRequests, type IncomingPenRequest } from "@/lib/penpal/penPalContactsRepository";
import { unreadLetterSummaries } from "@/lib/penpal/slowMailRepository";
import { listIncomingRequests, type IncomingRequest } from "@/lib/social/socialRepository";

export interface UnreadThread {
  readonly partnerId: string;
  readonly name: string;
  readonly count: number;
  readonly kind: "message" | "letter";
  readonly lastAt: string;
}

export interface NotificationSummary {
  readonly followRequests: readonly IncomingRequest[];
  readonly penRequests: readonly IncomingPenRequest[];
  readonly unread: readonly UnreadThread[];
  /** Pending requests plus unread items. Drives the bell badge. */
  readonly badge: number;
}

/** Direct messages received since the member last opened the bell. */
async function unreadMessages(userId: string): Promise<UnreadThread[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT m.sender_id AS partner_id,
      COALESCE(u.display_name, 'Member') AS name,
      count(*)::int AS count,
      max(m.created_at)::text AS last_at
    FROM direct_messages m
    JOIN users u ON u.id = m.sender_id
    JOIN users me ON me.id = m.recipient_id
    WHERE m.recipient_id = ${userId}::uuid
      AND m.created_at > COALESCE(me.notifications_seen_at, 'epoch'::timestamptz)
    GROUP BY m.sender_id, u.display_name
  `) as { partner_id: string; name: string; count: number; last_at: string }[];

  return rows.map((row) => ({
    partnerId: row.partner_id,
    name: row.name,
    count: row.count,
    kind: "message" as const,
    lastAt: row.last_at,
  }));
}

/** Letters that have arrived and haven't been opened. Clears only when the letter is read. */
async function unreadLetters(userId: string): Promise<UnreadThread[]> {
  const rows = await unreadLetterSummaries(userId);
  return rows.map((row) => ({
    partnerId: row.partnerId,
    name: row.name,
    count: row.count,
    kind: "letter" as const,
    lastAt: row.lastAt,
  }));
}

export async function getNotificationSummary(userId: string): Promise<NotificationSummary> {
  const [followRequests, penRequests, messages, letters] = await Promise.all([
    listIncomingRequests(userId),
    listIncomingPenRequests(userId),
    unreadMessages(userId),
    unreadLetters(userId),
  ]);

  const unread = [...messages, ...letters].sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  const unreadTotal = unread.reduce((sum, thread) => sum + thread.count, 0);

  return {
    followRequests,
    penRequests,
    unread,
    badge: followRequests.length + penRequests.length + unreadTotal,
  };
}

/** Clears the message unread state. Pending requests and unread letters stay until answered or opened. */
export async function markNotificationsSeen(userId: string): Promise<void> {
  const sql = getSql();
  await sql`UPDATE users SET notifications_seen_at = now() WHERE id = ${userId}::uuid`;
}