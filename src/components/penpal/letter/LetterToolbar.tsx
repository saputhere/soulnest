"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  Highlighter,
  Italic,
  Minus,
  Pilcrow,
  Plus,
  RemoveFormatting,
  Strikethrough,
  TextSelect,
  Trash2,
  Type,
  Underline,
} from "lucide-react";
import type { ReactNode } from "react";
import type { ActiveFormats, FormatKey } from "@/components/penpal/letter/PaperEditor";
import {
  FONT_IDS,
  FONT_STACK,
  HIGHLIGHT_COLORS,
  MAX_SIZE,
  MIN_SIZE,
  SPACING_EM,
  TEXT_INK_COLORS,
  type Align,
  type FontId,
} from "@/lib/penpal/letterMarkup";

interface LetterToolbarProps {
  readonly canStyle: boolean;
  readonly active: ActiveFormats;
  /** Font and size for the whole letter, used when the selection has no style of its own. */
  readonly letterFont: FontId;
  readonly letterSize: number;
  readonly onFormat: (key: FormatKey, value?: string) => void;
  readonly onAlign: (align: Align) => void;
  readonly onSelectWord: () => void;
  readonly onSelectParagraph: () => void;
  readonly onClearSelection: () => void;
  readonly onClearAll: () => void;
  readonly onLetterFont: (font: FontId) => void;
  readonly onLetterSize: (size: number) => void;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const sameColor = (a: string | null, b: string) => a !== null && a.toLowerCase() === b.toLowerCase();

const BUTTON_BASE =
  "inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40";
const BUTTON_IDLE = "text-white/75 hover:bg-white/10 hover:text-white";
const BUTTON_ON = "bg-[#b5f5da]/20 text-[#b5f5da] ring-1 ring-inset ring-[#b5f5da]/40";
const FIELD =
  "h-9 min-w-0 max-w-full rounded-xl border border-white/15 bg-[#1e1638]/80 px-2.5 text-xs text-white [color-scheme:dark] focus:border-[#b5f5da]/60 focus:outline-none disabled:opacity-40";

/** A titled card that holds a few related controls. Controls wrap onto new lines instead of scrolling. */
function Group({ label, wide = false, children }: { readonly label: string; readonly wide?: boolean; readonly children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className={`min-w-0 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3 ${wide ? "md:col-span-2" : ""}`}
    >
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </section>
  );
}

/** Icon button. Pass `active` only for toggles, so action buttons don't announce a pressed state. */
function ToolButton({
  label,
  onClick,
  disabled = false,
  active,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`${BUTTON_BASE} ${active ? BUTTON_ON : BUTTON_IDLE}`}
    >
      {children}
    </button>
  );
}

function Swatch({
  color,
  label,
  active,
  disabled,
  onClick,
}: {
  readonly color: string;
  readonly label: string;
  readonly active: boolean;
  readonly disabled: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`relative h-7 w-7 shrink-0 rounded-full border border-white/25 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? "ring-2 ring-[#b5f5da] ring-offset-2 ring-offset-[#241a40]" : ""
      }`}
      style={{ backgroundColor: color }}
    >
      {active ? (
        <Check className="absolute inset-0 m-auto h-3.5 w-3.5 text-white drop-shadow-md" aria-hidden="true" />
      ) : null}
    </button>
  );
}

function Stepper({
  label,
  value,
  onDown,
  onUp,
  downDisabled,
  upDisabled,
  disabled,
}: {
  readonly label: string;
  readonly value: number;
  readonly onDown: () => void;
  readonly onUp: () => void;
  readonly downDisabled: boolean;
  readonly upDisabled: boolean;
  readonly disabled: boolean;
}) {
  const side =
    "flex h-9 w-8 items-center justify-center text-white/75 transition hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-white/15 bg-[#1e1638]/80">
      <button
        type="button"
        aria-label={`Smaller ${label}`}
        title={`Smaller ${label}`}
        disabled={disabled || downDisabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onDown}
        className={side}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="min-w-7 px-1 text-center text-xs tabular-nums text-white" aria-label={`${label} ${value}`}>
        {value}
      </span>
      <button
        type="button"
        aria-label={`Larger ${label}`}
        title={`Larger ${label}`}
        disabled={disabled || upDisabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onUp}
        className={side}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function FontSelect({
  label,
  value,
  disabled,
  onChange,
}: {
  readonly label: string;
  readonly value: FontId;
  readonly disabled: boolean;
  readonly onChange: (font: FontId) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as FontId)}
      className={`${FIELD} w-36 pr-2`}
    >
      {FONT_IDS.map((id) => (
        <option key={id} value={id}>
          {FONT_STACK[id].label}
        </option>
      ))}
    </select>
  );
}

