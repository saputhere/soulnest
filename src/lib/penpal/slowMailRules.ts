import type { Signature } from "@/lib/signature/signatureRules";

/** Hours a letter spends on its way when the sender doesn't choose a time. */
export const DELIVERY_DELAY_HOURS = 24;
export const MAX_LETTER_LENGTH = 2000;
/** A sender may have this many letters on the way to one pen pal at once. */
export const MAX_LETTERS_IN_TRANSIT = 3;

export const LINE_STYLES = ["solid", "dashed", "dotted", "double", "grid"] as const;
export type LineStyle = (typeof LINE_STYLES)[number];

export const TEXTURES = ["plain", "linen", "kraft", "parchment"] as const;
export type Texture = (typeof TEXTURES)[number];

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
  "dashed",
  "dotted",
  "double-rule",
  "graph",
  "linen",
  "kraft",
  "parchment",
] as const;

export type Stationery = (typeof STATIONERY_IDS)[number];

/** Activity metrics a paper can be unlocked by. */
export type PaperMetric = "publicLetters" | "lateNightLetters" | "lettersSent";

export interface Paper {
  readonly label: string;
  readonly paper: string;
  readonly ink: string;
  readonly rule: string;
  readonly lines: LineStyle;
  readonly texture: Texture;
  /** True when an active membership unlocks this paper. Admins always have access. */
  readonly member: boolean;
  /** When set, writing enough letters unlocks this paper. Papers with both member and earn accept either. */
  readonly earn: null | {
    readonly metric: PaperMetric;
    readonly threshold: number;
    readonly hint: string;
  };
}

export const STATIONERY: Record<Stationery, Paper> = {
  cream: { label: "Cream", paper: "#fff8ef", ink: "#3b1f3a", rule: "#f0dcc8", lines: "solid", texture: "plain", member: false, earn: null },
  mint: { label: "Mint", paper: "#e9fbf3", ink: "#23403a", rule: "#bfe9d6", lines: "solid", texture: "plain", member: false, earn: null },
  blush: { label: "Blush", paper: "#ffeef4", ink: "#4a2440", rule: "#f5c9da", lines: "solid", texture: "plain", member: false, earn: null },
  sky: { label: "Sky", paper: "#eaf5ff", ink: "#22394f", rule: "#bddcf5", lines: "solid", texture: "plain", member: false, earn: null },
  lilac: { label: "Lilac", paper: "#f2ecff", ink: "#33245a", rule: "#d7c8f5", lines: "solid", texture: "plain", member: false, earn: null },
  butter: { label: "Butter", paper: "#fff8d8", ink: "#4a3d12", rule: "#eee0a0", lines: "solid", texture: "plain", member: false, earn: null },
  sage: { label: "Sage", paper: "#eef4e8", ink: "#2c3a25", rule: "#cfdcc2", lines: "solid", texture: "plain", member: false, earn: null },
  peach: { label: "Peach", paper: "#fff0e6", ink: "#4a2e22", rule: "#f6d2bd", lines: "solid", texture: "plain", member: false, earn: null },
  midnight: {
    label: "Midnight",
    paper: "#23214a",
    ink: "#f3ecff",
    rule: "#3d3a72",
    lines: "solid",
    texture: "plain",
    member: false,
    earn: { metric: "lateNightLetters", threshold: 3, hint: "Write 3 letters after midnight" },
  },
  starry: {
    label: "Starry",
    paper: "#eef0ff",
    ink: "#262a5c",
    rule: "#c9cdf5",
    lines: "solid",
    texture: "plain",
    member: false,
    earn: { metric: "publicLetters", threshold: 3, hint: "Write 3 public letters" },
  },
  dashed: { label: "Dashed", paper: "#fff8ef", ink: "#3b1f3a", rule: "#d9b99b", lines: "dashed", texture: "plain", member: true, earn: null },
  dotted: { label: "Dotted", paper: "#f6fbff", ink: "#22394f", rule: "#9fc4e0", lines: "dotted", texture: "plain", member: true, earn: null },
  "double-rule": { label: "Double rule", paper: "#fffdf5", ink: "#3b2a18", rule: "#c9a77a", lines: "double", texture: "plain", member: true, earn: null },
  graph: { label: "Graph", paper: "#f5fff9", ink: "#23403a", rule: "#a9d8c2", lines: "grid", texture: "plain", member: true, earn: null },
  linen: {
    label: "Linen",
    paper: "#f7f1e4",
    ink: "#3b2f22",
    rule: "#d8c7a6",
    lines: "solid",
    texture: "linen",
    member: true,
    earn: { metric: "lettersSent", threshold: 10, hint: "Send 10 letters" },
  },
  kraft: { label: "Kraft", paper: "#d9b48a", ink: "#3a2412", rule: "#b98f5c", lines: "solid", texture: "kraft", member: true, earn: null },
  parchment: {
    label: "Parchment",
    paper: "#f3e3bf",
    ink: "#4a3018",
    rule: "#d2b07a",
    lines: "solid",
    texture: "parchment",
    member: true,
    earn: { metric: "publicLetters", threshold: 5, hint: "Write 5 public letters" },
  },
};

/** Papers every signed-in member can use without a membership or any activity. */
export const DEFAULT_PAPER_IDS: readonly Stationery[] = STATIONERY_IDS.filter(
  (id) => STATIONERY[id].earn === null && !STATIONERY[id].member,
);

/** Tooltip text for a locked paper, telling the member how to unlock it. */
export function paperHint(id: Stationery): string {
  const paper = STATIONERY[id];
  if (paper.member && paper.earn) return `${paper.earn.hint}, or become a member`;
  if (paper.member) return "Members only";
  return paper.earn?.hint ?? "";
}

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