import { LogOut } from "lucide-react";
import { connection } from "next/server";
import { AccountPill } from "@/components/auth/AccountPill";
import { signOutFromHome } from "@/lib/auth/actions";
import { getAccountNames } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";

/** Shared style for the Community header buttons. Exported because the Community page uses it too. */
export const NAV_BUTTON =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white sm:px-4";

/** Account button and log-out for the Community header. Shows the member's profile picture. */
export async function AccountChip() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) return null;

  const names = await getAccountNames(viewer.id);
  const displayName = names.displayName ?? names.fullName?.trim() ?? "Member";

  return (
    <div className="flex max-w-full items-center gap-2">
      <AccountPill label={displayName} avatarData={names.avatarData} />

      <form action={signOutFromHome}>
        <button type="submit" className={NAV_BUTTON} aria-label="Log out">
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </form>
    </div>
  );
}