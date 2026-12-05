import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { PenPalProfileForm } from "@/components/penpal/PenPalProfileForm";
import { getViewer } from "@/lib/community/viewer";
import { getOwnPenProfile } from "@/lib/penpal/penPalProfileRepository";

const CARD = "mt-8 rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur sm:p-8";

export async function PenPalAccountContent() {
  await connection();
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <section className={`${CARD} text-center`}>
        <p className="font-serif text-xl text-white">Sign in to create your pen pal account.</p>
        <div className="mt-5 flex justify-center">
          <AuthDialog redirectTo="/account/pen-pal" />
        </div>
      </section>
    );
  }

  const profile = await getOwnPenProfile(viewer.id);

  return (
    <section className={CARD}>
      <PenPalProfileForm initial={profile} />
    </section>
  );
}