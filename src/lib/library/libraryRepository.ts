import { getSql } from "@/lib/db";

export const AVATAR_MAX_CHARS = 350_000;
export const STAMP_MAX_CHARS = 250_000;

const IMAGE_DATA = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

/** A message if the value isn't an acceptable PNG or JPEG data URL, or null if it is fine. */
export function isAcceptableImage(value: string, maxChars: number): string | null {
  if (value.length === 0) return "Choose a picture to upload.";
  if (value.length > maxChars) return "This picture is too large. Try a smaller image.";
  if (!IMAGE_DATA.test(value)) return "Upload a PNG or JPEG picture.";
  return null;
}

export interface LibraryAvatar {
  readonly id: string;
  readonly label: string;
  readonly imageData: string;
}

export interface AdminCustomStamp {
  readonly id: string;
  readonly label: string;
  readonly active: boolean;
  readonly imageData: string;
}

export interface ActiveCustomStamp {
  readonly id: string;
  readonly label: string;
}

export async function listAvatars(): Promise<LibraryAvatar[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, label, image_data FROM avatar_library
    ORDER BY sort_order ASC, created_at ASC
    LIMIT 60
  `) as { id: string; label: string; image_data: string }[];

  return rows.map((row) => ({ id: row.id, label: row.label, imageData: row.image_data }));
}

export async function addAvatar(label: string, imageData: string): Promise<string> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO avatar_library (label, image_data)
    VALUES (${label}::text, ${imageData}::text)
    RETURNING id
  `) as { id: string }[];
  return rows[0].id;
}

export async function deleteAvatar(id: string): Promise<void> {
  const sql = getSql();
  await sql`DELETE FROM avatar_library WHERE id = ${id}::uuid`;
}

/** Every uploaded stamp, for the admin panel. */
export async function listAdminCustomStamps(): Promise<AdminCustomStamp[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, label, active, image_data FROM custom_stamps
    ORDER BY created_at DESC
    LIMIT 100
  `) as { id: string; label: string; active: boolean; image_data: string }[];

  return rows.map((row) => ({ id: row.id, label: row.label, active: row.active, imageData: row.image_data }));
}

/** Active uploaded stamps, without image data, for the letter studio and access checks. */
export async function listActiveCustomStamps(): Promise<ActiveCustomStamp[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, label FROM custom_stamps
    WHERE active = true
    ORDER BY created_at ASC
    LIMIT 200
  `) as { id: string; label: string }[];
  return rows;
}

export async function addCustomStamp(label: string, imageData: string): Promise<string> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO custom_stamps (label, image_data)
    VALUES (${label}::text, ${imageData}::text)
    RETURNING id
  `) as { id: string }[];
  return rows[0].id;
}

export async function setCustomStampActive(id: string, active: boolean): Promise<void> {
  const sql = getSql();
  await sql`UPDATE custom_stamps SET active = ${active}::boolean WHERE id = ${id}::uuid`;
}

export async function deleteCustomStamp(id: string): Promise<void> {
  const sql = getSql();
  await sql`DELETE FROM custom_stamps WHERE id = ${id}::uuid`;
}

/** The image for one uploaded stamp, for the image route. Null if it doesn't exist. */
export async function getCustomStampImage(id: string): Promise<{ imageData: string; active: boolean } | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT image_data, active FROM custom_stamps WHERE id = ${id}::uuid
  `) as { image_data: string; active: boolean }[];

  const row = rows[0];
  return row ? { imageData: row.image_data, active: row.active } : null;
}