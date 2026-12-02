import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { PeopleContent } from "./PeopleContent";

interface PageProps {
  readonly searchParams: Promise<{ q?: string }>;
}

const NAV_LINK =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white";

export default function PeoplePage({ searchParams }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="People" className="flex items-center justify-between">
          <Link href="/community" className={NAV_LINK}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Community
          </Link>
        </nav>

        <header className="mt-10">
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Find people</p>
          <h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">Members</h1>
          <p className="mt-3 max-w-xl text-white/65">
            Follow members you like. Public accounts follow straight away. Private accounts need to approve your
            request first.
          </p>
        </header>

        <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <PeopleContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}