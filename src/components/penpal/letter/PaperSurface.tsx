import type { CSSProperties, ReactNode } from "react";
import type { Paper } from "@/lib/penpal/slowMailRules";

/** One writing row for every letter view. Text line-height and ruled lines both use this, so they always line up. */
export const LETTER_ROW = "2rem";

/** Background colour and texture for the paper. Lines are drawn separately by PaperLines or PaperBody. */
export function paperSurfaceStyle(paper: Paper): CSSProperties {
  const base: CSSProperties = { backgroundColor: paper.paper, color: paper.ink };

  switch (paper.texture) {
    case "linen":
      return {
        ...base,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(90,70,40,0.05) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(90,70,40,0.05) 0 1px, transparent 1px 3px)",
      };
    case "kraft":
      return {
        ...base,
        backgroundImage:
          "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.22), transparent 60%), radial-gradient(rgba(110,70,30,0.14) 1px, transparent 1.5px)",
        backgroundSize: "100% 100%, 5px 5px",
      };
    case "parchment":
      return {
        ...base,
        backgroundImage: "radial-gradient(ellipse at center, transparent 55%, rgba(140,90,40,0.28) 100%)",
      };
    default:
      return base;
  }
}

interface PaperLinesProps {
  readonly paper: Paper;
  /** The height of one writing row, as a CSS length. */
  readonly rowCss: string;
}

/** Draws the ruled lines for a paper. Sits behind the text, and never takes pointer events. */
export function PaperLines({ paper, rowCss }: PaperLinesProps) {
  const rule = paper.rule;
  const solid = `repeating-linear-gradient(to bottom, transparent 0, transparent calc(${rowCss} - 1px), ${rule} calc(${rowCss} - 1px), ${rule} ${rowCss})`;
  const double = `repeating-linear-gradient(to bottom, transparent 0, transparent calc(${rowCss} - 4px), ${rule} calc(${rowCss} - 4px), ${rule} calc(${rowCss} - 3px), transparent calc(${rowCss} - 3px), transparent calc(${rowCss} - 1px), ${rule} calc(${rowCss} - 1px), ${rule} ${rowCss})`;
  const vertical = `repeating-linear-gradient(90deg, ${rule} 0 1px, transparent 1px 28px)`;

  const style: CSSProperties = { backgroundImage: solid };

  switch (paper.lines) {
    case "dashed":
      style.maskImage = "repeating-linear-gradient(90deg, #000 0 8px, transparent 8px 14px)";
      style.WebkitMaskImage = style.maskImage;
      break;
    case "dotted":
      style.maskImage = "radial-gradient(circle at 50% 100%, #000 1.2px, transparent 1.8px)";
      style.maskSize = `6px ${rowCss}`;
      style.WebkitMaskImage = style.maskImage;
      style.WebkitMaskSize = style.maskSize;
      break;
    case "double":
      style.backgroundImage = double;
      break;
    case "grid":
      style.backgroundImage = `${solid}, ${vertical}`;
      break;
    default:
      break;
  }

  return <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={style} />;
}

interface PaperBodyProps {
  readonly paper: Paper;
  readonly children: ReactNode;
}

/**
 * The writing area of a letter. The ruled lines and the text share one box, so the first line of text
 * sits on the first rule, and every line of text lands exactly on a row. Paragraph margins are removed
 * so the rhythm never drifts.
 */
export function PaperBody({ paper, children }: PaperBodyProps) {
  return (
    <div className="relative">
      <PaperLines paper={paper} rowCss={LETTER_ROW} />
      <div
        className="relative !leading-[2rem] [&_*]:!leading-[2rem] [&_p]:!my-0 [&_div]:!my-0"
        style={{ lineHeight: LETTER_ROW, color: paper.ink }}
      >
        {children}
      </div>
    </div>
  );
}