"use client";

import { ArrowRight, CalendarDays, Mail, Puzzle, UserRound, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { StaggerGroup, StaggerItem } from "@/components/motion/StaggerGroup";

interface HubItem {
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly Icon: LucideIcon;
  readonly status: "Open" | "Members";
  readonly tone: { readonly icon: string; readonly glow: string };
}

const HUB_ITEMS: readonly HubItem[] = [
  {
    title: "Community",
    description: "Share thoughts and ideas, follow friends, and chat privately.",
    href: "/community",
    Icon: Users,
    status: "Open",
    tone: { icon: "from-[#ffd1e5] to-[#ff9e8a]", glow: "bg-[#ffb8d6]/40" },
  },
  {
    title: "Play",
    description: "Calm memory games, brain teasers, and team rounds.",
    href: "/play",
    Icon: Puzzle,
    status: "Open",
    tone: { icon: "from-[#c9f7e3] to-[#8fe3c0]", glow: "bg-[#b5f5da]/35" },
  },
  {
    title: "Pen pals",
    description: "Connect with a member, then exchange slow, thoughtful letters.",
    href: "/community/pen-pal",
    Icon: Mail,
    status: "Open",
    tone: { icon: "from-[#cfeaff] to-[#9fd3ff]", glow: "bg-[#cfeaff]/35" },
  },
  {
    title: "Plan a letter or gift",
    description: "Choose the day we post a letter to yourself or a gift for a milestone.",
    href: "/plan",
    Icon: CalendarDays,
    status: "Members",
    tone: { icon: "from-[#ffd29a] to-[#ffb36b]", glow: "bg-[#ffd29a]/35" },
  },
  {
    title: "My account",
    description: "Your shipping address and the details we need to post your box.",
    href: "/account",
    Icon: UserRound,
    status: "Members",
    tone: { icon: "from-[#e3d7ff] to-[#b9a2f5]", glow: "bg-[#e3d7ff]/30" },
  },
];

/** Home-page tiles. To add a live feature, add one entry above. */
export function FeatureHub() {
  return (
    <StaggerGroup as="ul" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {HUB_ITEMS.map((item) => (
        <StaggerItem key={item.title} as="li" className="h-full">
          <Link
            href={item.href}
            className="group relative flex h-full min-h-56 flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 text-left shadow-xl backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-white/25 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-white"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-50 blur-3xl transition duration-500 group-hover:scale-125 group-hover:opacity-90 ${item.tone.glow}`}
            />

            <div className="relative flex items-start justify-between gap-3">
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${item.tone.icon} text-[#2a1f4a] shadow-lg transition duration-300 group-hover:scale-110 group-hover:rotate-3`}
              >
                <item.Icon className="h-7 w-7" aria-hidden="true" />
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] ${
                  item.status === "Open" ? "bg-[#b5f5da]/15 text-[#b5f5da]" : "bg-white/10 text-white/65"
                }`}
              >
                {item.status}
              </span>
            </div>

            <h3 className="relative mt-6 font-serif text-2xl text-white">{item.title}</h3>
            <p className="relative mt-2 flex-1 text-sm leading-relaxed text-white/65">{item.description}</p>

            <span className="relative mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white/90 transition-all duration-300 group-hover:gap-3">
              Open
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}