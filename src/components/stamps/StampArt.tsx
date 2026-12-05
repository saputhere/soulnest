import { useId } from "react";
import { stampOrFallback } from "@/lib/stamps/stampCatalog";

interface StampArtProps {
  readonly stampId: string;
  readonly locked?: boolean;
  readonly selected?: boolean;
  readonly className?: string;
}

/** Stamp canvas: 120 by 150 units, a 4 by 5 ratio, matching a real stamp. */
const W = 120;
const H = 150;
const PERF_RADIUS = 3.2;
const PERF_STEP = 10;

/** Perforation holes along all four edges. Cut out with a mask so the edge looks torn. */
function perforations(): { cx: number; cy: number }[] {
  const holes: { cx: number; cy: number }[] = [];
  for (let x = 0; x <= W; x += PERF_STEP) {
    holes.push({ cx: x, cy: 0 }, { cx: x, cy: H });
  }
  for (let y = PERF_STEP; y < H; y += PERF_STEP) {
    holes.push({ cx: 0, cy: y }, { cx: W, cy: y });
  }
  return holes;
}

/**
 * A real-looking postage stamp: cream frame with a perforated edge, a keyline, and a navy medallion
 * holding the artwork. Locked stamps are greyed out. Fill the parent box; the stamp keeps its 4:5 shape.
 */
export function StampArt({ stampId, locked = false, selected = false, className = "" }: StampArtProps) {
  const stamp = stampOrFallback(stampId);
  const maskId = `stamp-perf-${useId().replace(/:/g, "")}`;

  const circleX = 60;
  const circleY = 64;
  const circleR = 38;
  const glyphScale = 2.6;
  const glyphX = circleX - 12 * glyphScale;
  const glyphY = circleY - 12 * glyphScale;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      className={`block h-full w-full ${locked ? "opacity-40 grayscale" : ""} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId}>
          <rect width={W} height={H} fill="white" />
          {perforations().map((hole, index) => (
            <circle key={index} cx={hole.cx} cy={hole.cy} r={PERF_RADIUS} fill="black" />
          ))}
        </mask>
      </defs>

      <rect width={W} height={H} fill="#fff8ef" mask={`url(#${maskId})`} />
      <rect
        x="6"
        y="6"
        width={W - 12}
        height={H - 12}
        fill="none"
        stroke={selected ? "#3b1f3a" : "#d9c3a3"}
        strokeWidth="1"
      />

      <circle cx={circleX} cy={circleY} r={circleR} fill="#241a40" />
      <circle cx={circleX} cy={circleY} r={circleR - 4} fill="none" stroke="#3a2d63" strokeWidth="0.8" />

      <g transform={`translate(${glyphX} ${glyphY}) scale(${glyphScale})`}>
        <path d={stamp.path} fill={stamp.color} fillRule="evenodd" />
        {stamp.detail ? (
          <path
            d={stamp.detail}
            fill="none"
            stroke="#2a2438"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </g>
    </svg>
  );
}