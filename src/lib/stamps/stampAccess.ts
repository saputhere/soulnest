import { ruleAllows } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { accessFor } from "@/lib/penpal/paperRepository";
import { listActiveCustomStamps } from "@/lib/library/libraryRepository";
import { purchasedKeys } from "@/lib/shop/coinRepository";
import { customStampId, customStampKey } from "@/lib/stamps/customStampIds";
import { STAMPS } from "@/lib/stamps/stampCatalog";
import { ownedStampIds } from "@/lib/stamps/stampRepository";

/**
 * Every stamp id the viewer may use: built-in stamps (earned, or set in the admin panel) and
 * uploaded stamps. Stamps set to Coins count only after the member has bought them. Admins get everything.
 */
export async function ownedStampsFor(viewerId: string): Promise<string[]> {
  const access = await accessFor(viewerId);
  const [overrides, earned, customs, bought] = await Promise.all([
    getOverrides(),
    ownedStampIds(viewerId),
    listActiveCustomStamps(),
    purchasedKeys(viewerId),
  ]);

  const earnedSet = new Set<string>(earned);
  const owned: string[] = [];

  for (const stamp of STAMPS) {
    const key = `stamp:${stamp.id}`;
    const rule = overrides.get(key);
    let allowed: boolean;
    if (access.isAdmin) allowed = true;
    else if (rule === "coins") allowed = bought.has(key);
    else if (rule) allowed = ruleAllows(rule, access);
    else allowed = earnedSet.has(stamp.id);
    if (allowed) owned.push(stamp.id);
  }

  for (const custom of customs) {
    const key = customStampKey(custom.id);
    const rule = overrides.get(key) ?? "free";
    const allowed = rule === "coins" ? access.isAdmin || bought.has(key) : ruleAllows(rule, access);
    if (allowed) owned.push(customStampId(custom.id));
  }

  return owned;
}

/** The uploaded stamps the viewer may use, shaped for the letter studio. */
export async function allowedCustomStamps(viewerId: string): Promise<{ id: string; label: string }[]> {
  const [owned, customs] = await Promise.all([ownedStampsFor(viewerId), listActiveCustomStamps()]);
  return customs
    .map((custom) => ({ id: customStampId(custom.id), label: custom.label }))
    .filter((stamp) => owned.includes(stamp.id));
}

export async function isStampAllowed(viewerId: string, stampId: string): Promise<boolean> {
  return (await ownedStampsFor(viewerId)).includes(stampId);
}