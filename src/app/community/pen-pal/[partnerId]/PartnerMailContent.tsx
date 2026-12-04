import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { SlowMailbox } from "@/components/penpal/SlowMailbox";
import { getViewer } from "@/lib/community/viewer";
import { isPenPal, listLetters } from "@/lib/penpal/slowMailRepository";
import { grantEarnedStamps, ownedStampIds } from "@/lib/stamps/stampRepository";
import { getProfile } from "@/lib/social/socialRepository";

interface PartnerMailContentProps {
  readonly params: Promise<{ partnerId: string }>;
}

export async function PartnerMailContent({ params }: PartnerMailContentProps) {
  await connection();

  const { partnerId } = await params;
  if (!z.uuid().safeParse(partnerId).success) notFound();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#241a40]/80 p-8 text-center">
        <p className="font-serif text-xl text-white">Sign in to read your letters.</p>
        <div className="mt-5 flex justify-center">
          <AuthDialog redirectTo={`/community/pen-pal/${partnerId}`} />
        </div>
      </div>
    );
  }

  // Letters are only for pen pals. Anyone else gets a plain "not found".
  if (!(await isPenPal(viewer.id, partnerId))) notFound();

  await grantEarnedStamps(viewer.id);
  const [profile, letters, owned] = await Promise.all([
    getProfile(viewer.id, partnerId),
    listLetters(viewer.id, partnerId),
    ownedStampIds(viewer.id),
  ]);
  if (!profile) notFound();

  return (
    <>
      <LiveRefresh />
      <header className="mb-6">
        <p className="text-xs uppercase tracking-[0.3em] text-white/50">Slow letters</p>
        <h1 className="mt-2 font-serif text-4xl text-white">{profile.name}</h1>
        <p className="mt-2 text-sm text-white/55">
          Letters from this pen pal are private to the two of you. Please be kind, and only share what you&apos;re comfortable with.
        </p>
      </header>
      <SlowMailbox partnerId={partnerId} partnerName={profile.name} letters={letters} ownedStamps={owned} />
    </>
  );
}