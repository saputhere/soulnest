import type { CSSProperties } from "react";
import type { Paper } from "@/lib/penpal/slowMailRules";

/** Background colour and texture for the paper. Lines are drawn separately by PaperLines. */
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
  /** The height of one writing row, as a CSS length. For the paper use the cqw row; for the mailbox use 32px. */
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
      style.maskImage = `radial-gradient(circle at 50% 100%, #000 1.2px, transparent 1.8px)`;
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