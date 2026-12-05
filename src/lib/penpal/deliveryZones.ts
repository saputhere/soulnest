import { getSql } from "@/lib/db";

/** Standard transit in hours for each route. Adjust these to match your real postal times. */
export const TRANSIT_HOURS = {
  sameCity: 24,
  domestic: 48,
  international: 120,
  unknown: 48,
} as const;

export type TransitZone = keyof typeof TRANSIT_HOURS;

export interface TransitQuote {
  readonly zone: TransitZone;
  readonly hours: number;
  readonly label: string;
}

/** Speed Post is shown in the UI as coming soon. Flip this once the premium service is live. */
export const SPEED_POST_AVAILABLE = false;

const LABELS: Record<TransitZone, string> = {
  sameCity: "Same city, about 1 day",
  domestic: "Within Sri Lanka, about 2 days",
  international: "International, about 5 days",
  unknown: "Within Sri Lanka, about 2 days",
};

function normaliseCity(value: string | null): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Works out the route between two members from their saved addresses. Only the zone and timing are
 * returned. The cities are compared on the server and never sent to the browser.
 */
export async function transitBetween(senderId: string, recipientId: string): Promise<TransitQuote> {
  const sql = getSql();
  const rows = (await sql`
    SELECT a.user_id, a.city, a.is_domestic
    FROM member_addresses a
    WHERE a.user_id IN (${senderId}::uuid, ${recipientId}::uuid)
  `) as { user_id: string; city: string | null; is_domestic: boolean }[];

  const sender = rows.find((row) => row.user_id === senderId);
  const recipient = rows.find((row) => row.user_id === recipientId);

  let zone: TransitZone;
  if (!sender || !recipient) {
    zone = "unknown";
  } else if (!sender.is_domestic || !recipient.is_domestic) {
    zone = "international";
  } else if (normaliseCity(sender.city) !== "" && normaliseCity(sender.city) === normaliseCity(recipient.city)) {
    zone = "sameCity";
  } else {
    zone = "domestic";
  }

  return { zone, hours: TRANSIT_HOURS[zone], label: LABELS[zone] };
}