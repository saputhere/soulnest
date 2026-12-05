import { useId, type ReactElement } from "react";
import { stampOrFallback, type Stamp } from "@/lib/stamps/stampCatalog";

interface StampArtProps {
  readonly stampId: string;
  readonly locked?: boolean;
  readonly selected?: boolean;
  readonly className?: string;
}

const W = 120;
const H = 150;
const CX = 60;
const CY = 62;
const MEDAL_R = 32;
const ICON = 34;
const ICON_SCALE = ICON / 24;
const NAVY = "#241a40";
const PATTERN_INK = "#3a2d63";

/** Number of filled dots under each stamp, showing its rarity. */
const FILLED: Record<Stamp["rarity"], number> = { common: 1, rare: 2, epic: 3, legendary: 4 };

/** Sparkles placed around the medallion. */
const SPARKLES: readonly [number, number][] = [
  [20, 30],
  [100, 34],
  [22, 92],
  [98, 88],
];

function perforations(): { cx: number; cy: number }[] {
  const holes: { cx: number; cy: number }[] = [];
  for (let x = 0; x <= W; x += 10) {
    holes.push({ cx: x, cy: 0 }, { cx: x, cy: H });
  }
  for (let y = 10; y < H; y += 10) {
    holes.push({ cx: 0, cy: y }, { cx: W, cy: y });
  }
  return holes;
}

function Sparkle({ x, y }: { readonly x: number; readonly y: number }) {
  return (
    <path
      d="M0,-3.2 L0.9,-0.9 L3.2,0 L0.9,0.9 L0,3.2 L-0.9,0.9 L-3.2,0 L-0.9,-0.9 Z"
      fill="#ffd98a"
      transform={`translate(${x} ${y})`}
    />
  );
}

/** Background pattern inside the panel. Each rarity has its own look. */
function Pattern({ rarity }: { readonly rarity: Stamp["rarity"] }) {
  if (rarity === "common") {
    const dots: ReactElement[] = [];
    for (let x = 12; x < W - 8; x += 8) {
      for (let y = 14; y < H - 10; y += 8) {
        dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={0.7} fill={PATTERN_INK} opacity={0.4} />);
      }
    }
    return <g>{dots}</g>;
  }

  if (rarity === "rare") {
    const lines: ReactElement[] = [];
    for (let x = -60; x <= W; x += 9) {
      lines.push(
        <line key={x} x1={x} y1={0} x2={x + H} y2={H} stroke={PATTERN_INK} strokeWidth={0.6} opacity={0.35} />,
      );
    }
    return <g>{lines}</g>;
  }

  if (rarity === "epic") {
    return (
      <g>
        {[40, 48, 56, 64].map((radius) => (
          <circle
            key={radius}
            cx={CX}
            cy={CY}
            r={radius}
            fill="none"
            stroke={PATTERN_INK}
            strokeWidth={0.6}
            strokeDasharray="2 2"
            opacity={0.45}
          />
        ))}
      </g>
    );
  }

  const rays: ReactElement[] = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI * 2) / 24;
    rays.push(
      <line
        key={i}
        x1={CX + 36 * Math.cos(angle)}
        y1={CY + 36 * Math.sin(angle)}
        x2={CX + 80 * Math.cos(angle)}
        y2={CY + 80 * Math.sin(angle)}
        stroke="#ffd98a"
        strokeWidth={1.2}
        opacity={0.55}
      />,
    );
  }
  return <g>{rays}</g>;
}

/**
 * A postage stamp: perforated cream edge, tinted panel with a rarity pattern, a navy medallion holding
 * the artwork, sparkles, a label, and rarity dots. Locked stamps appear greyed out.
 */
export function StampArt({ stampId, locked = false, selected = false, className = "" }: StampArtProps) {
  const stamp = stampOrFallback(stampId);
  const uid = useId().replace(/:/g, "");
  const maskId = `stamp-mask-${uid}`;
  const clipId = `stamp-clip-${uid}`;
  const filled = FILLED[stamp.rarity];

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
            <circle key={index} cx={hole.cx} cy={hole.cy} r={3.2} fill="black" />
          ))}
        </mask>
        <clipPath id={clipId}>
          <rect x={8} y={8} width={W - 16} height={H - 16} />
        </clipPath>
      </defs>

      <rect width={W} height={H} fill="#fff8ef" mask={`url(#${maskId})`} />

      <rect
        x={8}
        y={8}
        width={W - 16}
        height={H - 16}
        fill="#fff8ef"
        stroke={selected ? "#3b1f3a" : "#cdb493"}
        strokeWidth={1}
      />
      <rect x={8} y={8} width={W - 16} height={H - 16} fill={stamp.color} fillOpacity={0.22} />

      <g clipPath={`url(#${clipId})`}>
        <Pattern rarity={stamp.rarity} />
      </g>

      <circle cx={CX} cy={CY} r={MEDAL_R} fill={NAVY} />
      <circle
        cx={CX}
        cy={CY}
        r={MEDAL_R - 4}
        fill="none"
        stroke="#6b5c9e"
        strokeWidth={0.8}
        strokeDasharray="1.6 2.4"
      />

      <g transform={`translate(${CX - ICON / 2} ${CY - ICON / 2}) scale(${ICON_SCALE})`}>
        <path d={stamp.path} fill={stamp.color} fillRule="evenodd" />
        {stamp.detail ? (
          <path
            d={stamp.detail}
            fill="none"
            stroke={NAVY}
            strokeWidth={0.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </g>

      {SPARKLES.map(([x, y]) => (
        <Sparkle key={`${x}-${y}`} x={x} y={y} />
      ))}

      <line x1={22} y1={116} x2={98} y2={116} stroke={stamp.color} strokeWidth={2} strokeLinecap="round" />
      <text
        x={CX}
        y={110}
        textAnchor="middle"
        fontFamily="Georgia, serif"
        fontSize={10}
        fontWeight={600}
        fill="#2a1f4a"
        textLength={Math.min(80, stamp.label.length * 6.2)}
        lengthAdjust="spacingAndGlyphs"
      >
        {stamp.label}
      </text>

      {[0, 1, 2, 3].map((index) => (
        <circle
          key={index}
          cx={CX - 13.5 + index * 9}
          cy={131}
          r={2.4}
          fill={index < filled ? "#3b1f3a" : "none"}
          stroke="#3b1f3a"
          strokeWidth={0.7}
        />
      ))}
    </svg>
  );
}