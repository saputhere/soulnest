import { Search } from "lucide-react";
import { connection } from "next/server";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { PersonCard } from "@/components/social/PersonCard";
import { getViewer } from "@/lib/community/viewer";
import { searchPeople } from "@/lib/social/directoryRepository";

interface PeopleContentProps {
  readonly searchParams: Promise<{ q?: string }>;
}

export async function PeopleContent({ searchParams }: PeopleContentProps) {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="mt-10 rounded-3xl border border-white/10 bg-[#241a40]/75 p-8 text-center shadow-xl">
        <p className="font-serif text-2xl text-white">Sign in to find members.</p>
        <div className="mt-6 flex justify-center">
          <AuthDialog redirectTo="/community/people" />
        </div>
      </div>
    );
  }

  const { q } = await searchParams;
  const query = (q ?? "").trim().slice(0, 40);
  const people = await searchPeople(viewer.id, query);

  return (
    <>
      <form method="get" role="search" className="mt-8 flex max-w-xl items-center gap-3 rounded-full border border-white/10 bg-white/[0.06] px-5 py-2.5 focus-within:border-[#b5f5da]/50">
        <Search className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
        <label htmlFor="people-search" className="sr-only">
          Search by display name
        </label>
        <input
          id="people-search"
          name="q"
          defaultValue={query}
          placeholder="Search by display name"
          maxLength={40}
          className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
        />
        <button type="submit" className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/85 hover:bg-white/15">
          Search
        </button>
      </form>

      <p className="mt-6 text-xs uppercase tracking-[0.2em] text-white/45">
        {query ? `Results for "${query}"` : "Members to follow"} · {people.length}
      </p>

      {people.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-serif text-xl text-white/80">No members found.</p>
          <p className="mt-1 text-sm text-white/50">Try another name, or check back as more members join.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <PersonCard
              key={person.id}
              id={person.id}
              name={person.name}
              isPrivate={person.isPrivate}
              relation={person.relation}
              footer={
                person.waitingForPenPal ? (
                  <p className="text-xs text-[#b5f5da]">Looking for a pen pal</p>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
    </>
  );
}