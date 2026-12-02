"use client";

import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { endPenPalAction, joinPenPalAction, type SocialResult } from "@/app/community/social/actions";

export function PenPalControls({ state }: { readonly state: "none" | "waiting" | "matched" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (state !== "waiting") return;
    const timer = window.setInterval(() => router.refresh(), 15_000);
    return () => window.clearInterval(timer);
  }, [state, router]);

  function run(action: () => Promise<SocialResult>, confirmText?: string): void {
    if (confirmText && !window.confirm(confirmText)) return;
    start(async () => {
      const result = await action();
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {state === "none" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => joinPenPalAction())}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] px-6 py-2.5 text-sm font-semibold text-[#2a1f4a] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-50"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Find me a pen pal
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            run(
              () => endPenPalAction(),
              "End this pen pal friendship? Your letters with them will be removed for both of you.",
            )
          }
          className="rounded-full border border-white/15 px-5 py-2 text-sm text-white/75 transition hover:bg-white/10 disabled:opacity-50"
        >
          {state === "waiting" ? "Stop looking" : "End friendship"}
        </button>
      )}
      {message ? (
        <p role="status" className="text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}