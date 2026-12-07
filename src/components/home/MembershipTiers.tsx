import { connection } from "next/server";
import { TierCards } from "@/components/home/TierCards";
import { getViewer } from "@/lib/community/viewer";
import { accessFor } from "@/lib/penpal/paperRepository";

/** Reads the viewer's tier on the server, then renders the tier cards with it. */
export async function MembershipTiers() {
  await connection();
  const viewer = await getViewer();

  if (!viewer) return <TierCards />;

  const access = await accessFor(viewer.id);
  return <TierCards signedIn currentTier={access.tier} />;
}