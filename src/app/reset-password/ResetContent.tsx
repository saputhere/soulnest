import { connection } from "next/server";
import { ResetPasswordForm } from "./ResetPasswordForm";

interface ResetContentProps {
  readonly searchParams: Promise<{ token?: string }>;
}

export async function ResetContent({ searchParams }: ResetContentProps) {
  await connection();
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="rounded-[2rem] border border-white/10 bg-[#241a40]/80 p-8 text-center shadow-2xl">
        <h1 className="font-serif text-3xl text-white">Missing link</h1>
        <p className="mt-3 text-sm text-white/65">Open the reset link from your email.</p>
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] border border-white/10 bg-[#241a40]/80 p-8 shadow-2xl backdrop-blur">
      <h1 className="font-serif text-3xl text-white">Choose a new password</h1>
      <p className="mt-2 text-sm text-white/60">At least 8 characters, with a letter and a number.</p>
      <div className="mt-6">
        <ResetPasswordForm token={token} />
      </div>
    </div>
  );
}