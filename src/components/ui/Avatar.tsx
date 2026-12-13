import type { ReactNode } from "react";

interface AvatarProps {
  readonly name: string;
  /** The profile picture as a data URL, or null to show the initial. */
  readonly imageData: string | null;
  /** Gradient classes used behind the initial. */
  readonly gradient?: string;
  /** Size and text classes, for example "h-10 w-10 text-sm". */
  readonly className?: string;
}

/** A profile picture, or the member's initial when they have not chosen one. Decorative, so the name is shown beside it. */
export function Avatar({
  name,
  imageData,
  gradient = "from-[#ffd1e5] to-[#cfeaff]",
  className = "h-10 w-10 text-sm",
}: AvatarProps): ReactNode {
  if (imageData) {
    return (
      <span aria-hidden="true" className={`inline-flex shrink-0 overflow-hidden rounded-full ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageData} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }

  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-[#2a1f4a] ${gradient} ${className}`}
    >
      {initial}
    </span>
  );
}