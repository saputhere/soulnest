"use client";

import { ArrowUpRight, Mail, Puzzle, UserRound, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { StaggerGroup, StaggerItem } from "@/components/motion/StaggerGroup";

interface HubItem {
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly Icon: LucideIcon;
  readonly status: "Open" | "Members";
}

/** Add future live features here. Each entry becomes one tile on the home page. */
const HUB_ITEMS: readonly HubItem[] = [
  {
    title: "Community",
    description: "Share thoughts, follow friends, and chat privately.",
    href: "/community",
    Icon: Users,
    status: "Open",
  },
  {
    title: "Play",
    description: "Calm memory games, brain teasers, and team rounds.",
    href: "/play",
    Icon: Puzzle,
    status: "Open",
  },
  {
    title: "Pen pals",
    description: "Slow letters with a member matched to you.",
    href: "/community/pen-pal",
    Icon: Mail,
    status: "Open",
  },
  {
    title: "My account",
    description: "Your shipping address and planned letters or gifts.",
    href: "/account",
    Icon: UserRound,
    status: "Members",
  },
];

export function FeatureHub() {
  return (
    <StaggerGroup as="ul" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {HUB_ITEMS.map((item) => (
        <StaggerItem key={item.title} as="li" className="h-full">
          <Link
            href={item.href}
            className="group relative flex h-full flex-col items-start gap-4 overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/70 p-6 text-left shadow-xl backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-[#b5f5da]/40 hover:shadow-[0_18px_50px_-18px_rgba(181,245,218,0.45)] focus-visible:outline-2 focus-visible:outline-white"
          >
            <div className="flex w-full items-start justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] text-[#2a1f4a] transition duration-300 group-hover:scale-110">
                <item.Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-[0.15em] ${
                  item.status === "Open" ? "bg-[#b5f5da]/15 text-[#b5f5da]" : "bg-white/10 text-white/60"
                }`}
              >
                {item.status}
              </span>
            </div>

            <div className="min-w-0">
              <h3 className="font-serif text-xl text-white">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/60">{item.description}</p>
            </div>

            <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-[#b5f5da] transition group-hover:gap-2">
              Open
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}