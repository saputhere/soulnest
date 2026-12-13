import type { AccessRule } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { listActiveCustomStamps } from "@/lib/library/libraryRepository";
import type { TierId } from "@/lib/membership/tiers";
import { customStampId, customStampKey } from "@/lib/stamps/customStampIds";
import { STAMPS } from "@/lib/stamps/stampCatalog";

export interface PremiumStamp {
  readonly id: string;
  readonly label: string;
  /** The lowest paid tier that unlocks this stamp. */
  readonly requiredTier: TierId;
}

/** A rule as a paid tier, or null if the rule is Everyone, Admins only, or not set. */
function paidTier(rule: AccessRule | undefined): TierId | null {
  return rule === "seed" || rule === "heart" || rule === "keepsake" ? rule : null;
}

/**
 * Every stamp tied to a paid tier, built-in and uploaded. Whether the viewer owns one is decided
 * by the page, which keeps these stamps out of the collected list.
 */
export async function premiumStampsList(): Promise<PremiumStamp[]> {
  const [overrides, customs] = await Promise.all([getOverrides(), listActiveCustomStamps()]);
  const result: PremiumStamp[] = [];

  for (const stamp of STAMPS) {
    const tier = paidTier(overrides.get(`stamp:${stamp.id}`));
    if (tier) result.push({ id: stamp.id, label: stamp.label, requiredTier: tier });
  }

  for (const custom of customs) {
    const tier = paidTier(overrides.get(customStampKey(custom.id)));
    if (tier) result.push({ id: customStampId(custom.id), label: custom.label, requiredTier: tier });
  }

  return result;
}