import { getSql } from "@/lib/db";
import { distanceKm, transitHours } from "./penProfileRules";

/** Speed Post is shown in the UI as coming soon. Flip this once the premium service is live. */
export const SPEED_POST_AVAILABLE = false;

export interface TransitQuote {
  /** False when either member has no pen pal profile, so no route can be worked out. */
  readonly ready: boolean;
  readonly hours: number;
  readonly km: number | null;
  readonly arrivalAt: string | null;
  /** Short line for the sender, for example "Arrives about 12 Dec, 09:30 (SL time) · 7,800 km". */
  readonly label: string;
}

const NOT_READY: TransitQuote = {
  ready: false,
  hours: 0,
  km: null,
  arrivalAt: null,
  label: "Add a postal code to your pen pal profile to see the arrival time.",
};

/**
 * Works out the route between two pen pals from their saved postal-code coordinates.
 * Only the distance, timing, and estimated arrival are returned. Addresses never reach the browser.
 */
export async function transitBetween(senderId: string, recipientId: string): Promise<TransitQuote> {
  const sql = getSql();
  const rows = (await sql`
    SELECT user_id, country, lat, lng
    FROM pen_pal_profiles
    WHERE user_id IN (${senderId}::uuid, ${recipientId}::uuid)
  `) as { user_id: string; country: string; lat: number | string; lng: number | string }[];

  const sender = rows.find((row) => row.user_id === senderId);
  const recipient = rows.find((row) => row.user_id === recipientId);
  if (!sender || !recipient) return NOT_READY;

  const from = { lat: Number(sender.lat), lng: Number(sender.lng) };
  const to = { lat: Number(recipient.lat), lng: Number(recipient.lng) };
  const km = Math.round(distanceKm(from, to));
  const hours = transitHours(km, sender.country === recipient.country);

  const arrival = new Date(Date.now() + hours * 60 * 60 * 1000);
  const when = arrival.toLocaleString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const shortRoute = hours <= 2;
  const timing = shortRoute ? "about 2 hours" : `about ${when} (SL time)`;
  return {
    ready: true,
    hours,
    km,
    arrivalAt: arrival.toISOString(),
    label: `Arrives ${timing} · ${km.toLocaleString("en-GB")} km`,
  };
}