import { getSql } from "@/lib/db";

/** The coin balance: the sum of every ledger row for this member. */
export async function getBalance(userId: string): Promise<number> {
  const sql = getSql();
  const rows = (await sql`
    SELECT coalesce(sum(amount), 0)::int AS balance FROM coin_ledger WHERE user_id = ${userId}::uuid
  `) as { balance: number }[];

  return rows[0]?.balance ?? 0;
}

/** The item keys this member has bought with coins. */
export async function purchasedKeys(userId: string): Promise<Set<string>> {
  const sql = getSql();
  const rows = (await sql`
    SELECT item_key FROM coin_purchases WHERE user_id = ${userId}::uuid
  `) as { item_key: string }[];

  return new Set(rows.map((row) => row.item_key));
}

/**
 * Buys an item in one statement. The purchase and the coin debit happen together, or not at all.
 * Returns "owned" if the member already has the item, and "insufficient" if their balance is too low.
 */
export async function buyItem(
  userId: string,
  itemKey: string,
  price: number,
): Promise<"bought" | "owned" | "insufficient"> {
  const sql = getSql();
  const rows = (await sql`
    WITH bal AS (
      SELECT coalesce(sum(amount), 0)::int AS b FROM coin_ledger WHERE user_id = ${userId}::uuid
    ),
    ok AS (
      SELECT 1 FROM bal WHERE b >= ${price}::int
    ),
    ins AS (
      INSERT INTO coin_purchases (user_id, item_key, price)
      SELECT ${userId}::uuid, ${itemKey}::text, ${price}::int FROM ok
      ON CONFLICT (user_id, item_key) DO NOTHING
      RETURNING item_key
    )
    INSERT INTO coin_ledger (user_id, amount, reason)
    SELECT ${userId}::uuid, ${-price}::int, 'Bought ' || ${itemKey}::text FROM ins
    RETURNING id
  `) as { id: string }[];

  if (rows.length > 0) return "bought";

  const owned = (await purchasedKeys(userId)).has(itemKey);
  return owned ? "owned" : "insufficient";
}