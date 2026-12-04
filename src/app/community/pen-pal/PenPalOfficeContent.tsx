import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { OfficeRoom, type OfficePal } from "@/components/penpal/OfficeRoom";
import { getViewer } from "@/lib/community/viewer";
import { listPenContacts } from "@/lib/penpal/penPalContactsRepository";
import { penPalOfficeSummary } from "@/lib/penpal/slowMailRepository";

export async function PenPalOfficeContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <OfficeRoom pals={[]} unreadTotal={0} awaitingTotal={0} signedIn={false}>
        <div className="mt-6 flex justify-center">
          <AuthDialog redirectTo="/community/pen-pal" />
        </div>
      </OfficeRoom>
    );
  }

  const [contacts, summary] = await Promise.all([listPenContacts(viewer.id), penPalOfficeSummary(viewer.id)]);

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
      <OfficeRoom pals={pals} unreadTotal={unreadTotal} awaitingTotal={awaitingTotal} signedIn />
    </>
  );
}