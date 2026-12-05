/**
 * Look of the office for each time of day. Hours are the viewer's own device time,
 * so the room follows their time zone. Edit STARTS to change when each look begins.
 */
export const PERIOD_ORDER = ["morning", "day", "evening", "night"] as const;
export type Period = (typeof PERIOD_ORDER)[number];

/** Hour (0 to 23, local time) at which each look begins. Keep the list in ascending order. */
const STARTS: readonly { period: Period; fromHour: number }[] = [
  { period: "morning", fromHour: 5 },
  { period: "day", fromHour: 11 },
  { period: "evening", fromHour: 17 },
  { period: "night", fromHour: 20 },
];

export const FADE = "1500ms ease";

export interface RoomTheme {
  readonly sky: string;
  readonly starsOpacity: number;
  readonly hills: string;
  readonly body: { left: string; top: string; size: string; color: string; glow: string };
  readonly wallOverlay: string;
  readonly floorLight: string;
  readonly lampShade: string;
  readonly lampShadow: string;
  readonly bulb: string;
  readonly vignette: number;
}

export const THEMES: Record<Period, RoomTheme> = {
  morning: {
    sky: "linear-gradient(180deg, #f7b8a0 0%, #ffd9b8 55%, #fff0d6 100%)",
    starsOpacity: 0,
    hills: "#7a5f8f",
    body: { left: "18%", top: "58%", size: "3rem", color: "#ffd98a", glow: "0 0 30px 8px rgba(255,217,138,0.55)" },
    wallOverlay: "rgba(255,190,140,0.08)",
    floorLight: "rgba(255,200,140,0.14)",
    lampShade: "#e9b47a",
    lampShadow: "0 6px 14px rgba(0,0,0,0.25)",
    bulb: "#fff3c4",
    vignette: 0.35,
  },
  day: {
    sky: "linear-gradient(180deg, #6fb8f5 0%, #bfe3ff 100%)",
    starsOpacity: 0,
    hills: "#6fa893",
    body: { left: "66%", top: "14%", size: "3.5rem", color: "#fff3b8", glow: "0 0 36px 10px rgba(255,243,184,0.6)" },
    wallOverlay: "rgba(180,220,255,0.05)",
    floorLight: "rgba(255,255,220,0.12)",
    lampShade: "#f0c48a",
    lampShadow: "0 6px 14px rgba(0,0,0,0.2)",
    bulb: "#fff7d6",
    vignette: 0.2,
  },
  evening: {
    sky: "linear-gradient(180deg, #3b2a63 0%, #8a4a7a 55%, #f59a72 100%)",
    starsOpacity: 0.35,
    hills: "#3a2656",
    body: { left: "74%", top: "56%", size: "4rem", color: "#ffb27a", glow: "0 0 40px 12px rgba(255,160,110,0.5)" },
    wallOverlay: "rgba(255,130,90,0.1)",
    floorLight: "rgba(255,150,100,0.14)",
    lampShade: "#d9925e",
    lampShadow: "0 8px 18px rgba(0,0,0,0.3)",
    bulb: "#ffe2b0",
    vignette: 0.55,
  },
  night: {
    sky: "linear-gradient(180deg, #07061a 0%, #1a1446 100%)",
    starsOpacity: 1,
    hills: "#120c2a",
    body: { left: "70%", top: "16%", size: "3rem", color: "#f3ecff", glow: "0 0 22px 4px rgba(243,236,255,0.45)" },
    wallOverlay: "rgba(5,3,20,0.35)",
    floorLight: "rgba(255,217,138,0.06)",
    lampShade: "#ffd29a",
    lampShadow: "0 8px 18px rgba(0,0,0,0.35)",
    bulb: "#fff3c4",
    vignette: 0.9,
  },
};

/** The look for a local hour. Hours before the first start belong to the night look. */
export function periodForHour(hour: number): Period {
  let current: Period = "night";
  for (const { period, fromHour } of STARTS) {
    if (hour >= fromHour) current = period;
  }
  return current;
}