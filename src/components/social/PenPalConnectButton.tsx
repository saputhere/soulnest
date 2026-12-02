"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { connectPenPalAction } from "@/app/community/social/actions";

export function PenPalConnectButton({ partnerId, disabled }: { readonly partnerId: string; readonly disabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function connect(): void {
    start(async () => {
      const result = await connectPenPalAction(partnerId);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={connect}
        disabled={pending || disabled}
        className="rounded-full bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] px-4 py-2 text-xs font-semibold text-[#2a1f4a] shadow transition hover:-translate-y-0.5 disabled:opacity-40"
      >
        {pending ? "Connecting..." : "Write to them"}
      </button>
      {message ? <p className="text-xs text-[#b5f5da]">{message}</p> : null}
    </div>
  );
}