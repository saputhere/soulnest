"use client";

import { CalendarDays, Mail, Puzzle, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { StaggerGroup, StaggerItem } from "@/components/motion/StaggerGroup";
import { TILE, TileBody, type TileTone } from "@/components/home/TileBody";

interface HubItem {
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly Icon: LucideIcon;
  readonly status: "Open" | "Members";
  readonly tone: TileTone;
}

const HUB_ITEMS: readonly HubItem[] = [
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
    description: "Connect with a member, then exchange slow letters.",
    href: "/community/pen-pal",
    Icon: Mail,
    status: "Open",
    tone: { icon: "from-[#cfeaff] to-[#9fd3ff]", glow: "bg-[#cfeaff]/35" },
  },
  {
    title: "Plan",
    description: "Choose the day we post a letter or a milestone gift.",
    href: "/plan",
    Icon: CalendarDays,
    status: "Members",
    tone: { icon: "from-[#ffd29a] to-[#ffb36b]", glow: "bg-[#ffd29a]/35" },
  },
  {
    title: "My account",
    description: "Your profile photo and the address we post to.",
    href: "/account",
    Icon: UserRound,
    status: "Members",
    tone: { icon: "from-[#e3d7ff] to-[#b9a2f5]", glow: "bg-[#e3d7ff]/30" },
  },
];

interface FeatureHubProps {
  /** The Community tile, rendered on the server by CommunityTile. */
  readonly communityTile?: ReactNode;
}

export function FeatureHub({ communityTile }: FeatureHubProps) {
  return (
    <StaggerGroup as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <StaggerItem key="community" as="li" className="h-full">
        {communityTile ?? (
          <div className={`${TILE} items-center justify-center`}>
            <span className="text-sm text-white/50">Loading Community...</span>
          </div>
        )}
      </StaggerItem>

      {HUB_ITEMS.map((item) => (
        <StaggerItem key={item.title} as="li" className="h-full">
          <Link href={item.href} className={TILE}>
            <TileBody
              title={item.title}
              description={item.description}
              Icon={item.Icon}
              status={item.status}
              tone={item.tone}
            />
          </Link>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}