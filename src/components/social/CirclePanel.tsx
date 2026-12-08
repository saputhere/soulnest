"use client";

import { Handshake, UserCheck, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { CirclePerson } from "@/lib/social/circleRepository";

type Tab = "followers" | "following" | "pen";

interface CirclePanelProps {
  readonly followers: readonly CirclePerson[];
  readonly following: readonly CirclePerson[];
  readonly penPals: readonly CirclePerson[];
}

const TABS = [
  { key: "followers", label: "Followers", Icon: Users },
  { key: "following", label: "Following", Icon: UserCheck },
  { key: "pen", label: "Pen pals", Icon: Handshake },
] as const;

const EMPTY: Record<Tab, string> = {
  followers: "No followers yet. Share a post to be seen.",
  following: "You aren't following anyone yet. Find members in the community.",
  pen: "No pen pals yet.",
};

/** Followers, following, and pen pals in one panel. Each name links to that member's profile. */
export function CirclePanel({ followers, following, penPals }: CirclePanelProps) {
  const [tab, setTab] = useState<Tab>("followers");
  const lists: Record<Tab, readonly CirclePerson[]> = { followers, following, pen: penPals };
  const list = lists[tab];

  return (
    <section className="relative w-full min-w-0 rounded-3xl border border-white/10 bg-[#241a40]/75 p-4 shadow-xl backdrop-blur sm:p-6">
      <h2 className="font-serif text-xl text-white">Your circle</h2>

      <div role="tablist" aria-label="Your circle" className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-white/5 p-1">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1.5 py-1.5 text-[11px] leading-tight transition min-[400px]:flex-row min-[400px]:gap-1.5 min-[400px]:text-xs ${
              tab === key ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
            }`}
          >
            <Icon className="hidden h-3.5 w-3.5 shrink-0 min-[400px]:block" aria-hidden="true" />
            <span className="max-w-full truncate">{label}</span>
            <span className="shrink-0">({lists[key].length})</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="mt-5 text-sm text-white/50">{EMPTY[tab]}</p>
      ) : (
        <ul className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin] sm:max-h-72">
          {list.map((person) => (
            <li key={person.id}>
              <Link
                href={`/community/people/${person.id}`}
                className="flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5 transition hover:bg-white/[0.08]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] text-xs font-semibold text-[#2a1f4a]">
                  {person.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 truncate text-sm text-white/85">{person.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}