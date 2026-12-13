import Link from "next/link";
import { UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";

const PILL =
  "inline-flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-white/85 backdrop-blur transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4";

interface AccountPillProps {
  /** The member's display name, shown on larger screens and used as the tooltip. */
  readonly label: string;
  /** The profile picture as a data URL, or null to show the member's initial. */
  readonly avatarData: string | null;
  readonly href?: string;
  readonly className?: string;
}

/**
 * The account button shown in the top bar on every page. Shows the member's profile picture,
 * or their initial when they haven't chosen one.
 */
export function AccountPill({ label, avatarData, href = "/account", className = "" }: AccountPillProps) {
  return (
    <Link
      href={href}
      className={`${PILL} max-w-[10rem] sm:max-w-[14rem] ${className}`}
      title={label}
      aria-label={`Your account: ${label}`}
    >
      {avatarData ? (
        <Avatar name={label} imageData={avatarData} className="h-6 w-6 text-[10px]" />
      ) : (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10">
          <UserRound className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
      <span className="hidden min-w-0 truncate sm:inline">{label}</span>
    </Link>
  );
}