"use client";

import { ChevronDown, Lock, Users } from "lucide-react";
import { useState, type ReactNode } from "react";

interface MembersPanelProps {
  readonly count: number;
  readonly children: ReactNode;
}

/** Collapsed by default. Expanding shows every member, public and private. */
export function MembersPanel({ count, children }: MembersPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/75 shadow-xl backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="members-panel-body"
        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-white/[0.04]"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#b5f5da]">
            <Users className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-serif text-xl text-white">Members</span>
            <span className="flex items-center gap-1 text-xs text-white/45">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {count} public and private {count === 1 ? "member" : "members"}
            </span>
          </span>
        </span>
        <ChevronDown
          className={`h-5 w-5 text-white/60 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div id="members-panel-body" className="border-t border-white/10 p-6">
          {children}
        </div>
      ) : null}
    </section>
  );
}