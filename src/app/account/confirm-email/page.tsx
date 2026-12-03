import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { confirmEmailChangeAction } from "@/app/account/profileActions";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";

interface PageProps {
  readonly searchParams: Promise<{ token?: string; status?: string }>;
}

const CARD = "rounded-[2rem] border border-white/10 bg-[#241a40]/80 p-8 text-center shadow-2xl backdrop-blur";

async function ConfirmContent({ searchParams }: PageProps) {
  await connection();
  const { token, status } = await searchParams;

  if (status === "ok") {
    return (
      <div className={CARD}>
        <h1 className="font-serif text-3xl text-white">Email updated</h1>
        <p className="mt-3 text-sm text-white/65">Your new address is now the one you sign in with.</p>
      </div>
    );
  }
  if (status === "taken") {
    return (
      <div className={CARD}>
        <h1 className="font-serif text-3xl text-white">Address already in use</h1>
        <p className="mt-3 text-sm text-white/65">Another account uses that email. Request a change to a different address.</p>
      </div>
    );
  }
  if (!token || status === "invalid") {
    return (
      <div className={CARD}>
        <h1 className="font-serif text-3xl text-white">This link isn&apos;t valid</h1>
        <p className="mt-3 text-sm text-white/65">It may have expired or been used already. Request a new change from your account.</p>
      </div>
    );
  }

  return (
    <div className={CARD}>
      <h1 className="font-serif text-3xl text-white">Confirm your new email</h1>
      <p className="mt-3 text-sm text-white/65">Press the button to make this your sign-in email.</p>
      <form action={confirmEmailChangeAction} className="mt-6">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className={BTN_PRIMARY}>
          Confirm change
        </button>
      </form>
    </div>
  );
}

export default function ConfirmEmailPage({ searchParams }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
          <ConfirmContent searchParams={searchParams} />
        </Suspense>
        <Link href="/account" className="mt-8 text-center text-sm text-white/55 hover:text-white">
          Back to my account
        </Link>
      </div>
    </div>
  );
}