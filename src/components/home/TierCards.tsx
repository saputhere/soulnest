import { Check, Heart, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CommunityLink } from "@/components/auth/CommunityLink";
import { TIERS, type Tier, type TierId } from "@/lib/membership/tiers";

const PATREON_JOIN = "https://www.patreon.com/cw/soulnest";

const ACCENT: Record<Tier["id"], { ring: string; glow: string; badge: string; check: string }> = {
  free: {
    ring: "border-white/15",
    glow: "from-white/10",
    badge: "bg-white/10 text-white/80",
    check: "text-white/70",
  },
  seed: {
    ring: "border-[#cfeaff]/25",
    glow: "from-[#cfeaff]/20",
    badge: "bg-[#cfeaff]/15 text-[#cfeaff]",
    check: "text-[#cfeaff]",
  },
  heart: {
    ring: "border-[#b5f5da]/60 shadow-[0_0_60px_-12px_rgba(181,245,218,0.45)]",
    glow: "from-[#b5f5da]/25",
    badge: "bg-[#b5f5da]/20 text-[#b5f5da]",
    check: "text-[#b5f5da]",
  },
  keepsake: {
    ring: "border-[#ffd29a]/30",
    glow: "from-[#ffd29a]/20",
    badge: "bg-[#ffd29a]/15 text-[#ffe6bd]",
    check: "text-[#ffd29a]",
  },
};

const OUTLINE_BUTTON =
  "flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/15";

/** The button text for a paid tier, depending on what the viewer already has. */
function paidButtonLabel(tier: Tier, currentTier: TierId | null, signedIn: boolean): string {
  if (!signedIn || currentTier === null) return `Join ${tier.name} on Patreon`;
  if (currentTier === tier.id) return "Your plan";
  const order = TIERS.map((item) => item.id);
  const isHigher = order.indexOf(tier.id) > order.indexOf(currentTier);
  return isHigher ? `Upgrade to ${tier.name} on Patreon` : `Change to ${tier.name} on Patreon`;
}

interface TierCardProps {
  readonly tier: Tier;
  readonly featured: boolean;
  readonly currentTier: TierId | null;
  readonly signedIn: boolean;
}

function TierCard({ tier, featured, currentTier, signedIn }: TierCardProps) {
  const accent = ACCENT[tier.id];
  const isFree = tier.id === "free";
  const isCurrent = signedIn && currentTier === tier.id;
  const label = isFree ? "Start free" : paidButtonLabel(tier, currentTier, signedIn);

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-[2rem] border bg-[#241a40]/80 p-7 text-left backdrop-blur transition duration-300 hover:-translate-y-1 ${accent.ring} ${
        featured ? "md:-mt-4 md:mb-[-1rem] md:py-9" : ""
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${accent.glow} to-transparent`}
      />

      <div className="relative flex items-center justify-between gap-3">
        <h3 className="font-serif text-2xl text-white">{tier.name}</h3>
        <div className="flex flex-wrap justify-end gap-2">
          {featured ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${accent.badge}`}
            >
              <Heart className="h-3 w-3" aria-hidden="true" />
              Most loved
            </span>
          ) : null}
          {isCurrent ? (
            <span className="rounded-full bg-[#b5f5da]/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#b5f5da]">
              Your plan
            </span>
          ) : null}
        </div>
      </div>

      <p className="relative mt-4 flex items-baseline gap-1.5">
        <span className="font-serif text-5xl text-white">{isFree ? "Free" : `$${tier.priceUsd}`}</span>
        <span className="text-sm text-white/50">{isFree ? "no payment" : "USD / month"}</span>
      </p>

      <p className="relative mt-4 text-sm leading-relaxed text-white/65">{tier.summary}</p>

      <ul className="relative mt-6 flex-1 space-y-3">
        {tier.includes.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-white/80">
            <Check className={`mt-0.5 h-4 w-4 shrink-0 ${accent.check}`} aria-hidden="true" />
            <span className="flex-1">{item}</span>
          </li>
        ))}
      </ul>

      <div className="relative mt-8">
        {isFree ? (
          <Suspense fallback={<span className={`${OUTLINE_BUTTON} w-full opacity-60`}>Start free</span>}>
            <CommunityLink className={`${OUTLINE_BUTTON} w-full`} label="Start free" />
          </Suspense>
        ) : isCurrent ? (
          <span
            className="flex items-center justify-center rounded-full border border-[#b5f5da]/40 bg-[#b5f5da]/10 px-6 py-3 text-sm font-semibold text-[#b5f5da]"
            aria-label={`${tier.name} is your current plan`}
          >
            Your plan
          </span>
        ) : (
          <a
            href={PATREON_JOIN}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition hover:-translate-y-0.5 ${
              featured
                ? "bg-gradient-to-r from-[#b5f5da] to-[#cfeaff] text-[#2a1f4a] shadow-lg"
                : "border border-white/20 bg-white/10 text-white hover:bg-white/15"
            }`}
          >
            {label}
          </a>
        )}
      </div>
    </article>
  );
}

function CustomCard() {
  return (
    <article className="flex flex-col rounded-[2rem] border border-dashed border-white/20 bg-white/[0.03] p-7 text-left md:col-span-4">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ffd29a]/15 text-[#ffd29a]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-serif text-2xl text-white">Custom requests</h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
              Printed letters, Lomo cards, Polaroid-style prints, bookmarks, birthday and greeting cards, and
              customised postcards. Send with your name, or as &ldquo;From SoulNest&rdquo;. No subscription needed.
              Pay by bank transfer or PayPal after you get a quote.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Link
            href="/custom-requests"
            className="flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            See options
          </Link>
        </div>
      </div>
    </article>
  );
}

interface TierCardsProps {
  /** The viewer's current tier, or null when signed out. Passed from the server page. */
  readonly currentTier?: TierId | null;
  /** True when a member is signed in, even if their tier is Free. */
  readonly signedIn?: boolean;
}

/** Membership tiers and the custom request service, for the home page. */
export function TierCards({ currentTier = null, signedIn = false }: TierCardsProps) {
  const ordered = [...TIERS].sort((a, b) => a.priceUsd - b.priceUsd);

  return (
    <section id="tiers" aria-labelledby="tiers-heading" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-[#b5f5da]/80">Membership</p>
        <h2 id="tiers-heading" className="mt-3 font-serif text-4xl text-white sm:text-5xl">
          Choose the way you want to receive love
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/60">
          Start free and write, play, and connect. Free members get 3 pen pal letters, 3 pen pal requests, and 3
          follows each day. Paid memberships remove those daily limits and add handmade keepsakes.
        </p>
      </div>

      <div className="mt-14 grid items-stretch gap-6 md:grid-cols-4">
        {ordered.map((tier) => (
          <TierCard
            key={tier.id}
            tier={tier}
            featured={tier.id === "heart"}
            currentTier={currentTier}
            signedIn={signedIn}
          />
        ))}
        <CustomCard />
      </div>

      <p className="mt-10 text-center text-xs text-white/40">
        Memberships are billed monthly through Patreon. Custom requests are paid by bank transfer or PayPal.
      </p>
    </section>
  );
}