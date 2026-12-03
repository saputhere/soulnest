import Link from "next/link";
import { Suspense } from "react";
import { VerifyContent } from "./VerifyContent";

interface PageProps {
  readonly searchParams: Promise<{ token?: string; status?: string }>;
}

export default function VerifyEmailPage({ searchParams }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <VerifyContent searchParams={searchParams} />
        </Suspense>
        <Link href="/" className="mt-8 text-center text-sm text-white/55 hover:text-white">
          Back to SoulNest
        </Link>
      </div>
    </div>
  );
}