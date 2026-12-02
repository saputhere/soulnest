import { connection } from "next/server";
import { getViewer } from "@/lib/community/viewer";
import { getNotificationSummary } from "@/lib/social/notificationRepository";
import { NotificationBell } from "./NotificationBell";

/** Server component. Renders the bell only for signed-in members. */
export async function NotificationSlot() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) return null;

  const summary = await getNotificationSummary(viewer.id);
  return <NotificationBell summary={summary} />;
}