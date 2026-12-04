export const STAMP_IDS = [
  "moon", "star", "flower", "leaf", "cloud",
  "heart", "crown", "sprout", "rainbow", "key",
] as const;

export type StampId = (typeof STAMP_IDS)[number];
export type EarnMetric = "publicLetters" | "penLetters" | "penPals" | "games";

export interface StampDef {
  readonly id: StampId;
  readonly label: string;
  readonly color: string;
  readonly path: string;
  /** null means the stamp is a default, available to every member. */
  readonly earn: null | { readonly metric: EarnMetric; readonly threshold: number; readonly hint: string };
}

export const STAMPS: readonly StampDef[] = [
  { id: "moon", label: "Moon", color: "#b9a2f5", path: "M14 2a10 10 0 1 0 8 16 8 8 0 1 1-8-16z", earn: null },
  {
    id: "star",
    label: "Star",
    color: "#ffd98a",
    path: "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z",
    earn: null,
  },
  {
    id: "flower",
    label: "Flower",
    color: "#ffb8d6",
    path: "M12 2a4 4 0 0 1 4 4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1-4-4 4 4 0 0 1 4-4 4 4 0 0 1 4-4z",
    earn: null,
  },
  { id: "leaf", label: "Leaf", color: "#b5f5da", path: "M4 20C4 10 10 4 20 4c0 10-6 16-16 16zM4 20l8-8", earn: null },
  {
    id: "cloud",
    label: "Cloud",
    color: "#cfeaff",
    path: "M6 17h11a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 6 17z",
    earn: null,
  },
  {
    id: "heart",
    label: "Heart",
    color: "#ff9e8a",
    path: "M12 20s-7-4.4-7-10a3.8 3.8 0 0 1 7-2 3.8 3.8 0 0 1 7 2c0 5.6-7 10-7 10z",
    earn: { metric: "publicLetters", threshold: 1, hint: "Write your first public letter" },
  },
  {
    id: "crown",
    label: "Crown",
    color: "#ffd98a",
    path: "M4 17h16l1-9-5 4-4-6-4 6-5-4z",
    earn: { metric: "publicLetters", threshold: 5, hint: "Write 5 public letters" },
  },
  {
    id: "sprout",
    label: "Sprout",
    color: "#8fe3c0",
    path: "M12 21v-8M12 13C12 9 9 7 5 7c0 4 3 6 7 6zM12 15c0-3 2-5 6-5 0 3-2 5-6 5z",
    earn: { metric: "games", threshold: 5, hint: "Play 5 games" },
  },
  {
    id: "rainbow",
    label: "Rainbow",
    color: "#e3d7ff",
    path: "M3 18a9 9 0 0 1 18 0h-2a7 7 0 0 0-14 0zM7 18a5 5 0 0 1 10 0h-2a3 3 0 0 0-6 0z",
    earn: { metric: "penPals", threshold: 3, hint: "Connect with 3 pen pals" },
  },
  {
    id: "key",
    label: "Key",
    color: "#fff3b8",
    path: "M7 12a4 4 0 1 1 3.9 4H21v-2h-2v-2h-2v2h-2v-2h-3.1A4 4 0 0 1 7 12z",
    earn: { metric: "penLetters", threshold: 10, hint: "Send 10 pen pal letters" },
  },
];

export const DEFAULT_STAMP_IDS: readonly StampId[] = STAMPS.filter((stamp) => stamp.earn === null).map(
  (stamp) => stamp.id,
);

export function findStamp(id: string): StampDef | undefined {
  return STAMPS.find((stamp) => stamp.id === id);
}

export function isStampId(value: string): value is StampId {
  return (STAMP_IDS as readonly string[]).includes(value);
}