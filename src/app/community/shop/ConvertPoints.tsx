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

/** Converts available points to coins. Only the points the member has available are used. */
export function ConvertPoints({ points, convertedToday, pointsPerCoin, maxPerDay }: ConvertPointsProps) {
  const router = useRouter();
  const [coins, setCoins] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const max = Math.max(
    0,
    Math.min(Math.floor(points / pointsPerCoin), maxPerDay - convertedToday),
  );

  if (max < 1) {
    return (
      <div className="space-y-2 rounded-2xl border border-white/10 bg-[#241a40]/70 p-4">
        <p className="font-semibold text-white">Convert points to coins</p>
        <p className="text-sm text-white/60">Available points: {points}</p>
        <p className="text-sm text-white/50">
          {convertedToday >= maxPerDay
            ? "Daily coin limit reached. Come back tomorrow."
            : `You need ${pointsPerCoin} available points for one coin.`}
        </p>
      </div>
    );
  }

  const amount = Math.min(Math.max(1, Math.floor(coins)), max);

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
      <p className="text-sm text-white/60">Available points: {points}</p>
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
          {pending ? "Converting..." : `Convert ${amount * pointsPerCoin} points`}
        </button>
      </div>
      {message ? (
        <p role="status" className="text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}