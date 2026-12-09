/** Membership tiers. Patreon amounts must match these in cents. Free needs no payment. */
export type TierId = "free" | "seed" | "heart" | "keepsake";

export interface Tier {
  readonly id: TierId;
  readonly name: string;
  readonly priceUsd: number;
  /** The smallest Patreon pledge, in cents, that qualifies for this tier. */
  readonly minCents: number;
  readonly summary: string;
  readonly includes: readonly string[];
}

const TIER_ORDER: readonly TierId[] = ["free", "seed", "heart", "keepsake"];

export const TIERS: readonly Tier[] = [
  {
    id: "free",
    name: "Free",
    priceUsd: 0,
    minCents: 0,
    summary: "Create an account and start writing, playing, and connecting.",
    includes: [
      "Pen pal letters, with 3 letters a day",
      "3 pen pal requests and 3 follows a day",
      "Community, play area, and public letters",
      "Default papers and stamps",
    ],
  },
  {
    id: "seed",
    name: "Seed",
    priceUsd: 6,
    minCents: 600,
    summary: "Digital membership for writing, community, and play.",
    includes: [
      "Pen pal letters with no daily limits",
      "Community, play area, and public letters",
      "Papers and stamps unlocked through activity",
      "A bookmark set each quarter",
    ],
  },
  {
    id: "heart",
    name: "Heart",
    priceUsd: 19,
    minCents: 1900,
    summary: "Everything in Seed, plus the monthly handmade box.",
    includes: [
      "Everything in Seed",
      "A welcome kit in your first box",
      "Monthly handmade box with a Lomo card set, a bookmark, and a greeting or birthday card",
      "Membership papers: dashed, dotted, double rule, graph, and kraft",
    ],
  },
  {
    id: "keepsake",
    name: "Keepsake",
    priceUsd: 29,
    minCents: 2900,
    summary: "The fullest membership, with a larger box and extra keepsakes.",
    includes: [
      "Everything in Heart",
      "A welcome kit in your first box",
      "A larger monthly box",
      "A Polaroid-style print pack each month",
      "One customised postcard each quarter",
      "Early access to new papers and stamps",
    ],
  },
];

/** The tier a Patreon pledge qualifies for. Anything below the lowest paid amount is Free. */
export function tierForCents(cents: number): TierId {
  const match = [...TIERS].sort((a, b) => b.minCents - a.minCents).find((tier) => cents >= tier.minCents);
  return match?.id ?? "free";
}

/** True when a member's tier is at least the required tier. */
export function hasTier(current: TierId | null, required: TierId): boolean {
  if (!current) return false;
  return TIER_ORDER.indexOf(current) >= TIER_ORDER.indexOf(required);
}

export const CONTACT = {
  email: "soulnestlife@gmail.com",
  /** International format, digits only, no plus sign. */
  whatsappNumber: "94778375505",
} as const;

export function whatsappLink(message: string): string {
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function emailLink(subject: string, body: string): string {
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}