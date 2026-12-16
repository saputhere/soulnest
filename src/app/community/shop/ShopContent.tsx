import { connection } from "next/server";
import { ShopItems, type ShopItem } from "./ShopItems";
import { getViewer } from "@/lib/community/viewer";
import { getCoinPrices } from "@/lib/access/itemAccess";
import { listAdminCustomStamps, listAvatars } from "@/lib/library/libraryRepository";
import { STATIONERY, type Stationery } from "@/lib/penpal/slowMailRules";
import { STAMPS } from "@/lib/stamps/stampCatalog";
import { getBalance, purchasedKeys } from "@/lib/shop/coinRepository";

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

  const [prices, bought, balance, avatars, customStamps] = await Promise.all([
    getCoinPrices(),
    purchasedKeys(viewer.id),
    getBalance(viewer.id),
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
      <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm text-white/80">
        Your balance: <span className="font-semibold text-[#b5f5da]">{balance} coins</span>
      </p>
      <ShopItems items={items} balance={balance} />
    </div>
  );
}