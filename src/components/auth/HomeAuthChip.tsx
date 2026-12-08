import Link from "next/link";
import { connection } from "next/server";
import { LogOut, Shield, UserRound } from "lucide-react";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { NotificationSlot } from "@/components/notifications/NotificationSlot";
import { signOutFromHome } from "@/lib/auth/actions";
import { getAccountNames } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";

// Compact on phones (smaller padding), roomier from the `sm` breakpoint up.
const PILL =
  "inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-white/85 backdrop-blur transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4";

export async function HomeAuthChip() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) return <AuthDialog redirectTo="/" />;

  const names = await getAccountNames(viewer.id);
  // Use || (not ??) so an empty-string name still falls back to the next option.
  const label = names.displayName?.trim() || names.fullName?.trim() || "Member";

  return (
    // flex-wrap: if the row is too wide for a phone it wraps instead of squeezing the name away.
    <div className="flex max-w-full flex-wrap items-center justify-end gap-1.5 sm:flex-nowrap sm:gap-2">
      <LiveRefresh />
      <NotificationSlot />

      {viewer.isAdmin ? (
        <Link href="/admin" className={PILL} aria-label="Admin">
          <Shield className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Admin</span>
        </Link>
      ) : null}

      {/* shrink-0 + fixed max width on the text: the name can truncate but never collapse to nothing. */}
      <Link href="/account" className={PILL} title={label} aria-label={`Account: ${label}`}>
        {names.avatarData ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={names.avatarData} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
        ) : (
          <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="inline-block max-w-[6rem] truncate whitespace-nowrap text-white/90 min-[400px]:max-w-[8rem] sm:max-w-[10rem]">
          {label}
        </span>
      </Link>

      <form action={signOutFromHome} className="shrink-0">
        <button type="submit" className={PILL} aria-label="Log out">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </form>
    </div>
  );
}