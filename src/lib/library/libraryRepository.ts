import { getSql } from "@/lib/db";

export const AVATAR_MAX_CHARS = 350_000;
export const STAMP_MAX_CHARS = 250_000;

const PNG_DATA = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;
const JPEG_DATA = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const SVG_PREFIX = "data:image/svg+xml;base64,";
const BASE64_BODY = /^[A-Za-z0-9+/]+={0,2}$/;

/** Patterns an uploaded SVG must never contain, because they can run code or load content from elsewhere. */
const UNSAFE_SVG: readonly RegExp[] = [
  /<\s*script/i,
  /<\s*foreignobject/i,
  /<\s*iframe/i,
  /<\s*object/i,
  /<\s*embed/i,
  /<\s*!entity/i,
  /\son[a-z]+\s*=/i,
  /javascript\s*:/i,
  /(?:href|src)\s*=\s*["']?\s*(?:https?:|\/\/|data:)/i,
  /url\s*\(\s*["']?\s*(?:https?:|\/\/|data:)/i,
];

/** A message if the value isn't an acceptable profile picture (PNG or JPEG), or null if it is fine. */
export function isAcceptableAvatar(value: string): string | null {
  if (value.length === 0) return "Choose a picture to upload.";
  if (value.length > AVATAR_MAX_CHARS) return "This picture is too large. Try a smaller image.";
  if (!PNG_DATA.test(value) && !JPEG_DATA.test(value)) return "Upload a PNG or JPEG picture.";
  return null;
}

/** A message if the value isn't an acceptable stamp (PNG or SVG), or null if it is fine. */
export function isAcceptableStamp(value: string): string | null {
  if (value.length === 0) return "Choose a stamp to upload.";
  if (value.length > STAMP_MAX_CHARS) return "This stamp is too large. Try a smaller file.";
  if (PNG_DATA.test(value)) return null;

  if (value.startsWith(SVG_PREFIX)) {
    const encoded = value.slice(SVG_PREFIX.length);
    if (!BASE64_BODY.test(encoded)) return "That SVG couldn't be read.";

    const svg = Buffer.from(encoded, "base64").toString("utf8");
    if (!/<svg[\s>]/i.test(svg)) return "That file isn't a valid SVG.";
    if (UNSAFE_SVG.some((pattern) => pattern.test(svg))) {
      return "This SVG contains scripts or links to other content, so it can't be used. Remove them and try again.";
    }
    return null;
  }

  return "Upload a PNG or SVG stamp.";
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

/** Every library picture, for the admin panel. Members see only the pictures their tier allows. */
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

/** Active uploaded stamps without image data, for the letter studio and access checks. */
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