import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { BackgroundMusic } from "@/components/audio/BackgroundMusic";
import { HomeAuthChip } from "@/components/auth/HomeAuthChip";
import { HomeHeader } from "@/components/layout/HomeHeader";
import { FeatureHub } from "@/components/home/FeatureHub";
import { PatreonPostsSection } from "@/components/home/PatreonPostsSection";
import { MembershipTiers } from "@/components/home/MembershipTiers";
import { CopyrightYear } from "@/components/marketing/CopyrightYear";
import { UniverseBackground } from "@/components/universe/UniverseBackground";
import { siteContent } from "@/content/siteContent";
import { CommunityLink } from "@/components/auth/CommunityLink";
import { CommunityTile } from "@/components/home/CommunityTile";

/**
 * Background opacity for each panel. The number is the opacity percentage:
 * 70 is quite dark, 45 is clearly see-through, 30 is very light.
 * Change the number here to adjust that panel only.
 */
const EXPLORE_PANEL_OPACITY = 30;
const MEMBERSHIP_PANEL_OPACITY = 30;

/** Shared panel shape. The background opacity is added from the constants above. */
const PANEL_BASE =
  "w-[90%] rounded-3xl border border-white/10 px-5 py-6 shadow-2xl backdrop-blur-md sm:px-8 sm:py-8";

const EXPLORE_PANEL = `${PANEL_BASE} bg-[#140f2a]/${EXPLORE_PANEL_OPACITY}`;
const MEMBERSHIP_PANEL = `${PANEL_BASE} bg-[#140f2a]/${MEMBERSHIP_PANEL_OPACITY}`;

/** Soft shadow for headings placed directly on the background. */
const TEXT_SHADOW = "[text-shadow:0_2px_14px_rgba(10,6,24,0.85)]";

export default function HomePage() {
  return (
    <div className="dark relative min-h-dvh bg-canvas text-ink">
      <UniverseBackground />

      {/* Music player sits outside the header and menu, so it keeps playing on every screen size. */}
      <div className="fixed bottom-4 left-4 z-40">
        <BackgroundMusic />
      </div>

      <div className="relative z-10 flex min-h-dvh flex-col">
        <HomeHeader
          logo={<Logo height={48} />}
          account={
            <Suspense fallback={<div className="h-10 w-36 animate-pulse rounded-full bg-white/5" aria-hidden="true" />}>
              <HomeAuthChip />
            </Suspense>
          }
          communityLink={
            <Suspense fallback={null}>
              <CommunityLink
                className="block rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                label="Community"
              />
            </Suspense>
          }
        />

        <main className="flex w-full flex-col items-center px-4 pb-12 pt-14 text-center sm:px-6">
          {/* 1. Tagline and the SoulNest description. */}
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-raised/70 px-4 py-1.5 text-sm font-medium text-ink-muted backdrop-blur">
            <span className="h-2 w-2 animate-pulse rounded-full bg-gold-strong" aria-hidden="true" />
            {siteContent.hero.badge}
          </span>

          <h1
            className={`mt-6 w-[90%] font-serif text-4xl font-semibold leading-[1.08] text-ink sm:text-5xl lg:text-6xl ${TEXT_SHADOW}`}
          >
            {siteContent.hero.headline}
          </h1>

          <p className={`mt-5 w-[90%] text-sm leading-relaxed text-ink sm:text-base ${TEXT_SHADOW}`}>
            SoulNest is a slow pen pal community from Sri Lanka. Write letters on paper you choose, send them to a pen
            pal you have chosen, and wait for a reply that is worth the wait. Each membership also brings handmade
            keepsakes to your door, including bookmarks, postcards, Lomo cards, and printed prints, packed by hand.
          </p>

          {/* 2. Explore SoulNest and the community, play, pen pal, and other cards. */}
          <section aria-labelledby="explore-heading" className={`mt-10 ${EXPLORE_PANEL}`}>
            <h2 id="explore-heading" className="font-serif text-2xl text-white sm:text-3xl">
              Explore SoulNest
            </h2>
            <p className="mt-1 text-xs text-white/60 sm:text-sm">Everything you can open today.</p>

            <div className="mt-6">
              <FeatureHub
                communityTile={
                  <Suspense fallback={<div className="h-60 animate-pulse rounded-3xl bg-white/5" aria-hidden="true" />}>
                    <CommunityTile />
                  </Suspense>
                }
              />
            </div>
          </section>

          {/* 3. Subscription button, then the membership text. */}
          {/* Goes to the membership tiers on this page. Payment happens on Patreon from the tier cards. */}
          <a
            href="#tiers"
            className="mt-10 rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-8 py-4 text-base font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {siteContent.hero.primaryCta}
          </a>

          <div className={`mt-10 ${MEMBERSHIP_PANEL}`}>
            <p className="font-serif text-xl text-white sm:text-2xl">
              Memberships from $6 USD a month, through Patreon
            </p>
            <p className="mt-3 text-left text-sm leading-relaxed text-white/75 sm:text-center sm:text-base md:text-lg">
              Every month, something made slowly arrives just for you. Start with letters and play, grow into a handmade
              box, and let each season bring a little more care to your door. Choose the tier that fits your heart, and
              take your time to see what each one holds.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="mx-auto mt-14 h-96 w-[90%] animate-pulse rounded-[2rem] bg-white/5" aria-hidden="true" />
            }
          >
            <MembershipTiers />
          </Suspense>
        </main>

        <Suspense fallback={null}>
          <PatreonPostsSection />
        </Suspense>

        <footer className="flex flex-col items-center gap-2 pb-6 pt-4 text-xs text-ink-muted">
          <p className={TEXT_SHADOW}>{siteContent.footer.tagline}</p>
          <nav aria-label="Legal and security" className="flex flex-wrap justify-center gap-4">
            <Link href="/security" className="underline-offset-4 hover:text-white hover:underline">
              Security and privacy
            </Link>
            <Link href="/privacy" className="underline-offset-4 hover:text-white hover:underline">
              Privacy policy
            </Link>
            <Link href="/terms" className="underline-offset-4 hover:text-white hover:underline">
              Terms of use
            </Link>
          </nav>
          <nav aria-label="More from SoulNest" className="mx-auto mt-12 flex w-[90%] flex-wrap justify-center gap-4 text-sm">
            <a href="/pen-pals" className="text-[#b5f5da] underline-offset-4 hover:underline">
              Slow letters and pen pals
            </a>
            <a href="/printing" className="text-[#b5f5da] underline-offset-4 hover:underline">
              Printed cards and posted keepsakes
            </a>
            <a href="/custom-requests" className="text-[#b5f5da] underline-offset-4 hover:underline">
              Custom requests
            </a>
          </nav>
          <p>
            © <CopyrightYear /> {siteContent.brand.name}
          </p>
        </footer>
      </div>
    </div>
  );
}