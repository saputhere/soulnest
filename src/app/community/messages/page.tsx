import Link from "next/link";
import { Suspense } from "react";
import { MessagesContent } from "./MessagesContent";

const NAV_LINK =
  "inline-flex items-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function MessagesPage() {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-2xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Messages" className="flex items-center justify-between">
          <Link href="/community" className={NAV_LINK}>
            ← Community
          </Link>
        </nav>
        <h1 className="mt-10 font-serif text-4xl text-white">Messages</h1>
        <Suspense fallback={<div className="mt-8 h-48 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <MessagesContent />
        </Suspense>
      </div>
    </div>
  );
}