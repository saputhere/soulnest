import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { PartnerMailContent } from "./PartnerMailContent";

interface PageProps {
  readonly params: Promise<{ partnerId: string }>;
}

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function PartnerMailPage({ params }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-2xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Pen pal letters" className="flex items-center justify-between">
          <Link href="/community/pen-pal" className={NAV_LINK}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Pen pals
          </Link>
        </nav>
        <div className="mt-8">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
            <PartnerMailContent params={params} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}