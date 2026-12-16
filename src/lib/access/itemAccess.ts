import { getSql } from "@/lib/db";
import { isRule, type AccessRule } from "./accessRules";

/** Highest price an admin can set for an item, in coins. */
export const MAX_COIN_PRICE = 100000;

/** Permission overrides set in the admin panel. Items without a row use their built-in rule. */
export async function getOverrides(): Promise<Map<string, AccessRule>> {
  const sql = getSql();
  const rows = (await sql`SELECT item_key, min_tier FROM item_access`) as { item_key: string; min_tier: string }[];

  const map = new Map<string, AccessRule>();
  for (const row of rows) {
    if (isRule(row.min_tier)) map.set(row.item_key, row.min_tier);
  }
  return map;
}

/** Coin prices for items that are sold with coins. Only items with a price set are returned. */
export async function getCoinPrices(): Promise<Map<string, number>> {
  const sql = getSql();
  const rows = (await sql`
    SELECT item_key, coin_price FROM item_access
    WHERE min_tier = 'coins' AND coin_price IS NOT NULL
  `) as { item_key: string; coin_price: number }[];

  return new Map(rows.map((row) => [row.item_key, row.coin_price]));
}

/** The coin price for one item, or null if it isn't sold with coins. */
export async function getCoinPrice(key: string): Promise<number | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT coin_price FROM item_access
    WHERE item_key = ${key}::text AND min_tier = 'coins' AND coin_price IS NOT NULL
  `) as { coin_price: number }[];

  return rows[0]?.coin_price ?? null;
}

/** Sets or clears one override. Passing null returns the item to its built-in rule. Leaving Coins clears the price. */
export async function setOverride(key: string, rule: AccessRule | null): Promise<void> {
  const sql = getSql();
  if (rule === null) {
    await sql`DELETE FROM item_access WHERE item_key = ${key}::text`;
    return;
  }

  await sql`
    INSERT INTO item_access (item_key, min_tier)
    VALUES (${key}::text, ${rule}::text)
    ON CONFLICT (item_key) DO UPDATE
      SET min_tier = EXCLUDED.min_tier,
          coin_price = CASE WHEN EXCLUDED.min_tier = 'coins' THEN item_access.coin_price ELSE NULL END,
          updated_at = now()
  `;
}

/** Sets the price for an item that is already set to Coins. Returns false if it isn't set to Coins. */
export async function setCoinPrice(key: string, price: number): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE item_access
    SET coin_price = ${price}::int, updated_at = now()
    WHERE item_key = ${key}::text AND min_tier = 'coins'
    RETURNING item_key
  `) as { item_key: string }[];

  return rows.length > 0;
}