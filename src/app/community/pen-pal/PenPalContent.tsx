import { Lock, Mail, MapPin, Phone, Search, Users } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { ContactSharing, PenPalActionButton, RequestResponse } from "@/components/penpal/PenPalWidgets";
import { FollowButton } from "@/components/social/FollowButton";
import { MessageAction } from "@/components/social/MessageAction";
import { getMemberName } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { listApprovedPartners } from "@/lib/social/connectionRepository";
import { searchPeople } from "@/lib/social/directoryRepository";
import {
  getRelationsFor,
  listIncomingPenRequests,
  listPenContacts,
  type PenContact,
} from "@/lib/penpal/penPalContactsRepository";

interface PenPalContentProps {
  readonly searchParams: Promise<{ q?: string }>;
}

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/75 p-6 shadow-xl backdrop-blur sm:p-7";
const SECTION_TITLE = "flex items-center gap-2.5 font-serif text-2xl text-white";

function DetailRow({
  icon: Icon,
  label,
  value,
  theyShare,
  emptyWhenShared,
}: {
  readonly icon: typeof Phone;
  readonly label: string;
  readonly value: string | null;
  readonly theyShare: boolean;
  readonly emptyWhenShared: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white/[0.04] px-4 py-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">{label}</p>
        {value ? (
          <p className="mt-0.5 break-words text-sm text-white/90">{value}</p>
        ) : (
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-white/50">
            {!theyShare ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {theyShare ? emptyWhenShared : "Not shared with you yet"}
          </p>
        )}
      </div>
    </div>
  );
}

function ContactCard({ contact }: { readonly contact: PenContact }) {
  return (
    <li className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#241a40]/75 p-5 shadow-xl">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] font-serif text-lg font-semibold text-[#2a1f4a]">
          {contact.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 text-sm font-semibold">
          <Link
            href={`/community/pen-pal/${contact.id}`}
            className="inline-flex min-w-0 items-center gap-1.5 text-white hover:text-[#b5f5da]"
          >
            <span className="truncate">{contact.name}</span>
            <Mail className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
          </Link>
          <p className="text-xs font-normal text-white/45">Pen pal · Write slow letters</p>
        </div>
      </div>

      <div className="space-y-2">
        <DetailRow
          icon={Phone}
          label="Phone"
          value={contact.phone}
          theyShare={contact.theyShare.phone}
          emptyWhenShared="They haven't saved a phone number yet"
        />
        <DetailRow
          icon={MapPin}
          label="Address"
          value={contact.address}
          theyShare={contact.theyShare.address}
          emptyWhenShared="They haven't saved an address yet"
        />
      </div>

      <div className="mt-auto border-t border-white/10 pt-4">
        <ContactSharing friendId={contact.id} sharePhone={contact.iShare.phone} shareAddress={contact.iShare.address} />
      </div>
    </li>
  );
}

export async function PenPalContent({ searchParams }: PenPalContentProps) {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className={`${CARD} mt-8 text-center`}>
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
      <div className={`${CARD} mt-8 text-center`}>
        <p className="font-serif text-xl text-white">Choose your community name first.</p>
      </div>
    );
  }

  const { q } = await searchParams;
  const query = (q ?? "").trim().slice(0, 40);

  const [requests, contacts, people, approved] = await Promise.all([
    listIncomingPenRequests(viewer.id),
    listPenContacts(viewer.id),
    searchPeople(viewer.id, query),
    listApprovedPartners(viewer.id),
  ]);
  const relations = await getRelationsFor(viewer.id, people.map((person) => person.id));
  const approvedIds = new Set(approved.map((partner) => partner.id));

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
      <LiveRefresh />

      <aside className={`${CARD} space-y-4 lg:sticky lg:top-6`}>
        <h2 className={SECTION_TITLE}>
          <Users className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Members
        </h2>

        <form method="get" role="search" className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2">
          <Search className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
          <label htmlFor="pen-search" className="sr-only">Search members by display name</label>
          <input
            id="pen-search"
            name="q"
            defaultValue={query}
            maxLength={40}
            placeholder="Search by name"
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
          />
          <button type="submit" className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/85 hover:bg-white/15">Go</button>
        </form>

        {people.length === 0 ? (
          <p className="py-6 text-center text-sm text-white/50">No members found.</p>
        ) : (
          <ul className="max-h-[65dvh] space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
            {people.map((person) => {
              const rel = relations.get(person.id);
              return (
                <li key={person.id} className="rounded-2xl bg-white/[0.04] p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] font-semibold text-[#2a1f4a]">
                      {person.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 text-sm font-semibold">
                      <MessageAction partnerId={person.id} name={person.name} approved={approvedIds.has(person.id)} />
                      <p className="text-[11px] font-normal text-white/45">
                        {person.isPrivate ? "Private account" : "Public account"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <FollowButton targetId={person.id} relation={rel?.follow ?? "none"} />
                    <PenPalActionButton targetId={person.id} state={rel?.pen ?? "none"} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <div className="min-w-0 space-y-12">
        {requests.length > 0 ? (
          <section aria-labelledby="requests-heading">
            <h2 id="requests-heading" className={SECTION_TITLE}>
              <Mail className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
              Requests for you
            </h2>
            <ul className="mt-5 space-y-3">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#241a40]/75 px-5 py-4">
                  <p className="text-sm text-white/85">
                    <span className="font-semibold text-white">{request.name}</span> would like to be your pen pal.
                  </p>
                  <RequestResponse requestId={request.id} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="contacts-heading">
          <h2 id="contacts-heading" className={SECTION_TITLE}>Your pen pals</h2>
          {contacts.length === 0 ? (
            <div className={`${CARD} mt-5 text-center`}>
              <p className="text-sm text-white/55">
                No pen pals yet. Add a member from the list, and once they accept you&apos;ll appear here.
              </p>
            </div>
          ) : (
            <ul className="mt-5 grid gap-5 sm:grid-cols-2">
              {contacts.map((contact) => (
                <ContactCard key={contact.id} contact={contact} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}