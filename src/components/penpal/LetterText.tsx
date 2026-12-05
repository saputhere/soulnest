import { FONT_STACK, parseRuns, SIZE_CQW, SIZE_REM, splitLetter } from "@/lib/penpal/letterMarkup";

interface LetterTextProps {
  /** The stored letter text, including its style header and inline markers. */
  readonly raw: string;
  readonly ink: string;
  /** "cqw" for the paper preview, "rem" for the mailbox. */
  readonly unit?: "cqw" | "rem";
  readonly className?: string;
}

/** Shows a formatted letter. Only validated values reach the styles, and the text is escaped by React. */
export function LetterText({ raw, ink, unit = "rem", className = "" }: LetterTextProps) {
  const { style, text } = splitLetter(raw);
  const sizes = unit === "cqw" ? SIZE_CQW : SIZE_REM;
  const fontSize = `${sizes[style.size - 1]}${unit}`;

  return (
    <span
      className={`block whitespace-pre-wrap break-words ${className}`}
      style={{ fontFamily: FONT_STACK[style.font].css, fontSize, color: ink, lineHeight: 1.7 }}
    >
      {parseRuns(text).map((run, index) => (
        <span
          key={index}
          style={{
            fontWeight: run.bold ? 700 : undefined,
            fontStyle: run.italic ? "italic" : undefined,
            textDecoration: run.underline ? "underline" : undefined,
            backgroundColor: run.highlight ?? undefined,
            borderRadius: run.highlight ? "0.2em" : undefined,
            padding: run.highlight ? "0 0.1em" : undefined,
            color: run.color ?? undefined,
          }}
        >
          {run.text}
        </span>
      ))}
    </span>
  );
}