import { getSql } from "@/lib/db";
import { signatureFromColumns } from "@/lib/signature/signatureRules";
import type { Letter, Stationery } from "./slowMailRules";

export interface InboxLetter extends Letter {
  readonly partnerId: string;
  readonly partnerName: string;
}

export interface OutgoingLetter {
  readonly id: string;
  readonly partnerId: string;
  readonly partnerName: string;
  readonly deliverAt: string;
}

interface ReceivedRow {
  id: string;
  sender_id: string;
  name: string;
  stationery: Stationery;
  stamp_id: string;
  sent_at: string;
  deliver_at: string;
  read_at: string | null;
  body: string | null;
  image_data: string | null;
  signature_kind: string | null;
  signature_data: string | null;
  signature_text: string | null;
}

interface OutgoingRow {
  id: string;
  recipient_id: string;
  name: string;
  deliver_at: string;
}

/**
 * The viewer's letter box: delivered letters sent to them (unread first), and replies they have
 * sent that are still on their way. Only the recipient can read a received letter here.
 */
export async function listInbox(
  userId: string,
): Promise<{ received: InboxLetter[]; outgoing: OutgoingLetter[] }> {
  const sql = getSql();

  const receivedRows = (await sql`
    SELECT m.id, m.sender_id, COALESCE(u.display_name, 'Member') AS name,
      m.stationery, m.stamp_id, m.sent_at::text, m.deliver_at::text, m.read_at::text,
      m.body, m.image_data, m.signature_kind, m.signature_data, m.signature_text
    FROM pen_pal_mail m
    JOIN users u ON u.id = m.sender_id
    WHERE m.recipient_id = ${userId}::uuid
      AND m.deliver_at <= now()
    ORDER BY (m.read_at IS NULL) DESC, m.deliver_at DESC
    LIMIT 20
  `) as ReceivedRow[];

  const outgoingRows = (await sql`
    SELECT m.id, m.recipient_id, COALESCE(u.display_name, 'Member') AS name, m.deliver_at::text
    FROM pen_pal_mail m
    JOIN users u ON u.id = m.recipient_id
    WHERE m.sender_id = ${userId}::uuid
      AND m.deliver_at > now()
    ORDER BY m.deliver_at ASC
    LIMIT 20
  `) as OutgoingRow[];

  return {
    received: receivedRows.map((row) => ({
      id: row.id,
      mine: false,
      delivered: true,
      sentAt: row.sent_at,
      deliverAt: row.deliver_at,
      readAt: row.read_at,
      stationery: row.stationery,
      stampId: row.stamp_id,
      body: row.body,
      imageData: row.image_data,
      signature: signatureFromColumns(row.signature_kind, row.signature_data, row.signature_text),
      partnerId: row.sender_id,
      partnerName: row.name,
    })),
    outgoing: outgoingRows.map((row) => ({
      id: row.id,
      partnerId: row.recipient_id,
      partnerName: row.name,
      deliverAt: row.deliver_at,
    })),
  };
}