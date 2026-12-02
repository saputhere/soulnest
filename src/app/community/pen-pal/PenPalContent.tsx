import { Lock, MapPin, Phone, Search, Users } from "lucide-react";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { ContactSharing, PenPalActionButton, RequestResponse } from "@/components/penpal/PenPalWidgets";
import { FollowButton } from "@/components/social/FollowButton";
import { getMemberName } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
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
  let text = "Not shared with you yet";
  if (value) text = value;
  else if (theyShare) text = emptyWhenShared;

  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white/[0.04] px-4 py-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">{label}</p>
        <p className={`mt-0.5 break-words text-sm ${value ? "text-white/90" : "flex items-center gap-1.5 text-white/50"}`}>
          {!value && !theyShare ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          {text}
        </p>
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
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{contact.name}</p>
          <p className="text-xs text-white/45">Pen pal</p>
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
        <ContactSharing
          friendId={contact.id}
          sharePhone={contact.iShare.phone}
          shareAddress={contact.iShare.address}
        />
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

  const [requests, contacts, people] = await Promise.all([
    listIncomingPenRequests(viewer.id),
    listPenContacts(viewer.id),
    searchPeople(viewer.id, query),
  ]);
  const relations = await getRelationsFor(viewer.id, people.map((person) => person.id));

  return (
    <div className="mt-10 space-y-12">
      {requests.length > 0 ? (
        <section aria-labelledby="requests-heading">
          <h2 id="requests-heading" className={SECTION_TITLE}>
            <Users className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
            Requests for you
          </h2>
          <ul className="mt-5 space-y-3">
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#241a40]/75 px-5 py-4"
              >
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
        <h2 id="contacts-heading" className={SECTION_TITLE}>
          Your pen pals
        </h2>
        {contacts.length === 0 ? (
          <div className={`${CARD} mt-5 text-center`}>
            <p className="text-sm text-white/55">
              No pen pals yet. Send a request to a member below, and once they accept you&apos;ll appear here.
            </p>
          </div>
        ) : (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {contacts.map((contact) => (
              <ContactCard key={contact.id} contact={contact} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="members-heading">
        <h2 id="members-heading" className={SECTION_TITLE}>
          Members
        </h2>
        <p className="mt-1 text-sm text-white/50">Follow members, or add them as a pen pal.</p>

        <form method="get" role="search" className="mt-5 flex max-w-xl items-center gap-3 rounded-full border border-white/10 bg-white/[0.06] px-5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
          <label htmlFor="pen-search" className="sr-only">
            Search members by display name
          </label>
          <input
            id="pen-search"
            name="q"
            defaultValue={query}
            maxLength={40}
            placeholder="Search by display name"
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
          />
          <button type="submit" className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/85 hover:bg-white/15">
            Search
          </button>
        </form>

        {people.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-10 text-center">
            <p className="font-serif text-xl text-white/80">No members found.</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((person) => {
              const rel = relations.get(person.id);
              return (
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
                      <p className="text-xs text-white/45">{person.isPrivate ? "Private account" : "Public account"}</p>
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-2">
                    <FollowButton targetId={person.id} relation={rel?.follow ?? "none"} />
                    <PenPalActionButton targetId={person.id} state={rel?.pen ?? "none"} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}