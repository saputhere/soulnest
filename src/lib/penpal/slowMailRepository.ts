import { getSql } from "@/lib/db";
import { takeDailyAllowance } from "@/lib/membership/dailyLimits";
import { signatureFromColumns, type Signature } from "@/lib/signature/signatureRules";
import { DELIVERY_DELAY_HOURS, MAX_LETTERS_IN_TRANSIT, type Letter, type Stationery } from "./slowMailRules";

export type SendOutcome = "sent" | "in_transit" | "not_connected" | "daily_limit";

interface LetterRow {
  id: string;
  sender_id: string;
  body: string | null;
  image_data: string | null;
  stationery: Stationery;
  stamp_id: string;
  sent_at: string;
  deliver_at: string;
  read_at: string | null;
  delivered: boolean;
  signature_kind: string | null;
  signature_data: string | null;
  signature_text: string | null;
}

/** The default arrival time when the sender doesn't choose one. */
export function defaultDeliverAt(): string {
  return new Date(Date.now() + DELIVERY_DELAY_HOURS * 60 * 60 * 1000).toISOString();
}

/** True when the two members are pen pals. Contacts are stored in both directions, so one check is enough. */
export async function isPenPal(userId: string, partnerId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    SELECT 1 AS ok FROM pen_pal_contacts
    WHERE owner_id = ${userId}::uuid AND friend_id = ${partnerId}::uuid
    LIMIT 1
  `) as { ok: number }[];
  return rows.length > 0;
}

/**
 * Letters between the viewer and one pen pal, newest first. A partner's letter has its body, drawing,
 * and signature returned only after delivery, so a sealed letter never reaches the browser early.
 */
export async function listLetters(userId: string, partnerId: string): Promise<Letter[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      m.id,
      m.sender_id,
      m.stationery,
      m.stamp_id,
      m.sent_at::text,
      m.deliver_at::text,
      m.read_at::text,
      (m.deliver_at <= now()) AS delivered,
      CASE WHEN m.sender_id = ${userId}::uuid OR m.deliver_at <= now() THEN m.body ELSE NULL END AS body,
      CASE WHEN m.sender_id = ${userId}::uuid OR m.deliver_at <= now() THEN m.image_data ELSE NULL END AS image_data,
      CASE WHEN m.sender_id = ${userId}::uuid OR m.deliver_at <= now() THEN m.signature_kind ELSE NULL END AS signature_kind,
      CASE WHEN m.sender_id = ${userId}::uuid OR m.deliver_at <= now() THEN m.signature_data ELSE NULL END AS signature_data,
      CASE WHEN m.sender_id = ${userId}::uuid OR m.deliver_at <= now() THEN m.signature_text ELSE NULL END AS signature_text
    FROM pen_pal_mail m
    WHERE (m.sender_id = ${userId}::uuid AND m.recipient_id = ${partnerId}::uuid)
       OR (m.sender_id = ${partnerId}::uuid AND m.recipient_id = ${userId}::uuid)
    ORDER BY m.sent_at DESC
    LIMIT 100
  `) as LetterRow[];

  return rows.map((row) => toLetter(row, userId));
}

/**
 * Letters you have written to this pen pal, newest first, including ones still on their way.
 * Only the sender can see these, so the body is always returned.
 */
