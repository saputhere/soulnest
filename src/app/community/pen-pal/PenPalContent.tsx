import Link from "next/link";
import { connection } from "next/server";
import { Mail, Users } from "lucide-react";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { ChatThread } from "@/components/social/ChatThread";
import { PenPalConnectButton } from "@/components/social/PenPalConnectButton";
import { PenPalControls } from "@/components/social/PenPalControls";
import { getMemberName } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { listWaitingPenPals } from "@/lib/social/directoryRepository";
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
          <p className="flex items-center gap-2 text-sm text-white/70">
            <Mail className="h-4 w-4 text-[#b5f5da]" aria-hidden="true" />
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

  if (status.status === "none") {
    return (
      <div className={`${CARD} space-y-5 text-center`}>
        <p className="font-serif text-2xl text-white">Ready for a slower kind of hello?</p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-white/60">
          Join the pen pal list to see members who are looking for a pen pal, or let us match you at random. Letters
          are private to the two of you.
        </p>
        <div className="flex justify-center">
          <PenPalControls state="none" />
        </div>
      </div>
    );
  }

  // Waiting: show everyone else on the list, so the member can choose who to write to.
  const waiting = await listWaitingPenPals(viewer.id);

  return (
    <div className="space-y-6">
      <div className={`${CARD} flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <p className="font-serif text-xl text-white">You&apos;re on the pen pal list</p>
          <p className="mt-1 text-sm text-white/55">
            {waiting.length === 0
              ? "No one else is waiting yet. Members who join will appear here."
              : `${waiting.length} ${waiting.length === 1 ? "member is" : "members are"} looking for a pen pal.`}
          </p>
        </div>
        <PenPalControls state="waiting" />
      </div>

      {waiting.length > 0 ? (
        <section aria-labelledby="waiting-heading">
          <h2 id="waiting-heading" className="flex items-center gap-2 font-serif text-xl text-white">
            <Users className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
            Members looking for a pen pal
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {waiting.map((person) => (
              <li
                key={person.id}
                className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#241a40]/75 p-5 shadow-xl transition duration-300 hover:-translate-y-1 hover:border-white/20"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] font-serif text-lg font-semibold text-[#2a1f4a]">
                    {person.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{person.name}</p>
                    <p className="mt-0.5 text-xs text-white/45">Waiting for a pen pal</p>
                  </div>
                </div>
                <div className="mt-auto">
                  <PenPalConnectButton partnerId={person.id} disabled={false} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}