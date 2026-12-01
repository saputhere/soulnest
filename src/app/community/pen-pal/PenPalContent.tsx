import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { ChatThread } from "@/components/social/ChatThread";
import { PenPalControls } from "@/components/social/PenPalControls";
import { getMemberName } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { getPenPalStatus, listPenPalLetters } from "@/lib/social/penPalRepository";

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/75 p-6 shadow-xl backdrop-blur sm:p-7";

export async function PenPalContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className={`${CARD} text-center`}>
        <p className="font-serif text-2xl text-white">Sign in to find a pen pal.</p>
        <div className="mt-6 flex justify-center">
          <AuthDialog redirectTo="/community/pen-pal" />
        </div>
      </div>
    );
  }

  const name = await getMemberName(viewer.id);
  if (!name) {
    return (
      <div className={`${CARD} text-center`}>
        <p className="font-serif text-xl text-white">Choose your community name first.</p>
        <Link href="/community" className="mt-5 inline-flex rounded-full bg-white/10 px-5 py-2 text-sm text-white">
          Go to the Community
        </Link>
      </div>
    );
  }

  const status = await getPenPalStatus(viewer.id);

  if (status.status === "matched") {
    const letters = await listPenPalLetters(viewer.id);
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-white/70">
            Writing with <span className="font-semibold text-white">{status.partnerName}</span>
          </p>
          <PenPalControls state="matched" />
        </div>
        <ChatThread
          endpoint="/api/social/pen-pal/letters"
          initial={letters}
          title={status.partnerName}
          emptyText="No letters yet. Write a first hello."
        />
      </div>
    );
  }

  if (status.status === "waiting") {
    return (
      <div className={`${CARD} space-y-5 text-center`}>
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#b5f5da]" />
          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#b5f5da] [animation-delay:150ms]" />
          <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#b5f5da] [animation-delay:300ms]" />
        </div>
        <p className="font-serif text-xl text-white">We&apos;re looking for your pen pal</p>
        <p className="text-sm text-white/55">This page checks again every few seconds.</p>
        <div className="flex justify-center">
          <PenPalControls state="waiting" />
        </div>
      </div>
    );
  }

  return (
    <div className={`${CARD} space-y-5 text-center`}>
      <p className="font-serif text-2xl text-white">Ready for a slower kind of hello?</p>
      <p className="mx-auto max-w-md text-sm leading-relaxed text-white/60">
        We&apos;ll match you with another member who&apos;s waiting. Letters are private to the two of you, and you can
        end the friendship at any time.
      </p>
      <div className="flex justify-center">
        <PenPalControls state="none" />
      </div>
    </div>
  );
}