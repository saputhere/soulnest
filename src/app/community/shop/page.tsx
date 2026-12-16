import Link from "next/link";
import { Suspense } from "react";
import { ShopContent } from "./ShopContent";

const NAV_LINK =
  "inline-flex items-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white";

export default function ShopPage() {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Shop" className="flex items-center justify-between gap-2">
          <Link href="/play" className={NAV_LINK}>
            ‹ Play
          </Link>
          <Link href="/account" className={NAV_LINK}>
            My account
          </Link>
        </nav>

        <h1 className="mt-8 font-serif text-4xl text-white">Coin shop</h1>
        <p className="mt-2 text-sm text-white/60">Fly to earn coins. Spend them on stamps, papers, and profile pictures.</p>

        <Suspense fallback={<div className="mt-8 h-48 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <ShopContent />
        </Suspense>
      </div>
    </div>
  );
}