import { getSql } from "@/lib/db";
import { isRule, type AccessRule } from "./accessRules";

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

/** Sets or clears one override. Passing null returns the item to its built-in rule. */
export async function setOverride(key: string, rule: AccessRule | null): Promise<void> {
  const sql = getSql();
  if (rule === null) {
    await sql`DELETE FROM item_access WHERE item_key = ${key}::text`;
    return;
  }
  await sql`
    INSERT INTO item_access (item_key, min_tier)
    VALUES (${key}::text, ${rule}::text)
    ON CONFLICT (item_key) DO UPDATE SET min_tier = EXCLUDED.min_tier, updated_at = now()
  `;
}