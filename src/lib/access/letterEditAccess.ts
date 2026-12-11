import { ruleAllows, type AccessRule } from "@/lib/access/accessRules";
import { getOverrides } from "@/lib/access/itemAccess";
import { accessFor, ownedPaperIds } from "@/lib/penpal/paperRepository";
import type { Stationery } from "@/lib/penpal/slowMailRules";
import { allowedCustomStamps, ownedStampsFor } from "@/lib/stamps/stampAccess";
import { STAMPS } from "@/lib/stamps/stampCatalog";

/** Permission for editing your own public letters, including changing their stamp. Set in the admin permissions grid. */
export const EDIT_PUBLIC_LETTER_KEY = "feature:edit-public-letter";

/** Used when no rule has been set in the admin panel. Only admins may edit by default. */
const BUILT_IN_RULE: AccessRule = "admin";

export interface StampChoice {
  readonly id: string;
  readonly label: string;
}

export interface LetterEditOptions {
  readonly papers: readonly Stationery[];
  readonly stamps: readonly StampChoice[];
}

/** Whether this viewer may edit letters they wrote. Admins are always allowed. */
export async function canEditOwnPublicLetters(viewerId: string): Promise<boolean> {
  const [access, overrides] = await Promise.all([accessFor(viewerId), getOverrides()]);
  return ruleAllows(overrides.get(EDIT_PUBLIC_LETTER_KEY) ?? BUILT_IN_RULE, access);
}

/** The papers and stamps this viewer may pick when editing a letter. Admins get everything. */
export async function letterEditOptionsFor(viewerId: string): Promise<LetterEditOptions> {
  const [papers, owned, customs] = await Promise.all([
    ownedPaperIds(viewerId),
    ownedStampsFor(viewerId),
    allowedCustomStamps(viewerId),
  ]);

  const catalog = STAMPS.filter((stamp) => owned.includes(stamp.id)).map((stamp) => ({
    id: stamp.id,
    label: stamp.label,
  }));

  return { papers, stamps: [...catalog, ...customs] };
}