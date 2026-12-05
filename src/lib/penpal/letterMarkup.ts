/**
 * Letter formatting, stored as plain text so no database change is needed.
 *
 * Header (first line):  [[style:serif|3|Dear Sapu,|With love,]]
 *   font, size, greeting, closing. Greeting and closing are plain text, sanitised on save.
 * A paragraph may start with an alignment:           {a:c}  (l, c, or r)
 * Inline styles wrap text and may nest:
 *   {b}{/b} bold        {i}{/i} italic       {u}{/u} underline    {s}{/s} strikethrough
 *   {h:#fff3b8}{/h} highlight               {c:#8a2d4a}{/c} text colour
 *   {f:serif}{/f} font                      {z:4}{/z} size 1 to 5
 *   {t:upper}{/t} case (upper, lower, title)
 *   {k:2}{/k} letter spacing 0 to 3
 * A literal { or \ in the text is written as \{ or \\.
 */

export const FONT_IDS = ["serif", "sans", "hand", "typewriter"] as const;
export type FontId = (typeof FONT_IDS)[number];

export const FONT_STACK: Record<FontId, { label: string; css: string }> = {
  serif: { label: "Classic", css: "Georgia, 'Times New Roman', serif" },
  sans: { label: "Modern", css: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  hand: { label: "Handwritten", css: "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive" },
  typewriter: { label: "Typewriter", css: "'Courier New', Courier, monospace" },
};

/** Text sizes on the paper (container units) and in the mailbox (rem). Index 0 is size 1. */
export const SIZE_CQW = [2.8, 3.3, 3.9, 4.6, 5.4] as const;
export const SIZE_REM = [0.85, 0.95, 1.05, 1.2, 1.4] as const;
export const MIN_SIZE = 1;
export const MAX_SIZE = 5;
export const DEFAULT_SIZE = 3;

export const CASE_IDS = ["upper", "lower", "title"] as const;
export type CaseId = (typeof CASE_IDS)[number];
export const CASE_CSS: Record<CaseId, string> = { upper: "uppercase", lower: "lowercase", title: "capitalize" };

/** Letter spacing for levels 0 to 3. */
export const SPACING_EM = ["0", "0.06em", "0.14em", "0.24em"] as const;

export const TEXT_INK_COLORS = ["#3b1f3a", "#2a1f4a", "#8a2d4a", "#2d6a5a", "#2a4a8a", "#b5651d"] as const;
export const HIGHLIGHT_COLORS = ["#fff3b8", "#ffd1e5", "#cfeaff", "#b5f5da", "#e3d7ff"] as const;

export type Align = "l" | "c" | "r";
export const ALIGN_CSS: Record<Align, "left" | "center" | "right"> = { l: "left", c: "center", r: "right" };

export type InlineTag = "b" | "i" | "u" | "s" | "h" | "c" | "f" | "z" | "t" | "k";

export const GREETING_MAX = 40;
export const CLOSING_MAX = 40;

export interface LetterStyle {
  readonly font: FontId;
  readonly size: number;
  /** Shown above the letter. Empty means the default "Dear {name}," is used. */
  readonly greeting: string;
  /** Shown below the letter. Empty means the default "With love," is used. */
  readonly closing: string;
}

export const DEFAULT_LETTER_STYLE: LetterStyle = { font: "serif", size: DEFAULT_SIZE, greeting: "", closing: "" };

/**
 * Removes characters that would break the header or the markup. Keeps letters, digits, and common punctuation.
 * Line breaks become spaces first, so pasted "Dear\nSapu" stays "Dear Sapu" instead of "DearSapu".
 */
export function sanitiseHeaderText(value: string, max: number): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/[\[\]|{}\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const HEADER = /^\[\[style:([a-z]+)\|([1-5])\|([^\]|]*)\|([^\]|]*)\]\]\n?/;
const LEGACY_HEADER = /^\[\[style:([a-z]+)\|([1-5])\]\]\n?/;
const HEX = /^#[0-9a-fA-F]{6}$/;
/** Matches escapes (kept as text), or a tag. Escapes are checked first so \{ is never read as a tag. */
const TOKEN = /\\\\|\\\{|\{(\/?)([a-z])(?::([^{}]*))?\}/g;
const BARE = new Set<InlineTag>(["b", "i", "u", "s"]);

/** Separates the header from the text. Older letters without greeting or closing still load. */
export function splitLetter(raw: string): { style: LetterStyle; text: string } {
  const match = HEADER.exec(raw);
  if (match) {
    const font = (FONT_IDS as readonly string[]).includes(match[1]) ? (match[1] as FontId) : DEFAULT_LETTER_STYLE.font;
    return {
      style: {
        font,
        size: Number(match[2]),
        greeting: sanitiseHeaderText(match[3], GREETING_MAX),
        closing: sanitiseHeaderText(match[4], CLOSING_MAX),
      },
      text: raw.slice(match[0].length),
    };
  }

  const legacy = LEGACY_HEADER.exec(raw);
  if (legacy) {
    const font = (FONT_IDS as readonly string[]).includes(legacy[1]) ? (legacy[1] as FontId) : DEFAULT_LETTER_STYLE.font;
    return {
      style: { font, size: Number(legacy[2]), greeting: "", closing: "" },
      text: raw.slice(legacy[0].length),
    };
  }

  return { style: DEFAULT_LETTER_STYLE, text: raw };
}

/** Puts the header in front of the text, ready to save. Greeting and closing are sanitised here too. */
export function joinLetter(style: LetterStyle, text: string): string {
  const greeting = sanitiseHeaderText(style.greeting, GREETING_MAX);
  const closing = sanitiseHeaderText(style.closing, CLOSING_MAX);
  return `[[style:${style.font}|${style.size}|${greeting}|${closing}]]\n${text}`;
}

/** Escapes a literal backslash and opening brace so they are never read as markup. */
export function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{");
}

function decodeText(text: string): string {
  return text.replace(/\\([\\{])/g, "$1");
}

export interface Run {
  readonly text: string;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly strike: boolean;
  readonly highlight: string | null;
  readonly color: string | null;
  readonly font: FontId | null;
  readonly size: number | null;
  readonly transform: CaseId | null;
  readonly spacing: number | null;
}

export interface Line {
  readonly align: Align;
  readonly runs: Run[];
}

type Stacks = Partial<Record<InlineTag, string[]>>;

function topOf(stacks: Stacks, tag: InlineTag): string | null {
  const stack = stacks[tag];
  const value = stack?.[stack.length - 1];
  return value ? value : null;
}

function validValue(tag: InlineTag, value: string | undefined): string {
  if (value === undefined) return BARE.has(tag) ? "1" : "";
  switch (tag) {
    case "h":
    case "c":
      return HEX.test(value) ? value : "";
    case "f":
      return (FONT_IDS as readonly string[]).includes(value) ? value : "";
    case "z":
      return /^[1-5]$/.test(value) ? value : "";
    case "t":
      return (CASE_IDS as readonly string[]).includes(value) ? value : "";
    case "k":
      return /^[0-3]$/.test(value) ? value : "";
    default:
      return BARE.has(tag) ? "1" : "";
  }
}

function snapshot(stacks: Stacks): Omit<Run, "text"> {
  const numeric = (tag: InlineTag) => {
    const value = topOf(stacks, tag);
    return value === null ? null : Number(value);
  };
  return {
    bold: topOf(stacks, "b") !== null,
    italic: topOf(stacks, "i") !== null,
    underline: topOf(stacks, "u") !== null,
    strike: topOf(stacks, "s") !== null,
    highlight: topOf(stacks, "h"),
    color: topOf(stacks, "c"),
    font: topOf(stacks, "f") as FontId | null,
    size: numeric("z"),
    transform: topOf(stacks, "t") as CaseId | null,
    spacing: numeric("k"),
  };
}

/** Splits one paragraph into runs that share the same styling. */
export function parseRuns(text: string): Run[] {
  const runs: Run[] = [];
  const stacks: Stacks = {};
  let cursor = 0;

  const flush = (end: number) => {
    const chunk = text.slice(cursor, end);
    if (chunk) runs.push({ text: decodeText(chunk), ...snapshot(stacks) });
  };

  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    if (token.startsWith("\\")) continue;

    const start = match.index ?? 0;
    flush(start);
    cursor = start + token.length;

    const tag = match[2] as InlineTag;
    const stack = stacks[tag] ?? (stacks[tag] = []);
    if (match[1] === "/") stack.pop();
    else stack.push(validValue(tag, match[3]));
  }

  flush(text.length);
  return runs;
}

/** Splits the text into paragraphs. Each paragraph may begin with its alignment marker. */
export function parseLines(text: string): Line[] {
  return text.split("\n").map((line) => {
    const lead = /^\{a:([lcr])\}/.exec(line);
    const align = lead ? (lead[1] as Align) : "l";
    const body = lead ? line.slice(lead[0].length) : line;
    return { align, runs: parseRuns(body) };
  });
}