"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { syncPatreonMembers } from "@/lib/members/patreonSync";

/** Admin-only. Refreshes every member's Patreon status and amount, then returns to the list. */
export async function syncPatreonMembersAction(): Promise<void> {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/");

  try {
    const result = await syncPatreonMembers();
    redirect(`/admin/members?synced=${result.updated}&unmatched=${result.unmatched}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("NEXT_REDIRECT")) throw error;
    console.error("[admin] Patreon sync failed:", error instanceof Error ? error.message : "unknown error");
    redirect("/admin/members?error=sync");
  }
}