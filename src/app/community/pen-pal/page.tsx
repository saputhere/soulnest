import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { PenPalOfficeContent } from "./PenPalOfficeContent";

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function PenPalPage() {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Pen pal office" className="flex items-center justify-between">
          <Link href="/" className={NAV_LINK}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
        </nav>

        <header className="mt-10">
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Pen pal office</p>
          <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">Your desk</h1>
          <p className="mt-3 max-w-2xl text-white/65">
            Slow letters arrive in your letter box. Pick a pen pal from the shelf to write back.
          </p>
        </header>

        <div className="mt-10">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-[2.5rem] bg-white/5" aria-busy="true" />}>
            <PenPalOfficeContent />
          </Suspense>
        </div>
      </div>
    </div>
  );
}