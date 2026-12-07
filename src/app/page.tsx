import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { BackgroundMusic } from "@/components/audio/BackgroundMusic";
import { HomeAuthChip } from "@/components/auth/HomeAuthChip";
import { HomeHeader } from "@/components/layout/HomeHeader";
import { FeatureHub } from "@/components/home/FeatureHub";
import { PatreonPostsSection } from "@/components/home/PatreonPostsSection";
import { TierCards } from "@/components/home/TierCards";
import { CopyrightYear } from "@/components/marketing/CopyrightYear";
import { UniverseBackground } from "@/components/universe/UniverseBackground";
import { siteContent } from "@/content/siteContent";
import { CommunityLink } from "@/components/auth/CommunityLink";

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

        <main className="flex flex-col items-center px-6 pb-12 pt-14 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-raised/60 px-4 py-1.5 text-sm font-medium text-ink-muted backdrop-blur">
            <span className="h-2 w-2 animate-pulse rounded-full bg-gold-strong" aria-hidden="true" />
            {siteContent.hero.badge}
          </span>

          <h1 className="mt-6 max-w-3xl font-serif text-4xl font-semibold leading-[1.08] text-ink sm:text-5xl lg:text-6xl">
            {siteContent.hero.headline}
          </h1>

          <p className="mx-auto mt-5 max-w-4xl text-base leading-relaxed text-ink-muted sm:text-lg">
            {siteContent.hero.subheadline}
          </p>

          {/* Goes to the membership tiers on this page. Payment happens on Patreon from the tier cards. */}
          <a
            href="#tiers"
            className="mt-8 rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-8 py-4 text-base font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {siteContent.hero.primaryCta}
          </a>

          <div className="mx-auto mt-10 max-w-2xl">
            <p className="font-serif text-xl text-white sm:text-2xl">Memberships from $6 USD a month, through Patreon</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              Every month, something made slowly arrives just for you. Start with letters and play, grow into a
              handmade box, and let each season bring a little more care to your door. Choose the tier that fits
              your heart, and take your time to see what each one holds.
            </p>
          </div>

          <section aria-labelledby="explore-heading" className="mt-16 w-full max-w-6xl">
            <h2 id="explore-heading" className="font-serif text-2xl text-white sm:text-3xl">
              Explore SoulNest
            </h2>
            <p className="mt-2 text-sm text-white/55">Everything you can open today.</p>
            <div className="mt-8">
              <FeatureHub
                communityTile={
                  <Suspense fallback={null}>
                    <CommunityLink
                      className="group relative flex h-full min-h-60 flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 text-left shadow-xl backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-white/25 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-white"
                      label="Community"
                    />
                  </Suspense>
                }
              />
            </div>
          </section>

          <div className="w-full">
            <TierCards />
          </div>
        </main>

        <Suspense fallback={null}>
          <PatreonPostsSection />
        </Suspense>

        <footer className="flex flex-col items-center gap-2 pb-6 pt-4 text-xs text-ink-muted">
          <p>{siteContent.footer.tagline}</p>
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
          <nav aria-label="More from SoulNest" className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-4 text-sm">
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