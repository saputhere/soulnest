import { FONT_IDS, type FontId } from "./letterMarkup";
import { STATIONERY_IDS, type Stationery } from "./slowMailRules";

const PREFIX = "soulnest-letter-draft";
const MAX_BODY = 200_000;

export interface LetterDraft {
  readonly savedAt: string;
  /** The letter text as stored by the editor, without the header. */
  readonly body: string;
  readonly greeting: string;
  readonly closing: string;
  readonly stationery: Stationery;
  readonly stampId: string;
  readonly font: FontId;
  readonly size: number;
  readonly timing: "default" | "scheduled";
  readonly date: string;
  readonly time: string;
}

/** One draft per recipient. Public letters have their own draft. Stored only in this browser. */
export function draftKey(mode: "private" | "public", partnerId?: string): string {
  return `${PREFIX}:${mode}:${partnerId ?? "public"}`;
}

export function loadDraft(key: string): LetterDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<LetterDraft>;
    if (typeof data.body !== "string" || typeof data.savedAt !== "string") return null;

    return {
      savedAt: data.savedAt,
      body: data.body.slice(0, MAX_BODY),
      greeting: typeof data.greeting === "string" ? data.greeting.slice(0, 40) : "",
      closing: typeof data.closing === "string" ? data.closing.slice(0, 40) : "",
      stationery: (STATIONERY_IDS as readonly string[]).includes(data.stationery ?? "")
        ? (data.stationery as Stationery)
        : "cream",
      stampId: typeof data.stampId === "string" ? data.stampId.slice(0, 40) : "first-letter",
      font: (FONT_IDS as readonly string[]).includes(data.font ?? "") ? (data.font as FontId) : "serif",
      size: Number.isInteger(data.size) && (data.size as number) >= 1 && (data.size as number) <= 5 ? (data.size as number) : 3,
      timing: data.timing === "scheduled" ? "scheduled" : "default",
      date: typeof data.date === "string" ? data.date.slice(0, 10) : "",
      time: typeof data.time === "string" ? data.time.slice(0, 5) : "",
    };
  } catch {
    return null;
  }
}

/** Saves the draft and returns the time it was saved, or null if the browser refused (for example, storage is full). */
export function saveDraft(key: string, draft: Omit<LetterDraft, "savedAt">): string | null {
  if (typeof window === "undefined") return null;
  const savedAt = new Date().toISOString();
  try {
    window.localStorage.setItem(key, JSON.stringify({ ...draft, savedAt }));
    return savedAt;
  } catch {
    return null;
  }
}

export function clearDraft(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}