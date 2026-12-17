"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { convertPointsAction } from "@/app/community/shop/convertActions";

interface ConvertPointsProps {
  readonly points: number;
  readonly coins: number;
  readonly convertedToday: number;
  readonly pointsPerCoin: number;
  readonly maxPerDay: number;
}

/** Converts available points to coins. Shows the coin balance and the daily limit state. */
export function ConvertPoints({ points, coins, convertedToday, pointsPerCoin, maxPerDay }: ConvertPointsProps) {
  const router = useRouter();
  const [amountInput, setAmountInput] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const limitReached = convertedToday >= maxPerDay;
  const max = Math.max(0, Math.min(Math.floor(points / pointsPerCoin), maxPerDay - convertedToday));

  if (max < 1) {
    return (
      <div className="space-y-2 rounded-2xl border border-white/10 bg-[#241a40]/70 p-4">
        <p className="font-semibold text-white">Convert points to coins</p>
        <p className="text-sm text-white/60">Available points: {points}</p>
        <p className="text-sm text-[#b5f5da]">Coin balance: {coins}</p>
        <p className="text-sm text-white/50">
          {limitReached
            ? "Daily limit reached. Come back tomorrow to convert more."
            : `You need ${pointsPerCoin} available points for one coin.`}
        </p>
      </div>
    );
  }

  const amount = Math.min(Math.max(1, Math.floor(amountInput)), max);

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
      <p className="text-sm text-[#b5f5da]">Coin balance: {coins}</p>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="number"
          min={1}
          max={max}
          value={amount}
          onChange={(event) => setAmountInput(Number(event.target.value))}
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
      <p className="text-xs text-white/45">
        You can convert up to {max} coin{max === 1 ? "" : "s"} now.
      </p>
      {message ? (
        <p role="status" className="text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}