export async function listSentLetters(userId: string, partnerId: string): Promise<Letter[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      m.id,
      m.sender_id,
      m.stationery,
      m.stamp_id,
      m.sent_at::text,
      m.deliver_at::text,
      m.read_at::text,
      (m.deliver_at <= now()) AS delivered,
      m.body,
      m.image_data,
      m.signature_kind,
      m.signature_data,
      m.signature_text
    FROM pen_pal_mail m
    WHERE m.sender_id = ${userId}::uuid AND m.recipient_id = ${partnerId}::uuid
    ORDER BY m.sent_at DESC
    LIMIT 100
  `) as LetterRow[];

  return rows.map((row) => toLetter(row, userId));
}

/** Maps a database row to the Letter shape the page uses. */
function toLetter(row: LetterRow, userId: string): Letter {
  return {
    id: row.id,
    mine: row.sender_id === userId,
    delivered: row.delivered,
    sentAt: row.sent_at,
    deliverAt: row.deliver_at,
    readAt: row.read_at,
    stationery: row.stationery,
    stampId: row.stamp_id,
    body: row.body,
    imageData: row.image_data,
    signature: signatureFromColumns(row.signature_kind, row.signature_data, row.signature_text),
  };
}

/**
 * Sends a letter for a chosen arrival time. Refused if the two aren't pen pals, if a Free member
 * has used today's letters, or if the sender already has MAX_LETTERS_IN_TRANSIT letters on the way.
 * `unlimited` skips the daily and in-transit limits. Used for admins.
 */
export async function sendLetter(
  senderId: string,
  recipientId: string,
  body: string,
  imageData: string | null,
  stationery: Stationery,
  stampId: string,
  deliverAt: string,
  signature: Signature | null,
  unlimited = false,
): Promise<SendOutcome> {
  if (!(await isPenPal(senderId, recipientId))) return "not_connected";
  if (!unlimited && !(await takeDailyAllowance(senderId, "letter"))) return "daily_limit";

  const sql = getSql();
  const rows = (await sql`
    INSERT INTO pen_pal_mail (
      sender_id, recipient_id, body, image_data, stationery, stamp_id, deliver_at,
      signature_kind, signature_data, signature_text
    )
    SELECT ${senderId}::uuid, ${recipientId}::uuid, ${body}::text, ${imageData}::text,
      ${stationery}::text, ${stampId}::text, ${deliverAt}::timestamptz,
      ${signature?.kind ?? null}::text, ${signature?.data ?? null}::text, ${signature?.text ?? null}::text
    WHERE (
      ${unlimited}::boolean
      OR (
        SELECT count(*) FROM pen_pal_mail m
        WHERE m.sender_id = ${senderId}::uuid
          AND m.recipient_id = ${recipientId}::uuid
          AND m.deliver_at > now()
      ) < ${MAX_LETTERS_IN_TRANSIT}::int
    )
    RETURNING id
  `) as { id: string }[];

  return rows.length > 0 ? "sent" : "in_transit";
}

/** Marks an arrived letter as read. Only the recipient can do this, and only after delivery. */
export async function markLetterRead(recipientId: string, letterId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE pen_pal_mail
    SET read_at = now()
    WHERE id = ${letterId}::uuid
      AND recipient_id = ${recipientId}::uuid
      AND deliver_at <= now()
      AND read_at IS NULL
    RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

/** Delivered, unread letters grouped by sender. Used by the notification bell. */
export async function unreadLetterSummaries(
  userId: string,
): Promise<{ partnerId: string; name: string; count: number; lastAt: string }[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT m.sender_id AS partner_id,
      COALESCE(u.display_name, 'Member') AS name,
      count(*)::int AS count,
      max(m.deliver_at)::text AS last_at
    FROM pen_pal_mail m
    JOIN users u ON u.id = m.sender_id
    WHERE m.recipient_id = ${userId}::uuid
      AND m.deliver_at <= now()
      AND m.read_at IS NULL
    GROUP BY m.sender_id, u.display_name
  `) as { partner_id: string; name: string; count: number; last_at: string }[];

  return rows.map((row) => ({ partnerId: row.partner_id, name: row.name, count: row.count, lastAt: row.last_at }));
}

/**
 * Per pen pal, as the viewer experiences it:
 * - unread: arrived letters waiting to be opened
 * - awaiting: a letter is on its way TO the viewer (the sender's own pending letters are never reported)
 */
export async function penPalOfficeSummary(userId: string): Promise<Map<string, { unread: number; awaiting: boolean }>> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      CASE WHEN m.sender_id = ${userId}::uuid THEN m.recipient_id ELSE m.sender_id END AS partner_id,
      count(*) FILTER (
        WHERE m.recipient_id = ${userId}::uuid AND m.deliver_at <= now() AND m.read_at IS NULL
      )::int AS unread,
      bool_or(m.recipient_id = ${userId}::uuid AND m.deliver_at > now()) AS awaiting
    FROM pen_pal_mail m
    WHERE m.sender_id = ${userId}::uuid OR m.recipient_id = ${userId}::uuid
    GROUP BY 1
  `) as { partner_id: string; unread: number; awaiting: boolean | null }[];

  return new Map(rows.map((row) => [row.partner_id, { unread: row.unread, awaiting: row.awaiting ?? false }]));
}