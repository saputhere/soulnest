import { ruleAllows } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { accessFor } from "@/lib/penpal/paperRepository";
import { listActiveCustomStamps } from "@/lib/library/libraryRepository";
import { customStampId, customStampKey } from "@/lib/stamps/customStampIds";
import { STAMPS } from "@/lib/stamps/stampCatalog";
import { ownedStampIds } from "@/lib/stamps/stampRepository";

/**
 * Every stamp id the viewer may use: catalogue stamps (earned, or set in the admin panel) and
 * uploaded stamps (set in the admin panel, Everyone by default). Admins get everything.
 */
export async function ownedStampsFor(viewerId: string): Promise<string[]> {
  const access = await accessFor(viewerId);
  const [overrides, earned, customs] = await Promise.all([
    getOverrides(),
    ownedStampIds(viewerId),
    listActiveCustomStamps(),
  ]);

  const earnedSet = new Set<string>(earned);
  const owned: string[] = [];

  for (const stamp of STAMPS) {
    const rule = overrides.get(`stamp:${stamp.id}`);
    const allowed = access.isAdmin || (rule ? ruleAllows(rule, access) : earnedSet.has(stamp.id));
    if (allowed) owned.push(stamp.id);
  }

  for (const custom of customs) {
    const rule = overrides.get(customStampKey(custom.id)) ?? "free";
    if (ruleAllows(rule, access)) owned.push(customStampId(custom.id));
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