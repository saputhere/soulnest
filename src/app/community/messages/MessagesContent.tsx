import Link from "next/link";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { getViewer } from "@/lib/community/viewer";
import { listConnections } from "@/lib/social/socialRepository";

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

  const connections = await listConnections(viewer.id);

  if (connections.length === 0) {
    return (
      <div className="mt-8 rounded-3xl border border-dashed border-white/15 p-10 text-center">
        <p className="font-serif text-xl text-white/85">No conversations yet.</p>
        <p className="mt-2 text-sm text-white/55">
          You can message members once you&apos;re connected. Follow someone, or wait for a private account to accept
          your request.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-8 space-y-3">
      {connections.map((person) => (
        <li key={person.id}>
          <Link
            href={`/community/messages/${person.id}`}
            className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#241a40]/70 p-4 shadow-lg transition hover:-translate-y-0.5 hover:border-white/20"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] font-semibold text-[#2a1f4a]">
              {person.name.charAt(0).toUpperCase()}
            </span>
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
  );
}