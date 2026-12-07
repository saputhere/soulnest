import { connection } from "next/server";
import { PenPalProfileDialog } from "@/components/penpal/PenPalProfileDialog";
import { PenPalProfileForm } from "@/components/penpal/PenPalProfileForm";
import { getViewer } from "@/lib/community/viewer";
import { getOwnPenProfile } from "@/lib/penpal/penPalProfileRepository";

/** The account button for the pen pal profile. Opens a pop-up to create it, or to edit it once it exists. */
export async function PenPalProfileButton() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return null;

  const profile = await getOwnPenProfile(viewer.id);
  const hasProfile = profile !== null;

  return (
    <PenPalProfileDialog
      label={hasProfile ? "Edit pen pal profile" : "Create pen pal profile"}
      title={hasProfile ? "Edit your pen pal profile" : "Create your pen pal profile"}
    >
      <p className="mb-5 text-sm leading-relaxed text-white/60">
        {hasProfile
          ? "Changes apply straight away. Letters already on their way keep their original arrival time."
          : "Your postal code sets the delivery times for your letters."}
      </p>
      <PenPalProfileForm initial={profile} />
    </PenPalProfileDialog>
  );
}