import { z } from "zod";

export const COUNTRIES = [
  { code: "LK", name: "Sri Lanka", postal: /^\d{5}$/, hint: "5 digits, for example 10250" },
  { code: "AU", name: "Australia", postal: /^\d{4}$/, hint: "4 digits, for example 2000" },
  { code: "US", name: "United States", postal: /^\d{5}(-\d{4})?$/, hint: "ZIP code, for example 94103" },
  { code: "GB", name: "United Kingdom", postal: /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/, hint: "Postcode, for example SW1A 1AA" },
  { code: "CA", name: "Canada", postal: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/, hint: "Postal code, for example M5V 3L9" },
  { code: "NZ", name: "New Zealand", postal: /^\d{4}$/, hint: "4 digits, for example 1010" },
  { code: "SG", name: "Singapore", postal: /^\d{6}$/, hint: "6 digits" },
  { code: "IN", name: "India", postal: /^\d{6}$/, hint: "6 digits, for example 400001" },
  { code: "MY", name: "Malaysia", postal: /^\d{5}$/, hint: "5 digits, for example 50450" },
  { code: "DE", name: "Germany", postal: /^\d{5}$/, hint: "5 digits, for example 10115" },
] as const;

export type CountryCode = (typeof COUNTRIES)[number]["code"];
const COUNTRY_CODES = COUNTRIES.map((country) => country.code) as [CountryCode, ...CountryCode[]];

export const penProfileSchema = z
  .object({
    country: z.enum(COUNTRY_CODES),
    postalCode: z.string().trim().min(3, "Enter your postal or ZIP code.").max(12),
    city: z.string().trim().min(1, "Enter your city or town.").max(80),
    line1: z.string().trim().min(1, "Enter your home address.").max(120),
    line2: z.string().trim().max(120).default(""),
    phone: z.string().trim().max(25).default(""),
    showAddress: z.boolean().default(false),
    showPhone: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    const country = COUNTRIES.find((item) => item.code === value.country);
    if (country && !country.postal.test(value.postalCode.toUpperCase())) {
      ctx.addIssue({
        code: "custom",
        path: ["postalCode"],
        message: `${country.name} postal codes look like this: ${country.hint.toLowerCase()}.`,
      });
    }
    if (value.phone && !/^\+?[\d\s()-]{6,25}$/.test(value.phone)) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a valid phone number." });
    }
  });

export type PenProfileInput = z.infer<typeof penProfileSchema>;

export function normalisePostal(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, " ");
}

const EARTH_RADIUS_KM = 6371;
/** Estimated distance covered per transit day. Adjust to match your real postal timings. */
const KM_PER_DAY = 1500;
/** Extra days added when the letter crosses a border. */
const INTERNATIONAL_EXTRA_DAYS = 3;
const MAX_TRANSIT_DAYS = 21;

/** Straight-line (great-circle) distance between two points, in kilometres. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimated transit time in hours for a route. Always at least one day. */
export function transitHours(km: number, sameCountry: boolean): number {
  // Short local routes: 30 minutes for up to 10 km.
  if (sameCountry && km <= 10) return 5;

  const days = Math.max(1, Math.ceil(km / KM_PER_DAY)) + (sameCountry ? 0 : INTERNATIONAL_EXTRA_DAYS);
  return Math.min(MAX_TRANSIT_DAYS, days) * 24;
}