import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { PenPalAccountContent } from "./PenPalAccountContent";

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white";

export default function PenPalAccountPage() {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-6 sm:pt-8">
        <Link href="/account" className={NAV_LINK}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          My account
        </Link>

        <header className="mt-8">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/50">
            <Mail className="h-4 w-4 text-[#b5f5da]" aria-hidden="true" />
            Pen pal account
          </p>
          <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">Your pen pal profile</h1>
          <p className="mt-3 text-white/60">
            Your postal code lets us show how long letters take. Your home address and phone stay hidden until you
            switch them on, and then only accepted pen pals can see them.
          </p>
        </header>

        <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <PenPalAccountContent />
        </Suspense>
      </div>
    </div>
  );
}