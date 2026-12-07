import { getSql } from "@/lib/db";
import type { CountryCode, PenProfileInput } from "./penProfileRules";

export interface OwnPenProfile {
  readonly country: CountryCode;
  readonly postalCode: string;
  readonly city: string;
  readonly line1: string;
  readonly line2: string;
  readonly phone: string;
  readonly showAddress: boolean;
  readonly showPhone: boolean;
}

/** What a connected pen pal may see. A field is null when its switch is off. */
export interface VisibleHome {
  readonly country: string;
  readonly city: string | null;
  readonly line1: string | null;
  readonly line2: string | null;
  readonly phone: string | null;
}

export async function getOwnPenProfile(userId: string): Promise<OwnPenProfile | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT country, postal_code, city, line1, line2, phone, show_address, show_phone
    FROM pen_pal_profiles WHERE user_id = ${userId}::uuid
  `) as {
    country: CountryCode;
    postal_code: string;
    city: string;
    line1: string;
    line2: string | null;
    phone: string | null;
    show_address: boolean;
    show_phone: boolean;
  }[];

  const row = rows[0];
  if (!row) return null;
  return {
    country: row.country,
    postalCode: row.postal_code,
    city: row.city,
    line1: row.line1,
    line2: row.line2 ?? "",
    phone: row.phone ?? "",
    showAddress: row.show_address,
    showPhone: row.show_phone,
  };
}

/**
 * Saves the member's pen pal profile. Creates it the first time and updates it after that.
 * The postal code and its coordinates always come from a fresh lookup done by the action.
 */
export async function saveOwnPenProfile(
  userId: string,
  input: PenProfileInput & { postalCode: string },
  lat: number,
  lng: number,
): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO pen_pal_profiles (
      user_id, country, postal_code, city, line1, line2, phone, show_address, show_phone, lat, lng, updated_at
    )
    VALUES (
      ${userId}::uuid, ${input.country}::text, ${input.postalCode}::text, ${input.city}::text,
      ${input.line1}::text, ${input.line2 || null}::text, ${input.phone || null}::text,
      ${input.showAddress}::boolean, ${input.showPhone}::boolean, ${lat}::float8, ${lng}::float8, now()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      country = EXCLUDED.country,
      postal_code = EXCLUDED.postal_code,
      city = EXCLUDED.city,
      line1 = EXCLUDED.line1,
      line2 = EXCLUDED.line2,
      phone = EXCLUDED.phone,
      show_address = EXCLUDED.show_address,
      show_phone = EXCLUDED.show_phone,
      lat = EXCLUDED.lat,
      lng = EXCLUDED.lng,
      updated_at = now()
  `;
}

/**
 * The home details a viewer may see for one pen pal. Requires that the owner has switched something on
 * AND that the two are connected. Switched-off fields come back as null.
 */
export async function getVisibleHome(viewerId: string, ownerId: string): Promise<VisibleHome | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      p.country,
      CASE WHEN p.show_address THEN p.city END AS city,
      CASE WHEN p.show_address THEN p.line1 END AS line1,
      CASE WHEN p.show_address THEN p.line2 END AS line2,
      CASE WHEN p.show_phone THEN p.phone END AS phone
    FROM pen_pal_profiles p
    WHERE p.user_id = ${ownerId}::uuid
      AND (p.show_address OR p.show_phone)
      AND EXISTS (
        SELECT 1 FROM pen_pal_contacts c
        WHERE c.owner_id = ${ownerId}::uuid AND c.friend_id = ${viewerId}::uuid
      )
  `) as { country: string; city: string | null; line1: string | null; line2: string | null; phone: string | null }[];

  const row = rows[0];
  if (!row) return null;
  return { country: row.country, city: row.city, line1: row.line1, line2: row.line2, phone: row.phone };
}