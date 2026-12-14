import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { LiveRefresh } from "@/components/live/LiveRefresh";
import { Avatar } from "@/components/ui/Avatar";
import { getViewer } from "@/lib/community/viewer";
import { listApprovedPartners } from "@/lib/social/connectionRepository";

export async function MessagesContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="mt-8 rounded-3xl border border-white/10 bg-[#241a40]/75 p-8 text-center">
        <p className="font-serif text-xl text-white">Sign in to see your messages.</p>
        <div className="mt-5 flex justify-center">
          <AuthDialog redirectTo="/community/messages" />
        </div>
      </div>
    );
  }

  const partners = await listApprovedPartners(viewer.id);

  return (
    <>
      <LiveRefresh />
      {partners.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-serif text-xl text-white/85">No conversations yet.</p>
          <p className="mt-2 text-sm text-white/55">
            You can message members you follow or who follow you, and your pen pals. Only approved connections appear
            here.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {partners.map((person) => (
            <li key={person.id}>
              <Link
                href={`/community/messages/${person.id}`}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#241a40]/70 p-4 shadow-lg transition hover:-translate-y-0.5 hover:border-white/20"
              >
                <Avatar
                  name={person.name}
                  imageData={person.avatarData ?? null}
                  gradient="from-[#ffd1e5] to-[#cfeaff]"
                  className="h-11 w-11 text-sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-white">{person.name}</span>
                  <span className="block text-xs text-white/45">
                    {person.lastAt
                      ? `Last message ${new Date(person.lastAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
                      : "Say hello"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}