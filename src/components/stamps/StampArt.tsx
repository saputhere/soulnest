import { stampOrFallback } from "@/lib/stamps/stampCatalog";

interface StampArtProps {
  readonly stampId: string;
  readonly locked?: boolean;
  readonly selected?: boolean;
  readonly className?: string;
}

/** A postage stamp as SVG. Fills its container fully, with no dashed edge. */
export function StampArt({ stampId, locked = false, selected = false, className = "" }: StampArtProps) {
  const stamp = stampOrFallback(stampId);
  return (
    <svg
      viewBox="0 0 24 24"
      className={`block h-full w-full ${locked ? "opacity-40 grayscale" : ""} ${className}`}
      aria-hidden="true"
    >
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        rx="2"
        fill="#fff8ef"
        stroke={selected ? "#3b1f3a" : "none"}
        strokeWidth="1"
      />
      <g transform="translate(2.5 2.5) scale(0.8)">
        <path d={stamp.path} fill={stamp.color} stroke="#3b1f3a" strokeWidth="0.8" strokeLinejoin="round" />
        {stamp.detail ? (
          <path
            d={stamp.detail}
            fill="none"
            stroke="#3b1f3a"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </g>
    </svg>
  );
}