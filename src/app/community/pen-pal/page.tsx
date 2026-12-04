import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { PenPalOfficeContent } from "./PenPalOfficeContent";

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function PenPalPage() {
  return (
    <div className="dark relative min-h-dvh overflow-hidden bg-[#1e1638] text-ink">
      <div className="absolute inset-0">
        <Suspense fallback={<div className="h-dvh animate-pulse bg-white/5" aria-busy="true" />}>
          <PenPalOfficeContent />
        </Suspense>
      </div>
      <nav aria-label="Pen pal office" className="absolute left-5 top-5 z-20 sm:left-8 sm:top-8">
        <Link href="/" className={NAV_LINK}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Home
        </Link>
      </nav>
    </div>
  );
}