import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { Suspense } from "react";
import { PlanContent } from "./PlanContent";

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function PlanPage() {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-4xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Plan" className="flex items-center justify-between">
          <Link href="/" className={NAV_LINK}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
        </nav>

        <header className="mt-10">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ffd29a] to-[#ffb36b] text-[#3b1f3a] shadow-lg">
            <CalendarDays className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs uppercase tracking-[0.3em] text-white/50">Looking ahead</p>
          <h1 className="mt-2 font-serif text-4xl text-white sm:text-5xl">Plan a letter or gift</h1>
          <p className="mt-3 max-w-2xl text-white/65">
            Choose the day we should post it. Letters to yourself and gifts for life&apos;s moments both work the same
            way.
          </p>
        </header>

        <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <PlanContent />
        </Suspense>
      </div>
    </div>
  );
}