import { ArrowUpRight } from "lucide-react";

const PATREON_PAGE = "https://www.patreon.com/cw/soulnest";

/** Sends members to Patreon, where they can upgrade, downgrade, or cancel their membership. */
export function ChangePlanLink() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left">
      <p className="font-serif text-lg text-white">Your membership</p>
      <p className="mt-2 text-sm leading-relaxed text-white/60">
        To move from Seed to Heart or Keepsake, change your tier on Patreon. The new access appears here after you
        sign in again.
      </p>
      <a
        href={PATREON_PAGE}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
      >
        Change plan on Patreon
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}