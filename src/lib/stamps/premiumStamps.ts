import type { AccessRule } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import type { TierId } from "@/lib/membership/tiers";
import { listActiveCustomStamps } from "@/lib/library/libraryRepository";
import { customStampId, customStampKey } from "@/lib/stamps/customStampIds";
import { STAMPS } from "@/lib/stamps/stampCatalog";

export interface PremiumStamp {
  readonly id: string;
  readonly label: string;
  readonly requiredTier: TierId;
}

/** A rule as a paid tier, or null if the rule is Everyone, Admins only, or not set. */
function paidTier(rule: AccessRule | undefined): TierId | null {
  return rule === "seed" || rule === "heart" || rule === "keepsake" ? rule : null;
}

/**
 * Paid-tier stamps the viewer does not own. Stamps set to Everyone, or earned through activity, are not
 * listed here. Owned stamps are excluded, so a stamp moves from this list to the collection once the
 * viewer's tier unlocks it.
 */
export async function premiumUncollectedFor(owned: readonly string[]): Promise<PremiumStamp[]> {
  const [overrides, customs] = await Promise.all([getOverrides(), listActiveCustomStamps()]);
  const result: PremiumStamp[] = [];

  for (const stamp of STAMPS) {
    if (owned.includes(stamp.id)) continue;
    const tier = paidTier(overrides.get(`stamp:${stamp.id}`));
    if (tier) result.push({ id: stamp.id, label: stamp.label, requiredTier: tier });
  }

  for (const custom of customs) {
    const id = customStampId(custom.id);
    if (owned.includes(id)) continue;
    const tier = paidTier(overrides.get(customStampKey(custom.id)));
    if (tier) result.push({ id, label: custom.label, requiredTier: tier });
  }

  return result;
}