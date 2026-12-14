"use client";

import { Handshake, UserCheck, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { CirclePerson } from "@/lib/social/circleRepository";

/** A person in the circle. The picture is optional, so the panel still works before the data layer sends it. */
type CircleItem = CirclePerson & { readonly avatarData?: string | null };

type Tab = "followers" | "following" | "pen";

interface CirclePanelProps {
  readonly followers: readonly CircleItem[];
  readonly following: readonly CircleItem[];
  readonly penPals: readonly CircleItem[];
}

const TABS = [
  { key: "followers", label: "Followers", short: "Followers", Icon: Users },
  { key: "following", label: "Following", short: "Following", Icon: UserCheck },
  { key: "pen", label: "Pen pals", short: "Pen pals", Icon: Handshake },
] as const;

const EMPTY: Record<Tab, string> = {
  followers: "No followers yet. Share a post to be seen.",
  following: "You aren't following anyone yet. Find members in the community.",
  pen: "No pen pals yet.",
};

/** Followers, following, and pen pals in one panel. Each name links to that member's profile. */
export function CirclePanel({ followers, following, penPals }: CirclePanelProps) {
  const [tab, setTab] = useState<Tab>("followers");
  const lists: Record<Tab, readonly CircleItem[]> = { followers, following, pen: penPals };
  const list = lists[tab];

  return (
    <section className="relative isolate z-0 min-w-0 rounded-3xl border border-white/10 bg-[#241a40]/75 p-5 shadow-xl backdrop-blur sm:p-6">
      <h2 className="font-serif text-xl text-white">Your circle</h2>

      <div role="tablist" aria-label="Your circle" className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-white/5 p-1">
        {TABS.map(({ key, label, short, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            aria-label={`${label} (${lists[key].length})`}
            onClick={() => setTab(key)}
            className={`flex min-w-0 items-center justify-center gap-1 rounded-full px-1.5 py-1.5 text-[11px] transition sm:text-xs ${
              tab === key ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {short} ({lists[key].length})
            </span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="mt-5 text-sm text-white/50">{EMPTY[tab]}</p>
      ) : (
        <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {list.map((person) => (
            <li key={person.id} className="min-w-0">
              <Link
                href={`/community/people/${person.id}`}
                className="flex min-w-0 items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5 transition hover:bg-white/[0.08]"
              >
                <Avatar
                  name={person.name}
                  imageData={person.avatarData ?? null}
                  className="h-8 w-8 text-xs"
                />
                <span className="min-w-0 truncate text-sm text-white/85">{person.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}