import { hasTier, type TierId } from "@/lib/membership/tiers";

/**
 * Who may use an item. "coins" means the item is sold for coins: it stays locked for everyone
 * until the member buys it, so the plan level never unlocks it.
 */
export const RULES = ["free", "seed", "heart", "keepsake", "admin", "coins"] as const;
export type AccessRule = (typeof RULES)[number];

export type AdminResult = { status: "ok"; message: string } | { status: "error"; message: string };

export function isRule(value: string): value is AccessRule {
  return (RULES as readonly string[]).includes(value);
}

export interface RuleViewer {
  readonly isAdmin: boolean;
  readonly tier: TierId;
}

/**
 * Whether a viewer meets a rule from their plan. Admins always do. "free" means every signed-in member.
 * "coins" is never met by plan level: those items are checked against purchases instead.
 */
export function ruleAllows(rule: AccessRule, viewer: RuleViewer): boolean {
  if (viewer.isAdmin) return true;
  if (rule === "admin" || rule === "coins") return false;
  return hasTier(viewer.tier, rule);
}