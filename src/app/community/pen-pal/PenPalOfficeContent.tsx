import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { OfficeRoom, type OfficePal } from "@/components/penpal/OfficeRoom";
import { getViewer } from "@/lib/community/viewer";
import { listInbox } from "@/lib/penpal/inboxRepository";
import { getOwnPenProfile } from "@/lib/penpal/penPalProfileRepository";
import { listPenContacts } from "@/lib/penpal/penPalContactsRepository";
import { penPalOfficeSummary } from "@/lib/penpal/slowMailRepository";

const CREATE_LINK =
  "flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-2.5 text-xs font-semibold text-[#3b1f3a] transition hover:brightness-105";

export async function PenPalOfficeContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <OfficeRoom pals={[]} unreadTotal={0} awaitingTotal={0} signedIn={false}>
        <div className="flex justify-center">
          <AuthDialog redirectTo="/community/pen-pal" />
        </div>
      </OfficeRoom>
    );
  }

  const [contacts, summary, profile, inbox] = await Promise.all([
    listPenContacts(viewer.id),
    penPalOfficeSummary(viewer.id),
    getOwnPenProfile(viewer.id),
    listInbox(viewer.id),
  ]);

  const pals: OfficePal[] = contacts.map((contact) => {
    const stats = summary.get(contact.id);
    return {
      id: contact.id,
      name: contact.name,
      unreadCount: stats?.unread ?? 0,
      awaiting: stats?.awaiting ?? false,
    };
  });

  const unreadTotal = pals.reduce((sum, pal) => sum + pal.unreadCount, 0);
  const awaitingTotal = pals.filter((pal) => pal.awaiting).length;

  return (
    <>
      <LiveRefresh />
      <OfficeRoom
        pals={pals}
        unreadTotal={unreadTotal}
        awaitingTotal={awaitingTotal}
        signedIn
        received={inbox.received}
        outgoing={inbox.outgoing}
      >
        {profile ? null : (
          <Link href="/account/pen-pal" className={CREATE_LINK}>
            Create your pen pal account
          </Link>
        )}
      </OfficeRoom>
    </>
  );
}