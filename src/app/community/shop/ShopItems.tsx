"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buyWithCoinsAction } from "@/app/community/shop/actions";

export interface ShopItem {
  readonly key: string;
  readonly label: string;
  readonly price: number;
  readonly owned: boolean;
}

interface ShopItemsProps {
  readonly items: readonly ShopItem[];
  readonly balance: number;
}

/** The shop list. Each item shows its price and a Buy button, which is off when the item is owned or the balance is too low. */
export function ShopItems({ items, balance }: ShopItemsProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function buy(item: ShopItem): void {
    setMessage(null);
    start(async () => {
      const result = await buyWithCoinsAction(item.key);
      setMessage(result.message);
      if (result.status === "ok") router.refresh();
    });
  }

  if (items.length === 0) {
    return (
      <p className="rounded-3xl border border-dashed border-white/15 p-8 text-center text-sm text-white/55">
        Nothing is for sale with coins yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {items.map((item) => {
          const canAfford = balance >= item.price;
          return (
            <li
              key={item.key}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#241a40]/70 p-4"
            >
              <div>
                <p className="font-semibold text-white">{item.label}</p>
                <p className="text-xs text-white/50">{item.price} coins</p>
              </div>
              {item.owned ? (
                <span className="rounded-full bg-[#b5f5da]/15 px-4 py-2 text-xs font-semibold text-[#b5f5da]">
                  Owned
                </span>
              ) : (
                <button
                  type="button"
                  disabled={pending || !canAfford}
                  onClick={() => buy(item)}
                  className="rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-2 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-40"
                >
                  {canAfford ? "Buy" : "Not enough coins"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {message ? (
        <p role="status" className="text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}