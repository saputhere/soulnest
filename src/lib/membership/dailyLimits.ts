import { consumeRateLimit } from "@/lib/security/rateLimit";
import { accessFor } from "@/lib/penpal/paperRepository";

/** How many of each action a Free member may do in one day. */
export const FREE_DAILY_LIMIT = 3;

export type DailyAction = "follow" | "penpal_request" | "letter";

export const DAILY_LIMIT_MESSAGE =
  "You have used today's free allowance. It resets at midnight Sri Lanka time. Join a membership for unlimited use.";

/** Today's date in Sri Lanka time, so the limit resets at local midnight. */
function sriLankaDay(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}

/**
 * Counts one daily action for Free members and returns false once the limit is reached.
 * Paid tiers and admins are never limited here. Call this just before the action happens,
 * so only attempts that really go ahead are counted.
 */
export async function takeDailyAllowance(userId: string, action: DailyAction): Promise<boolean> {
  const access = await accessFor(userId);
  if (access.isAdmin || access.tier !== "free") return true;

  return consumeRateLimit(`daily:${action}:${userId}:${sriLankaDay()}`, FREE_DAILY_LIMIT, 60 * 60 * 24);
}