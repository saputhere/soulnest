"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { convertPointsAction } from "@/app/community/shop/convertActions";

interface ConvertPointsProps {
  readonly points: number;
  readonly convertedToday: number;
  readonly pointsPerCoin: number;
  readonly maxPerDay: number;
}

/** Lets the member choose how many coins to convert, within their points and today's limit. */
export function ConvertPoints({ points, convertedToday, pointsPerCoin, maxPerDay }: ConvertPointsProps) {
  const router = useRouter();
  const [coins, setCoins] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const affordable = Math.floor(points / pointsPerCoin);
  const left = Math.max(0, maxPerDay - convertedToday);
  const max = Math.min(affordable, left);

  if (max < 1) {
    return (
      <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-white/60">
        {left === 0
          ? "You've reached today's coin limit. Come back tomorrow."
          : `You need ${pointsPerCoin} points for one coin. Fly a level to earn more.`}
      </p>
    );
  }

  const amount = Math.min(Math.max(1, coins), max);

  function convert(): void {
    setMessage(null);
    start(async () => {
      const result = await convertPointsAction(amount);
      setMessage(result.message);
      if (result.status === "ok") router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-[#241a40]/70 p-4">
      <p className="font-semibold text-white">Convert points to coins</p>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="number"
          min={1}
          max={max}
          value={amount}
          onChange={(event) => setCoins(Number(event.target.value))}
          aria-label="Coins to convert"
          className="w-24 rounded-xl border border-white/15 bg-[#1e1638]/80 px-3 py-2 text-sm text-white"
        />
        <button
          type="button"
          disabled={pending}
          onClick={convert}
          className="rounded-full bg-gradient-to-r from-[#b5f5da] to-[#cfeaff] px-5 py-2 text-sm font-semibold text-[#2a1f4a] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-40"
        >
          {pending ? "Converting..." : `Convert for ${amount * pointsPerCoin} points`}
        </button>
      </div>
      <p className="text-xs text-white/45">You can convert up to {max} coin{max === 1 ? "" : "s"} now.</p>
      {message ? (
        <p role="status" className="text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}