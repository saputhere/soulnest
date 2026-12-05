/**
 * Letter formatting, stored as plain text so it needs no database change.
 * Letter-wide settings sit in a header line: [[style:serif|3]]
 * Inline styles wrap text: {b}bold{/b}, {i}italic{/i}, {u}underline{/u},
 * {h:#fff3b8}highlight{/h}, {c:#8a2d4a}coloured text{/c}
 */

export const FONT_IDS = ["serif", "sans", "hand", "typewriter"] as const;
export type FontId = (typeof FONT_IDS)[number];

export const FONT_STACK: Record<FontId, { label: string; css: string }> = {
  serif: { label: "Classic", css: "Georgia, 'Times New Roman', serif" },
  sans: { label: "Modern", css: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  hand: { label: "Handwritten", css: "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive" },
  typewriter: { label: "Typewriter", css: "'Courier New', Courier, monospace" },
};

/** Text sizes for the paper (container units) and for the mailbox (rem). Index 0 is the smallest. */
export const SIZE_CQW = [2.8, 3.3, 3.9, 4.6, 5.4] as const;
export const SIZE_REM = [0.85, 0.95, 1.05, 1.2, 1.4] as const;
export const MIN_SIZE = 1;
export const MAX_SIZE = 5;
export const DEFAULT_SIZE = 3;

export const TEXT_INK_COLORS = ["#3b1f3a", "#2a1f4a", "#8a2d4a", "#2d6a5a", "#2a4a8a", "#b5651d"] as const;
export const HIGHLIGHT_COLORS = ["#fff3b8", "#ffd1e5", "#cfeaff", "#b5f5da", "#e3d7ff"] as const;

export interface LetterStyle {
  readonly font: FontId;
  readonly size: number;
}

export const DEFAULT_LETTER_STYLE: LetterStyle = { font: "serif", size: DEFAULT_SIZE };

const HEADER = /^\[\[style:([a-z]+)\|([1-5])\]\]\n?/;
const TAG = /\{(\/?)(b|i|u|h|c)(?::(#[0-9a-fA-F]{6}))?\}/g;
const ANY_TAG = /\{\/?(b|i|u|h|c)(?::#[0-9a-fA-F]{6})?\}/g;

export type InlineTag = "b" | "i" | "u" | "h" | "c";

/** Separates the letter-wide style from the text. Unknown values fall back to safe defaults. */
export function splitLetter(raw: string): { style: LetterStyle; text: string } {
  const match = HEADER.exec(raw);
  if (!match) return { style: DEFAULT_LETTER_STYLE, text: raw };

  const font = (FONT_IDS as readonly string[]).includes(match[1]) ? (match[1] as FontId) : DEFAULT_LETTER_STYLE.font;
  return { style: { font, size: Number(match[2]) }, text: raw.slice(match[0].length) };
}

/** Puts the letter-wide style in front of the text, ready to save. */
export function joinLetter(style: LetterStyle, text: string): string {
  return `[[style:${style.font}|${style.size}]]\n${text}`;
}

/** The open and close markers for a selection. */
export function tagPair(tag: InlineTag, color?: string): [string, string] {
  return [color ? `{${tag}:${color}}` : `{${tag}}`, `{/${tag}}`];
}

/** Removes every inline style marker, keeping the words. */
export function stripInlineTags(text: string): string {
  return text.replace(ANY_TAG, "");
}

export interface Run {
  readonly text: string;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly highlight: string | null;
  readonly color: string | null;
}

/** Splits text into runs that share the same styling. Unmatched closing markers are ignored. */
export function parseRuns(text: string): Run[] {
  const runs: Run[] = [];
  let state: Omit<Run, "text"> = {
    bold: false,
    italic: false,
    underline: false,
    highlight: null,
    color: null,
  };
  let cursor = 0;

  function flush(end: number): void {
    const chunk = text.slice(cursor, end);
    if (chunk) runs.push({ text: chunk, ...state });
  }

  for (const match of text.matchAll(TAG)) {
    const start = match.index ?? 0;
    flush(start);
    cursor = start + match[0].length;

    const closing = match[1] === "/";
    const tag = match[2] as InlineTag;
    const value = match[3] ?? null;

    if (tag === "b") state = { ...state, bold: !closing };
    if (tag === "i") state = { ...state, italic: !closing };
    if (tag === "u") state = { ...state, underline: !closing };
    if (tag === "h") state = { ...state, highlight: closing ? null : (value ?? HIGHLIGHT_COLORS[0]) };
    if (tag === "c") state = { ...state, color: closing ? null : (value ?? TEXT_INK_COLORS[0]) };
  }

  flush(text.length);
  return runs;
}