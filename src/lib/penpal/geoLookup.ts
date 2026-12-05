import type { CountryCode } from "./penProfileRules";

export type GeoResult = { ok: true; lat: number; lng: number } | { ok: false; message: string };

const LOOKUP_URL = "https://secure.geonames.org/postalCodeLookupJSON";
const TIMEOUT_MS = 10000;
const UNAVAILABLE = "Postal code lookup is unavailable right now. Please try again shortly.";

interface GeoNamesBody {
  readonly postalcodes?: { readonly lat: number | string; readonly lng: number | string }[];
  /** GeoNames sends this only when a request fails, even though the HTTP status is 200. */
  readonly status?: { readonly message?: string; readonly value?: number };
}

/**
 * Finds the coordinates for a postal code. Runs only when a profile is saved, and the result is stored.
 * Failures are logged on the server with the reason, and the member sees a short message.
 */
export async function lookupPostalCode(country: CountryCode, postalCode: string): Promise<GeoResult> {
  const username = process.env.GEONAMES_USERNAME?.trim();
  if (!username) {
    console.error("[geonames] GEONAMES_USERNAME is not set");
    return { ok: false, message: "Postal code lookup isn't set up yet. Please contact SoulNest." };
  }

  const url = new URL(LOOKUP_URL);
  url.searchParams.set("postalcode", postalCode);
  url.searchParams.set("country", country);
  url.searchParams.set("maxRows", "1");
  url.searchParams.set("username", username);

  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    console.error("[geonames] request failed:", error instanceof Error ? error.name : "unknown error");
    return { ok: false, message: UNAVAILABLE };
  }

  const raw = await response.text();
  let data: GeoNamesBody;
  try {
    data = JSON.parse(raw) as GeoNamesBody;
  } catch {
    console.error("[geonames] non-JSON response, HTTP", response.status, raw.slice(0, 200));
    return { ok: false, message: UNAVAILABLE };
  }

  if (!response.ok || data.status) {
    console.error(
      "[geonames] service error, HTTP",
      response.status,
      "code",
      data.status?.value,
      "-",
      data.status?.message,
    );
    return { ok: false, message: UNAVAILABLE };
  }

  const hit = data.postalcodes?.[0];
  if (!hit) {
    return { ok: false, message: "We couldn't find that postal code for the country you chose." };
  }

  const lat = Number(hit.lat);
  const lng = Number(hit.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    console.error("[geonames] unreadable coordinates for", country, postalCode);
    return { ok: false, message: "We couldn't read the location for that postal code." };
  }

  return { ok: true, lat, lng };
}