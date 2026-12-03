"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordAction, type AuthFormState } from "@/lib/auth/actions";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/auth/schemas";
import { INPUT_BASE } from "@/components/ui/FormFields";

const INITIAL: AuthFormState = { status: "idle" };

export function ResetPasswordForm({ token }: { readonly token: string }) {
  const [state, formAction, isPending] = useActionState(resetPasswordAction, INITIAL);

  if (state.status === "ok") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#b5f5da]">{state.message}</p>
        <Link href="/" className="inline-flex rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3 text-sm font-semibold text-[#3b1f3a]">
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />

      <div>
        <label htmlFor="new-password" className="mb-1.5 block text-xs font-medium text-white/85">
          New password
        </label>
        <input id="new-password" name="password" type="password" required minLength={MIN_PASSWORD_LENGTH} maxLength={MAX_PASSWORD_LENGTH} autoComplete="new-password" className={INPUT_BASE} />
      </div>

      {state.status === "error" ? (
        <p role="status" className="text-sm text-rose-300">
          {state.message}
        </p>
      ) : null}

      <button type="submit" disabled={isPending} className="w-full rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-50">
        {isPending ? "Saving..." : "Save new password"}
      </button>
    </form>
  );
}