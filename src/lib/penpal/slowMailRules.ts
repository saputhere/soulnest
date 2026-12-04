/** Hours a letter spends on its way. Change this one value to speed up or slow down delivery. */
export const DELIVERY_DELAY_HOURS = 24;
export const MAX_LETTER_LENGTH = 2000;

export const STATIONERY_IDS = ["cream", "mint", "blush", "sky", "lilac", "butter"] as const;
export type Stationery = (typeof STATIONERY_IDS)[number];

export const STATIONERY: Record<Stationery, { label: string; paper: string; ink: string; rule: string }> = {
  cream: { label: "Cream", paper: "#fff8ef", ink: "#3b1f3a", rule: "#f0dcc8" },
  mint: { label: "Mint", paper: "#e9fbf3", ink: "#23403a", rule: "#bfe9d6" },
  blush: { label: "Blush", paper: "#ffeef4", ink: "#4a2440", rule: "#f5c9da" },
  sky: { label: "Sky", paper: "#eaf5ff", ink: "#22394f", rule: "#bddcf5" },
  lilac: { label: "Lilac", paper: "#f2ecff", ink: "#33245a", rule: "#d7c8f5" },
  butter: { label: "Butter", paper: "#fff8d8", ink: "#4a3d12", rule: "#eee0a0" },
};

/** One letter as the viewer may see it. Undelivered letters from a pen pal have no body. */
export interface Letter {
  readonly id: string;
  readonly mine: boolean;
  readonly delivered: boolean;
  readonly sentAt: string;
  readonly deliverAt: string;
  readonly readAt: string | null;
  readonly stationery: Stationery;
  readonly stampId: string;
  readonly body: string | null;
  readonly imageData: string | null;
}

/** Date and time in Sri Lanka time, the same on the server and in the browser. */
export function arrivalLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}