/** Formatting controls for the letter. Every control wraps, so nothing scrolls sideways on any screen. */
export function LetterToolbar({
  canStyle,
  active,
  letterFont,
  letterSize,
  onFormat,
  onAlign,
  onSelectWord,
  onSelectParagraph,
  onClearSelection,
  onClearAll,
  onLetterFont,
  onLetterSize,
}: LetterToolbarProps) {
  const off = !canStyle;
  const selFont: FontId = active.f ?? letterFont;
  const selSize = active.z ?? letterSize;
  const selSpacing = active.k ?? 0;

  return (
    <div
      role="toolbar"
      aria-label="Text tools"
      className="space-y-3 rounded-3xl border border-white/10 bg-[#241a40]/80 p-4 shadow-xl backdrop-blur sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">Write</p>
        <p className="text-[11px] text-white/40">Select text on the paper, then choose a style</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Group label="Emphasis">
          <ToolButton label="Bold (Ctrl+B)" onClick={() => onFormat("b")} disabled={off} active={active.b}>
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Italic (Ctrl+I)" onClick={() => onFormat("i")} disabled={off} active={active.i}>
            <Italic className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Underline (Ctrl+U)" onClick={() => onFormat("u")} disabled={off} active={active.u}>
            <Underline className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Strikethrough" onClick={() => onFormat("s")} disabled={off} active={active.s}>
            <Strikethrough className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
        </Group>

        <Group label="Case">
          <ToolButton label="Upper case" onClick={() => onFormat("t", "upper")} disabled={off} active={active.t === "upper"}>
            <span className="text-[11px] font-semibold">AA</span>
          </ToolButton>
          <ToolButton label="Lower case" onClick={() => onFormat("t", "lower")} disabled={off} active={active.t === "lower"}>
            <span className="text-[11px] font-semibold">aa</span>
          </ToolButton>
          <ToolButton label="Title case" onClick={() => onFormat("t", "title")} disabled={off} active={active.t === "title"}>
            <span className="text-[11px] font-semibold">Aa</span>
          </ToolButton>
        </Group>

        <Group label="Paragraph alignment">
          <ToolButton label="Align left" onClick={() => onAlign("l")} disabled={off} active={active.align === "l"}>
            <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Align centre" onClick={() => onAlign("c")} disabled={off} active={active.align === "c"}>
            <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Align right" onClick={() => onAlign("r")} disabled={off} active={active.align === "r"}>
            <AlignRight className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
        </Group>

        <Group label="Select">
          <ToolButton label="Select word" onClick={onSelectWord} disabled={off}>
            <TextSelect className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Word</span>
          </ToolButton>
          <ToolButton label="Select paragraph" onClick={onSelectParagraph} disabled={off}>
            <Pilcrow className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Paragraph</span>
          </ToolButton>
        </Group>

        <Group label="Text colour" wide>
          {TEXT_INK_COLORS.map((color) => (
            <Swatch
              key={color}
              color={color}
              label={`Text colour ${color}`}
              disabled={off}
              active={sameColor(active.c, color)}
              onClick={() => onFormat("c", color)}
            />
          ))}
        </Group>

        <Group label="Highlight" wide>
          {HIGHLIGHT_COLORS.map((color) => (
            <Swatch
              key={color}
              color={color}
              label={`Highlight ${color}`}
              disabled={off}
              active={sameColor(active.h, color)}
              onClick={() => onFormat("h", color)}
            />
          ))}
          <Highlighter className="ml-1 h-3.5 w-3.5 text-white/40" aria-hidden="true" />
        </Group>

        <Group label="Selection font and size">
          <FontSelect label="Font for selection" value={selFont} disabled={off} onChange={(font) => onFormat("f", font)} />
          <Stepper
            label="selection size"
            value={selSize}
            disabled={off}
            downDisabled={selSize <= MIN_SIZE}
            upDisabled={selSize >= MAX_SIZE}
            onDown={() => onFormat("z", String(clamp(selSize - 1, MIN_SIZE, MAX_SIZE)))}
            onUp={() => onFormat("z", String(clamp(selSize + 1, MIN_SIZE, MAX_SIZE)))}
          />
          <Stepper
            label="spacing"
            value={selSpacing}
            disabled={off}
            downDisabled={selSpacing <= 0}
            upDisabled={selSpacing >= SPACING_EM.length - 1}
            onDown={() => onFormat("k", String(clamp(selSpacing - 1, 0, SPACING_EM.length - 1)))}
            onUp={() => onFormat("k", String(clamp(selSpacing + 1, 0, SPACING_EM.length - 1)))}
          />
        </Group>

        <Group label="Whole letter font and size">
          <FontSelect label="Font for whole letter" value={letterFont} disabled={off} onChange={onLetterFont} />
          <Stepper
            label="letter size"
            value={letterSize}
            disabled={off}
            downDisabled={letterSize <= MIN_SIZE}
            upDisabled={letterSize >= MAX_SIZE}
            onDown={() => onLetterSize(clamp(letterSize - 1, MIN_SIZE, MAX_SIZE))}
            onUp={() => onLetterSize(clamp(letterSize + 1, MIN_SIZE, MAX_SIZE))}
          />
        </Group>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <ToolButton label="Clear styles from selection" onClick={onClearSelection} disabled={off}>
          <RemoveFormatting className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear selection</span>
        </ToolButton>
        <ToolButton label="Clear all styles" onClick={onClearAll} disabled={off}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear all</span>
        </ToolButton>
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-white/40">
        <Type className="h-3 w-3" aria-hidden="true" />
        Pressing an active style again turns it off.
      </p>
    </div>
  );
}