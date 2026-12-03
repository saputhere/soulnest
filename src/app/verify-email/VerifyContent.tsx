import { connection } from "next/server";
import { confirmEmailAction } from "@/lib/auth/actions";

interface VerifyContentProps {
  readonly searchParams: Promise<{ token?: string; status?: string }>;
}

const CARD = "rounded-[2rem] border border-white/10 bg-[#241a40]/80 p-8 text-center shadow-2xl backdrop-blur";

export async function VerifyContent({ searchParams }: VerifyContentProps) {
  await connection();
  const { token, status } = await searchParams;

  if (status === "ok") {
    return (
      <div className={CARD}>
        <h1 className="font-serif text-3xl text-white">Email verified</h1>
        <p className="mt-3 text-sm text-white/65">Thank you. You can log in now.</p>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className={CARD}>
        <h1 className="font-serif text-3xl text-white">This link isn&apos;t valid</h1>
        <p className="mt-3 text-sm text-white/65">It may have expired or been used already. Log in to request a new link.</p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className={CARD}>
        <h1 className="font-serif text-3xl text-white">Missing link</h1>
        <p className="mt-3 text-sm text-white/65">Open the link from your verification email.</p>
      </div>
    );
  }

  // A button, not an automatic check, so email scanners that open links can't use up the token.
  return (
    <div className={CARD}>
      <h1 className="font-serif text-3xl text-white">Confirm your email</h1>
      <p className="mt-3 text-sm text-white/65">Press the button to finish creating your SoulNest account.</p>
      <form action={confirmEmailAction} className="mt-6">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-7 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5">
          Verify my email
        </button>
      </form>
    </div>
  );
}