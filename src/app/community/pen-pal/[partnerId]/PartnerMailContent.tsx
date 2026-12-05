import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { SlowMailbox } from "@/components/penpal/SlowMailbox";
import { getViewer } from "@/lib/community/viewer";
import { transitBetween } from "@/lib/penpal/deliveryZones";
import { COUNTRIES } from "@/lib/penpal/penProfileRules";
import { getOwnPenProfile, getVisibleHome } from "@/lib/penpal/penPalProfileRepository";
import { grantEarnedPapers, ownedPaperIds } from "@/lib/penpal/paperRepository";
import { isPenPal, listLetters } from "@/lib/penpal/slowMailRepository";
import { getProfileSignature } from "@/lib/signature/signatureRepository";
import { grantEarnedStamps, ownedStampIds } from "@/lib/stamps/stampRepository";
import { getProfile } from "@/lib/social/socialRepository";

interface PartnerMailContentProps {
  readonly params: Promise<{ partnerId: string }>;
}

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur";
const ROW_LABEL = "text-[11px] uppercase tracking-[0.18em] text-white/45";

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

  const [profile, letters, stamps, papers, signature, transit, myProfile, home] = await Promise.all([
    getProfile(viewer.id, partnerId),
    listLetters(viewer.id, partnerId),
    ownedStampIds(viewer.id),
    ownedPaperIds(viewer.id),
    getProfileSignature(viewer.id),
    transitBetween(viewer.id, partnerId),
    getOwnPenProfile(viewer.id),
    getVisibleHome(viewer.id, partnerId),
  ]);
  if (!profile) notFound();

  const homeCountry = home ? (COUNTRIES.find((item) => item.code === home.country)?.name ?? home.country) : null;
  const homeLines = home ? [home.line1, home.line2, home.city].filter(Boolean) : [];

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

      {!myProfile ? (
        <div className={`${CARD} mb-6 flex flex-wrap items-center justify-between gap-4`}>
          <p className="text-sm text-white/70">Add your postal code so letters can show their arrival time.</p>
          <Link
            href="/account/pen-pal"
            className="rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-4 py-2 text-xs font-semibold text-[#3b1f3a]"
          >
            Set up pen pal profile
          </Link>
        </div>
      ) : null}

      {home ? (
        <section className={`${CARD} mb-6`} aria-labelledby="home-heading">
          <p id="home-heading" className={ROW_LABEL}>
            Shared with you
          </p>
          <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            {homeCountry ? (
              <div>
                <dt className={ROW_LABEL}>Country</dt>
                <dd className="mt-1 text-sm text-white/85">{homeCountry}</dd>
              </div>
            ) : null}
            {homeLines.length > 0 ? (
              <div>
                <dt className={ROW_LABEL}>Home address</dt>
                <dd className="mt-1 text-sm text-white/85">{homeLines.join(", ")}</dd>
              </div>
            ) : null}
            {home.phone ? (
              <div>
                <dt className={ROW_LABEL}>Phone</dt>
                <dd className="mt-1 text-sm text-white/85">{home.phone}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      <SlowMailbox
        partnerId={partnerId}
        partnerName={profile.name}
        letters={letters}
        ownedStamps={stamps}
        ownedPapers={papers}
        transit={transit}
        profileSignature={signature}
      />
    </>
  );
}