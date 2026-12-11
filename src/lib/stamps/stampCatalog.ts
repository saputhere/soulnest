export type Rarity = "common" | "rare" | "epic" | "legendary";

export type EarnMetric =
  | "publicLetters"
  | "lettersSent"
  | "privateLetters"
  | "totalWords"
  | "repliesReceived"
  | "streakDays"
  | "starsReceived"
  | "lateNightLetters"
  | "strangersRead"
  | "capsulesOpened"
  | "savedLetters"
  | "accountAgeDays";

export interface Stamp {
  readonly id: string;
  readonly label: string;
  readonly color: string;
  /** Main glyph, 24x24 viewBox. Rendered with fill-rule="evenodd" so holes are cut out. */
  readonly path: string;
  /** Optional fine-line detail drawn on top in dark ink. */
  readonly detail?: string;
  readonly rarity: Rarity;
  readonly earn: { readonly metric: EarnMetric; readonly threshold: number; readonly hint: string };
}

export type StampId = string;

export const STAMPS: readonly Stamp[] = [
  {
    id: "crown",
    label: "Crown",
    color: "#ffd98a",
    rarity: "legendary",
    path: "M3 18h18v2H3z M3.5 16.5L2 7l5.2 4.3L12 4l4.8 7.3L22 7l-1.5 9.5z M12 12.1a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8z M7 13a1 1 0 1 0 0 2a1 1 0 1 0 0-2z M17 13a1 1 0 1 0 0 2a1 1 0 1 0 0-2z",
    earn: { metric: "publicLetters", threshold: 5, hint: "Write 5 public letters" },
  },
  {
    id: "first-letter",
    label: "First Letter",
    color: "#9fd8ff",
    rarity: "common",
    path: "M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
    detail: "M2.5 6.5L12 13.5l9.5-7",
    earn: { metric: "lettersSent", threshold: 1, hint: "Send your first letter" },
  },
  {
    id: "wordsmith",
    label: "Wordsmith",
    color: "#c5b3ff",
    rarity: "rare",
    path: "M20 3c-8 0-14 5-15 13l-2 5 1.2.4 2.3-3.2C14 18.5 19 12 20 3z",
    detail: "M5.5 19.5L14 11M9 15l-0.5-4M12 12.5l-0.5-3.5",
    earn: { metric: "totalWords", threshold: 5000, hint: "Write 5,000 words" },
  },
  {
    id: "warm-heart",
    label: "Warm Heart",
    color: "#ff9fb5",
    rarity: "rare",
    path: "M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z",
    detail: "M7 10a2.6 2.6 0 0 1 2.2-2.4",
    earn: { metric: "repliesReceived", threshold: 10, hint: "Receive 10 replies" },
  },
  {
    id: "ember",
    label: "Ember",
    color: "#ffb27a",
    rarity: "rare",
    path: "M12 2c1 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 1.5.6 2.5 1.5 3C10.5 8.5 11 5 12 2z",
    detail: "M12 18a2.2 2.2 0 0 1-2.2-2.2c0-1.2 1.2-2 2.2-3.3 1 1.3 2.2 2.1 2.2 3.3A2.2 2.2 0 0 1 12 18z",
    earn: { metric: "streakDays", threshold: 7, hint: "Keep a 7-day streak" },
  },
  {
    id: "starlit",
    label: "Starlit",
    color: "#ffe27a",
    rarity: "epic",
    path: "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z",
    detail: "M12 7.5l1.2 2.5 2.7.4-2 1.9.5 2.7L12 13.7",
    earn: { metric: "starsReceived", threshold: 50, hint: "Collect 50 stars" },
  },
  {
    id: "night-owl",
    label: "Night Owl",
    color: "#b9c4ff",
    rarity: "rare",
    path: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
    detail: "M17 3v4M15 5h4M20.5 8.5v2M19.5 9.5h2",
    earn: { metric: "lateNightLetters", threshold: 5, hint: "Write 5 letters after midnight" },
  },
  {
    id: "wanderer",
    label: "Wanderer",
    color: "#8fe3c7",
    rarity: "rare",
    path: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z M12 3.8a8.2 8.2 0 1 1 0 16.4a8.2 8.2 0 1 1 0-16.4z M16.5 7.5l-2.2 6.8-6.8 2.2 2.2-6.8z",
    detail: "M12 4.5v1.5M12 18v1.5M4.5 12H6M18 12h1.5",
    earn: { metric: "strangersRead", threshold: 20, hint: "Read 20 letters from strangers" },
  },
  {
    id: "keeper",
    label: "Keeper",
    color: "#f2c66d",
    rarity: "common",
    path: "M6 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M6 10.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z M9.9 11h12v2h-12z M18 13h2v3h-2z M21 13h1v2h-1z",
    earn: { metric: "privateLetters", threshold: 3, hint: "Send 3 private letters" },
  },
  {
    id: "patience",
    label: "Patience",
    color: "#e5c89a",
    rarity: "epic",
    path: "M6 2h12v2c0 3-3 5-4.5 8 1.5 3 4.5 5 4.5 8v2H6v-2c0-3 3-5 4.5-8C9 9 6 7 6 4z",
    detail: "M9 5h6M10 19h4M12 13v3",
    earn: { metric: "capsulesOpened", threshold: 1, hint: "Open a 30-day time capsule (coming soon)" },
  },
  {
    id: "archivist",
    label: "Archivist",
    color: "#ff9f8f",
    rarity: "common",
    path: "M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z",
    detail: "M12 6l1.1 2.2 2.4.3-1.7 1.7.4 2.4L12 11.4l-2.2 1.2.4-2.4-1.7-1.7 2.4-.3z",
    earn: { metric: "savedLetters", threshold: 25, hint: "Save 25 letters (coming soon)" },
  },
  {
    id: "seedling",
    label: "Seedling",
    color: "#a8e6a1",
    rarity: "common",
    path: "M12 12c0-4-3-7-8-7 0 4 3 7 8 7z M12 15c0-3.2 2.6-5.5 7-5.5 0 3.6-2.6 5.7-7 5.5z",
    detail: "M12 22V11M9 22h6",
    earn: { metric: "accountAgeDays", threshold: 7, hint: "Be a member for 7 days" },
  },
  {
    id: "lotus",
    label: "Lotus",
    color: "#ffc2d9",
    rarity: "rare",
    path: "M12 3c2.5 4 3 7 0 10-3-3-2.5-6 0-10z M5 8c2 1 3 4 3 6-3-1-4.5-3-3-6z M19 8c-2 1-3 4-3 6 3-1 4.5-3 3-6z M3 17h18v2H3z",
    detail: "M12 13v7M8.5 20h7",
    earn: { metric: "streakDays", threshold: 14, hint: "Keep a 14-day streak" },
  },
  {
    id: "galle-light",
    label: "Galle Light",
    color: "#ffe6a8",
    rarity: "epic",
    path: "M9 9h6l1 12H8z M11 11h2v2h-2z M9 4h6v5H9z M11 1.5h2V4h-2z",
    detail: "M4 5l3 1.5M20 5l-3 1.5M3.5 11H6M20.5 11H18",
    earn: { metric: "lettersSent", threshold: 25, hint: "Send 25 letters" },
  },
  {
    id: "ceylon-tea",
    label: "Ceylon Tea",
    color: "#b8e0c0",
    rarity: "common",
    path: "M4 10h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z M17 11h1.5a3 3 0 0 1 0 6H17v-2h1.5a1 1 0 0 0 0-2H17z M2 21h19v1.5H2z",
    detail: "M8 3c0 1.5 1.5 1.5 1.5 3M12.5 2c0 1.5 1.5 1.5 1.5 3",
    earn: { metric: "repliesReceived", threshold: 5, hint: "Receive 5 replies" },
  },
];

export const STAMP_IDS: readonly string[] = STAMPS.map((stamp) => stamp.id);

/** Available to every member from the start. Everything else must be earned. */
export const DEFAULT_STAMP_IDS: readonly string[] = ["first-letter", "keeper", "seedling", "archivist"];

export function findStamp(id: string): Stamp | undefined {
  return STAMPS.find((stamp) => stamp.id === id);
}

/** Returns the stamp, or First Letter if the ID is retired or unknown. */
export function stampOrFallback(id: string): Stamp {
  return findStamp(id) ?? findStamp("first-letter") ?? STAMPS[0];
}

export function isStampId(value: string): boolean {
  return STAMP_IDS.includes(value);
}