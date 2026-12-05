import type { CountryCode } from "./penProfileRules";

export type GeoResult = { ok: true; lat: number; lng: number } | { ok: false; message: string };

const LOOKUP_URL = "https://secure.geonames.org/postalCodeLookupJSON";
const TIMEOUT_MS = 5000;

/** Finds the coordinates for a postal code. The result is saved with the profile, so this runs only on save. */
export async function lookupPostalCode(country: CountryCode, postalCode: string): Promise<GeoResult> {
  const username = process.env.GEONAMES_USERNAME;
  if (!username) return { ok: false, message: "Postal code lookup isn't set up yet. Please contact SoulNest." };

  const url = new URL(LOOKUP_URL);
  url.searchParams.set("postalcode", postalCode);
  url.searchParams.set("country", country);
  url.searchParams.set("maxRows", "1");
  url.searchParams.set("username", username);

  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return { ok: false, message: "Postal code lookup is unavailable. Please try again shortly." };

    const data = (await response.json()) as { postalcodes?: { lat: number | string; lng: number | string }[] };
    const hit = data.postalcodes?.[0];
    if (!hit) return { ok: false, message: "We couldn't find that postal code for the country you chose." };

    const lat = Number(hit.lat);
    const lng = Number(hit.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { ok: false, message: "We couldn't read the location for that postal code." };
    }
    return { ok: true, lat, lng };
  } catch {
    return { ok: false, message: "Postal code lookup is unavailable. Please try again shortly." };
  }
}