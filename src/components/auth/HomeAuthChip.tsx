import Link from "next/link";
import { connection } from "next/server";
import { LogOut, Shield, UserRound } from "lucide-react";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { NotificationSlot } from "@/components/notifications/NotificationSlot";
import { signOutFromHome } from "@/lib/auth/actions";
import { getAccountNames } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";

const PILL =
  "inline-flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-white/85 backdrop-blur transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4";

export async function HomeAuthChip() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) return <AuthDialog redirectTo="/" />;

  const names = await getAccountNames(viewer.id);
  const label = names.displayName ?? names.fullName?.trim() ?? "Member";

  return (
    <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
      <LiveRefresh />
      <NotificationSlot />

      {viewer.isAdmin ? (
        <Link href="/admin" className={`${PILL} shrink-0`}>
          <Shield className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Admin</span>
        </Link>
      ) : null}

      <Link href="/account" className={`${PILL} max-w-[10rem] sm:max-w-[14rem]`} title={label}>
        {names.avatarData ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={names.avatarData} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
        ) : (
          <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="min-w-0 truncate">{label}</span>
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