"use server";

import { requireSignedIn } from "@/lib/account/access";
import { markNotificationsSeen } from "@/lib/social/notificationRepository";

export async function markNotificationsSeenAction(): Promise<void> {
  const access = await requireSignedIn();
  if (!access.ok) return;
  await markNotificationsSeen(access.viewer.id);
}