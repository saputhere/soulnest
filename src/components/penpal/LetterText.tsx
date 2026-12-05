import type { CSSProperties } from "react";
import {
  ALIGN_CSS,
  CASE_CSS,
  FONT_STACK,
  parseLines,
  SIZE_CQW,
  SIZE_REM,
  SPACING_EM,
  splitLetter,
  type Run,
} from "@/lib/penpal/letterMarkup";

interface LetterTextProps {
  /** The stored letter text, including its style header and inline markers. */
  readonly raw: string;
  readonly ink: string;
  /** "cqw" for scaled paper, "rem" for the mailbox. */
  readonly unit?: "cqw" | "rem";
  readonly className?: string;
}

function runStyle(run: Run, sizes: readonly number[], unit: "cqw" | "rem"): CSSProperties {
  const decorations = [run.underline && "underline", run.strike && "line-through"].filter(Boolean).join(" ");
  return {
    fontWeight: run.bold ? 700 : undefined,
    fontStyle: run.italic ? "italic" : undefined,
    textDecoration: decorations || undefined,
    backgroundColor: run.highlight ?? undefined,
    borderRadius: run.highlight ? "0.2em" : undefined,
    color: run.color ?? undefined,
    fontFamily: run.font ? FONT_STACK[run.font].css : undefined,
    fontSize: run.size ? `${sizes[run.size - 1]}${unit}` : undefined,
    textTransform: run.transform ? (CASE_CSS[run.transform] as CSSProperties["textTransform"]) : undefined,
    letterSpacing: run.spacing !== null ? SPACING_EM[run.spacing] : undefined,
  };
}

/** Shows a formatted letter. Text is escaped by React, and styles are limited to validated values. */
export function LetterText({ raw, ink, unit = "rem", className = "" }: LetterTextProps) {
  const { style, text } = splitLetter(raw);
  const sizes = unit === "cqw" ? SIZE_CQW : SIZE_REM;

  return (
    <div
      className={`whitespace-pre-wrap break-words ${className}`}
      style={{
        fontFamily: FONT_STACK[style.font].css,
        fontSize: `${sizes[style.size - 1]}${unit}`,
        color: ink,
        lineHeight: 1.7,
      }}
    >
      {parseLines(text).map((line, lineIndex) => (
        <div key={lineIndex} style={{ textAlign: ALIGN_CSS[line.align] }}>
          {line.runs.length > 0
            ? line.runs.map((run, runIndex) => (
                <span key={runIndex} style={runStyle(run, sizes, unit)}>
                  {run.text}
                </span>
              ))
            : " "}
        </div>
      ))}
    </div>
  );
}