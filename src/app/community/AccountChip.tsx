import Link from "next/link";
import { connection } from "next/server";
import { LogOut, UserRound } from "lucide-react";
import { NotificationSlot } from "@/components/notifications/NotificationSlot";
import { getMemberName } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { signInWithPatreon, signOutOfCommunity } from "./actions";

// Slightly tighter padding on phones, roomier from `sm` up. shrink-0 keeps buttons from being squeezed.
export const NAV_BUTTON =
  "inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white sm:px-4";

/** Notification bell, name, and sign-out for members. A sign-in button for visitors. */
export async function AccountChip() {
  await connection();

  const viewer = await getViewer();

  if (!viewer) {
    return (
      <form action={signInWithPatreon}>
        <button type="submit" className={NAV_BUTTON}>
          Sign in
        </button>
      </form>
    );
  }

  // || (not ??) so an empty-string name still falls back.
  const displayName = (await getMemberName(viewer.id))?.trim() || "New member";

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <NotificationSlot />

      {/* The name is always visible (truncated on small screens), with an icon so the button is never blank. */}
      <Link href="/account" className={NAV_BUTTON} title={displayName} aria-label={`Account: ${displayName}`}>
        <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="inline-block max-w-[5.5rem] truncate whitespace-nowrap min-[400px]:max-w-[8rem] sm:max-w-[10rem]">
          {displayName}
        </span>
      </Link>

      <form action={signOutOfCommunity} className="shrink-0">
        <button type="submit" className={NAV_BUTTON} aria-label="Sign out">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {/* Icon-only on phones to leave room for the name. */}
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </form>
    </div>
  );
}