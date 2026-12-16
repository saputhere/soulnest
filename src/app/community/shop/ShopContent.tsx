import { connection } from "next/server";
import { ConvertPoints } from "./ConvertPoints";
import { ShopItems, type ShopItem } from "./ShopItems";
import { getViewer } from "@/lib/community/viewer";
import { getCoinPrices } from "@/lib/access/itemAccess";
import { listAdminCustomStamps, listAvatars } from "@/lib/library/libraryRepository";
import { STATIONERY, type Stationery } from "@/lib/penpal/slowMailRules";
import { STAMPS } from "@/lib/stamps/stampCatalog";
import { getBalance, purchasedKeys } from "@/lib/shop/coinRepository";
import {
  convertedCoinsToday,
  getPointsBalance,
  MAX_COINS_PER_DAY,
  POINTS_PER_COIN,
} from "@/lib/shop/pointsRepository";

export async function ShopContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <p className="mt-8 rounded-3xl border border-white/10 bg-[#241a40]/75 p-6 text-center text-white/80">
        Sign in to visit the shop.
      </p>
    );
  }

  const [prices, bought, balance, points, convertedToday, avatars, customStamps] = await Promise.all([
    getCoinPrices(),
    purchasedKeys(viewer.id),
    getBalance(viewer.id),
    getPointsBalance(viewer.id),
    convertedCoinsToday(viewer.id),
    listAvatars(),
    listAdminCustomStamps(),
  ]);

  function labelFor(key: string): string {
    if (key.startsWith("paper:")) {
      const id = key.slice("paper:".length) as Stationery;
      return STATIONERY[id]?.label ?? id;
    }
    if (key.startsWith("stamp:custom:")) {
      const id = key.slice("stamp:custom:".length);
      return customStamps.find((stamp) => stamp.id === id)?.label ?? "Uploaded stamp";
    }
    if (key.startsWith("stamp:")) {
      const id = key.slice("stamp:".length);
      return STAMPS.find((stamp) => stamp.id === id)?.label ?? id;
    }
    if (key.startsWith("avatar:")) {
      const id = key.slice("avatar:".length);
      return avatars.find((avatar) => avatar.id === id)?.label ?? "Profile picture";
    }
    return key;
  }

  const items: ShopItem[] = [...prices.entries()]
    .map(([key, price]) => ({ key, label: labelFor(key), price, owned: bought.has(key) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm text-white/80">
          Coins: <span className="font-semibold text-[#b5f5da]">{balance}</span>
        </p>
        <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm text-white/80">
          Points: <span className="font-semibold text-[#ffd29a]">{points}</span>
          <span className="block text-xs text-white/45">
            {POINTS_PER_COIN} points = 1 coin · {convertedToday} of {MAX_COINS_PER_DAY} coins converted today
          </span>
        </p>
      </div>

      <ConvertPoints
        points={points}
        convertedToday={convertedToday}
        pointsPerCoin={POINTS_PER_COIN}
        maxPerDay={MAX_COINS_PER_DAY}
      />

      <ShopItems items={items} balance={balance} />
    </div>
  );
}