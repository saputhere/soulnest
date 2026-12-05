import type { Signature } from "@/lib/signature/signatureRules";

/** Hours a letter spends on its way when the sender doesn't choose a time. */
export const DELIVERY_DELAY_HOURS = 24;
export const MAX_LETTER_LENGTH = 2000;
/** A sender may have this many letters on the way to one pen pal at once. */
export const MAX_LETTERS_IN_TRANSIT = 3;

export const STATIONERY_IDS = [
  "cream",
  "mint",
  "blush",
  "sky",
  "lilac",
  "butter",
  "sage",
  "peach",
  "midnight",
  "starry",
] as const;

export type Stationery = (typeof STATIONERY_IDS)[number];

export interface Paper {
  readonly label: string;
  readonly paper: string;
  readonly ink: string;
  readonly rule: string;
  /** null means available to every member. */
  readonly earn: null | {
    readonly metric: "publicLetters" | "lateNightLetters";
    readonly threshold: number;
    readonly hint: string;
  };
}

export const STATIONERY: Record<Stationery, Paper> = {
  cream: { label: "Cream", paper: "#fff8ef", ink: "#3b1f3a", rule: "#f0dcc8", earn: null },
  mint: { label: "Mint", paper: "#e9fbf3", ink: "#23403a", rule: "#bfe9d6", earn: null },
  blush: { label: "Blush", paper: "#ffeef4", ink: "#4a2440", rule: "#f5c9da", earn: null },
  sky: { label: "Sky", paper: "#eaf5ff", ink: "#22394f", rule: "#bddcf5", earn: null },
  lilac: { label: "Lilac", paper: "#f2ecff", ink: "#33245a", rule: "#d7c8f5", earn: null },
  butter: { label: "Butter", paper: "#fff8d8", ink: "#4a3d12", rule: "#eee0a0", earn: null },
  sage: { label: "Sage", paper: "#eef4e8", ink: "#2c3a25", rule: "#cfdcc2", earn: null },
  peach: { label: "Peach", paper: "#fff0e6", ink: "#4a2e22", rule: "#f6d2bd", earn: null },
  midnight: {
    label: "Midnight",
    paper: "#23214a",
    ink: "#f3ecff",
    rule: "#3d3a72",
    earn: { metric: "lateNightLetters", threshold: 3, hint: "Write 3 letters after midnight" },
  },
  starry: {
    label: "Starry",
    paper: "#eef0ff",
    ink: "#262a5c",
    rule: "#c9cdf5",
    earn: { metric: "publicLetters", threshold: 3, hint: "Write 3 public letters" },
  },
};

export const DEFAULT_PAPER_IDS: readonly Stationery[] = STATIONERY_IDS.filter((id) => STATIONERY[id].earn === null);

/** One letter as the viewer may see it. Undelivered letters from a pen pal have no body or signature. */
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
  readonly signature: Signature | null;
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