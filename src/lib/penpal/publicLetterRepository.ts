import { getSql } from "@/lib/db";
import { signatureFromColumns, type Signature } from "@/lib/signature/signatureRules";
import type { Stationery } from "./slowMailRules";

export interface PublicLetter {
  readonly id: string;
  readonly mine: boolean;
  readonly authorName: string;
  /** The author's profile picture as a data URL, or null if they haven't chosen one. */
  readonly authorAvatar: string | null;
  readonly createdAt: string;
  /** Set when the letter was last changed. Null if it has never been edited. */
  readonly editedAt: string | null;
  /** Stored markup, including the greeting and closing header. */
  readonly body: string;
  readonly imageData: string | null;
  readonly stationery: Stationery;
  readonly stampId: string;
  readonly signature: Signature | null;
}

export interface NewPublicLetter {
  readonly body: string;
  readonly imageData: string | null;
  readonly stationery: Stationery;
  readonly stampId: string;
  readonly signature?: Signature | null;
}

/** The fields that may change after a letter is posted. The stamp only changes for admins. */
export interface PublicLetterEdit {
  readonly body: string;
  readonly stationery: Stationery;
  readonly stampId: string;
  readonly signature: Signature | null;
}

interface PublicLetterRow {
  id: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  body: string;
  image_data: string | null;
  stationery: Stationery;
  stamp_id: string;
  created_at: string;
  edited_at: string | null;
  signature_kind: string | null;
  signature_data: string | null;
  signature_text: string | null;
}

/** Saves a public letter for a member who has chosen a community name. Returns null otherwise. */
export async function addPublicLetter(authorId: string, input: NewPublicLetter): Promise<string | null> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO public_letters (
      author_id, body, image_data, stationery, stamp_id, signature_kind, signature_data, signature_text
    )
    SELECT u.id, ${input.body}::text, ${input.imageData}::text, ${input.stationery}::text, ${input.stampId}::text,
      ${input.signature?.kind ?? null}::text, ${input.signature?.data ?? null}::text, ${input.signature?.text ?? null}::text
    FROM users u
    WHERE u.id = ${authorId}::uuid AND u.display_name IS NOT NULL
    RETURNING id
  `) as { id: string }[];

  return rows[0]?.id ?? null;
}

/** The latest public letters, newest first. Each one carries its signature and the author's picture. */
export async function listPublicLetters(viewerId: string): Promise<PublicLetter[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      l.id,
      l.author_id,
      COALESCE(u.display_name, 'Member') AS author_name,
      u.avatar_data AS author_avatar,
      l.body,
      l.image_data,
      l.stationery,
      l.stamp_id,
      l.created_at::text,
      l.edited_at::text,
      l.signature_kind,
      l.signature_data,
      l.signature_text
    FROM public_letters l
    JOIN users u ON u.id = l.author_id
    ORDER BY l.created_at DESC
    LIMIT 50
  `) as PublicLetterRow[];

  return rows.map((row) => ({
    id: row.id,
    mine: row.author_id === viewerId,
    authorName: row.author_name,
    authorAvatar: row.author_avatar,
    createdAt: row.created_at,
    editedAt: row.edited_at,
    body: row.body,
    imageData: row.image_data,
    stationery: row.stationery,
    stampId: row.stamp_id,
    signature: signatureFromColumns(row.signature_kind, row.signature_data, row.signature_text),
  }));
}

/**
 * Records that a member read someone else's public letter. Returns true only the first time,
 * so the Wanderer stamp counts each letter once.
 */
export async function markPublicLetterRead(userId: string, letterId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO public_letter_reads (user_id, letter_id)
    SELECT ${userId}::uuid, l.id
    FROM public_letters l
    WHERE l.id = ${letterId}::uuid AND l.author_id <> ${userId}::uuid
    ON CONFLICT (user_id, letter_id) DO NOTHING
    RETURNING letter_id
  `) as { letter_id: string }[];

  return rows.length > 0;
}

/**
 * Replaces a letter's text, paper, and signature, and records when it was changed.
 * The stamp is changed only when `isAdmin` is true. Otherwise the stored stamp is kept.
 * Admins can change any letter. Everyone else can change only letters they wrote.
 */
export async function updatePublicLetter(
  letterId: string,
  edit: PublicLetterEdit,
  editorId: string,
  isAdmin: boolean,
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE public_letters
    SET body = ${edit.body}::text,
        stationery = ${edit.stationery}::text,
        stamp_id = CASE WHEN ${isAdmin}::boolean THEN ${edit.stampId}::text ELSE stamp_id END,
        signature_kind = ${edit.signature?.kind ?? null}::text,
        signature_data = ${edit.signature?.data ?? null}::text,
        signature_text = ${edit.signature?.text ?? null}::text,
        edited_at = now()
    WHERE id = ${letterId}::uuid
      AND (${isAdmin}::boolean OR author_id = ${editorId}::uuid)
    RETURNING id
  `) as { id: string }[];

  return rows.length > 0;
}

/** Deletes a public letter and its read records. Admin use only, checked by the calling action. */
export async function deletePublicLetter(letterId: string): Promise<boolean> {
  const sql = getSql();
  await sql`DELETE FROM public_letter_reads WHERE letter_id = ${letterId}::uuid`;
  const rows = (await sql`
    DELETE FROM public_letters WHERE id = ${letterId}::uuid
    RETURNING id
  `) as { id: string }[];

  return rows.length > 0;
}