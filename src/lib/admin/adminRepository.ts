import { getSql } from "@/lib/db";
import type { DeliveryStatus } from "./deliveryStatus";
import type { DeliveryFilters } from "./filters";

export interface ShipTo {
  readonly fullName: string;
  readonly phone: string;
  readonly line1: string;
  readonly line2: string;
  readonly city: string;
  readonly postalCode: string;
  readonly country: string;
}

export interface AdminDelivery {
  readonly id: string;
  readonly kind: "letter" | "gift";
  readonly occasion: string;
  readonly details: string;
  readonly sendOn: string;
  readonly status: DeliveryStatus;
  readonly memberName: string;
  readonly memberEmail: string;
  readonly ship: ShipTo;
}

interface DeliveryRow {
  id: string;
  kind: "letter" | "gift";
  occasion: string;
  details: string;
  send_on: string;
  status: DeliveryStatus;
  member_name: string | null;
  member_email: string | null;
  ship_to: ShipTo;
}

/** A Heart or Keepsake member who has not yet received their welcome kit. */
export interface WelcomeKitMember {
  readonly id: string;
  readonly name: string;
  /** Null when the member has not added a shipping address yet. */
  readonly ship: ShipTo | null;
}

interface WelcomeKitRow {
  id: string;
  name: string;
  ship_full_name: string | null;
  phone: string | null;
  line1: string | null;
  line2: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
}

/** Deliveries matching the filters, earliest post-on date first. Capped to keep pages responsive. */
export async function listAdminDeliveries(filters: DeliveryFilters): Promise<AdminDelivery[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      d.id,
      d.kind,
      d.occasion,
      d.details,
      to_char(d.send_on, 'YYYY-MM-DD') AS send_on,
      d.status,
      COALESCE(u.display_name, u.full_name) AS member_name,
      COALESCE(u.login_email, u.email) AS member_email,
      d.ship_to
    FROM scheduled_deliveries d
    JOIN users u ON u.id = d.user_id
    WHERE (${filters.from}::date IS NULL OR d.send_on >= ${filters.from}::date)
      AND (${filters.to}::date IS NULL OR d.send_on <= ${filters.to}::date)
      AND (${filters.status}::text IS NULL OR d.status = ${filters.status}::text)
    ORDER BY d.send_on ASC, d.created_at ASC
    LIMIT 500
  `) as DeliveryRow[];

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    occasion: row.occasion,
    details: row.details,
    sendOn: row.send_on,
    status: row.status,
    memberName: row.member_name ?? "Unknown member",
    memberEmail: row.member_email ?? "",
    ship: row.ship_to,
  }));
}

/** Updates any delivery's status. Only called from admin-checked actions. */
export async function setDeliveryStatus(deliveryId: string, status: DeliveryStatus): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE scheduled_deliveries
    SET status = ${status}::text, updated_at = now()
    WHERE id = ${deliveryId}::uuid
    RETURNING id
  `) as { id: string }[];

  return rows.length > 0;
}

/**
 * Active members at or above the given pledge amount who have not had their welcome kit yet.
 * Used for Heart and Keepsake, so pass the Heart minimum in cents.
 */
export async function listWelcomeKitMembers(minCents: number): Promise<WelcomeKitMember[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      u.id,
      COALESCE(u.display_name, u.full_name, 'Member') AS name,
      a.full_name AS ship_full_name,
      a.phone,
      a.line1,
      a.line2,
      a.city,
      a.postal_code,
      a.country
    FROM users u
    LEFT JOIN member_addresses a ON a.user_id = u.id
    WHERE u.patron_status = 'active_patron'
      AND COALESCE(u.entitled_cents, 0) >= ${minCents}::int
      AND u.welcome_kit_sent_at IS NULL
    ORDER BY name ASC
    LIMIT 200
  `) as WelcomeKitRow[];

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    ship: row.ship_full_name
      ? {
          fullName: row.ship_full_name,
          phone: row.phone ?? "",
          line1: row.line1 ?? "",
          line2: row.line2 ?? "",
          city: row.city ?? "",
          postalCode: row.postal_code ?? "",
          country: row.country ?? "",
        }
      : null,
  }));
}

/** Records that a member's welcome kit has been packed. Only the first call changes anything. */
export async function markWelcomeKitPacked(userId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE users
    SET welcome_kit_sent_at = now()
    WHERE id = ${userId}::uuid AND welcome_kit_sent_at IS NULL
    RETURNING id
  `) as { id: string }[];

  return rows.length > 0;
}