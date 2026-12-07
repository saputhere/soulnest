import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { SlowMailbox } from "@/components/penpal/SlowMailbox";
import { getViewer } from "@/lib/community/viewer";
import { transitBetween } from "@/lib/penpal/deliveryZones";
import { accessFor, grantEarnedPapers, ownedPaperIds } from "@/lib/penpal/paperRepository";
import { isPenPal, listLetters, listSentLetters } from "@/lib/penpal/slowMailRepository";
import { getProfileSignature } from "@/lib/signature/signatureRepository";
import { STAMPS } from "@/lib/stamps/stampCatalog";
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

  if (!(await isPenPal(viewer.id, partnerId))) notFound();

  await grantEarnedStamps(viewer.id);
  await grantEarnedPapers(viewer.id);

  const [profile, received, sent, stamps, papers, signature, transit, access] = await Promise.all([
    getProfile(viewer.id, partnerId),
    listLetters(viewer.id, partnerId),
    listSentLetters(viewer.id, partnerId),
    ownedStampIds(viewer.id),
    ownedPaperIds(viewer.id),
    getProfileSignature(viewer.id),
    transitBetween(viewer.id, partnerId),
    accessFor(viewer.id),
  ]);
  if (!profile) notFound();

  // Admins see every stamp, and their letters are sent without a route delay.
  const stampIds = access.isAdmin ? STAMPS.map((stamp) => stamp.id) : stamps;
  const viewerTransit = access.isAdmin
    ? { ...transit, ready: true, hours: 0, label: "Sent without delay." }
    : transit;

  // Received and sent letters are merged, newest first, so the panel shows the whole conversation.
  const letters = [...received, ...sent.filter((letter) => !received.some((r) => r.id === letter.id))].sort(
    (a, b) => b.sentAt.localeCompare(a.sentAt),
  );

  return (
    <>
      <LiveRefresh />
      <header className="mb-8 text-center sm:text-left">
        <p className="text-xs uppercase tracking-[0.35em] text-[#b5f5da]/70">Writing to</p>
        <h1 className="mt-2 bg-gradient-to-r from-[#ffd29a] via-[#ffe6f0] to-[#cfeaff] bg-clip-text font-serif text-5xl italic text-transparent sm:text-6xl">
          {profile.name}
        </h1>
        <p className="mt-3 text-sm text-white/55">
          Your letters are private to the two of you. Be kind, and share what feels good.
        </p>
      </header>
      <SlowMailbox
        partnerId={partnerId}
        partnerName={profile.name}
        letters={letters}
        ownedStamps={stampIds}
        ownedPapers={papers}
        transit={viewerTransit}
        profileSignature={signature}
        isAdmin={access.isAdmin}
      />
    </>
  );
}