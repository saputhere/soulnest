import { hasTier, type TierId } from "@/lib/membership/tiers";

export const RULES = ["free", "seed", "heart", "keepsake", "admin"] as const;
export type AccessRule = (typeof RULES)[number];

export type AdminResult = { status: "ok"; message: string } | { status: "error"; message: string };

export function isRule(value: string): value is AccessRule {
  return (RULES as readonly string[]).includes(value);
}

export interface RuleViewer {
  readonly isAdmin: boolean;
  readonly tier: TierId;
}

/** Whether a viewer meets a rule. Admins always do. "free" means every signed-in member. */
export function ruleAllows(rule: AccessRule, viewer: RuleViewer): boolean {
  if (viewer.isAdmin) return true;
  if (rule === "admin") return false;
  return hasTier(viewer.tier, rule);
}