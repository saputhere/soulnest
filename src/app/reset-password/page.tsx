import Link from "next/link";
import { Suspense } from "react";
import { ResetContent } from "./ResetContent";

interface PageProps {
  readonly searchParams: Promise<{ token?: string }>;
}

export default function ResetPasswordPage({ searchParams }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <ResetContent searchParams={searchParams} />
        </Suspense>
        <Link href="/" className="mt-8 text-center text-sm text-white/55 hover:text-white">
          Back to SoulNest
        </Link>
      </div>
    </div>
  );
}