import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { PenPalContent } from "./PenPalContent";

interface PageProps {
  readonly searchParams: Promise<{ q?: string }>;
}

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function PenPalPage({ searchParams }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Pen pals" className="flex items-center justify-between">
          <Link href="/community" className={NAV_LINK}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Community
          </Link>
        </nav>

        <header className="mt-10">
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Slow letters</p>
          <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">Pen pals</h1>
          <p className="mt-3 max-w-2xl text-white/65">
            Connect with members you&apos;d like to write to. You both approve the connection, then you choose what
            to share.
          </p>
        </header>

        <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <PenPalContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}