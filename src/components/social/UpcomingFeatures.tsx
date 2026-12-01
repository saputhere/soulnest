"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { StaggerGroup, StaggerItem } from "@/components/motion/StaggerGroup";

interface UpcomingItem {
  readonly emoji: string;
  readonly title: string;
  readonly description: string;
  readonly status: "Coming soon" | "Open now";
  readonly href?: string;
}

const ITEMS: readonly UpcomingItem[] = [
  {
    emoji: "🕯️",
    title: "Memorial letters",
    description: "Write handwritten or typed letters for people you miss, in a private space.",
    status: "Coming soon",
  },
  {
    emoji: "🎁",
    title: "Anonymous gifts",
    description: "Send a surprise to someone you love, without revealing who it's from.",
    status: "Coming soon",
  },
  {
    emoji: "👥",
    title: "Group chats",
    description: "Small private rooms for friends and families to talk together.",
    status: "Coming soon",
  },
  {
    emoji: "📸",
    title: "Custom prints",
    description: "Turn your favourite photos into a keepsake print set for your box.",
    status: "Coming soon",
  },
  {
    emoji: "✉️",
    title: "Pen pals",
    description: "Exchange letters with another member, one thoughtful reply at a time.",
    status: "Open now",
    href: "/community/pen-pal",
  },
];

/** Popup content for the Coming soon planet. Cards rise in one by one, icons bob, and badges pulse. */
export function UpcomingFeatures() {
  return (
    <div className="space-y-6">
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-white/75"
      >
        A few gentle things we&apos;re preparing. Each one is designed to feel calm, private, and personal.
      </motion.p>

      <StaggerGroup as="ul" className="grid gap-4 sm:grid-cols-2">
        {ITEMS.map((item, index) => {
          const card = (
            <div className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#b5f5da]/35 hover:bg-white/[0.07]">
              <motion.span
                aria-hidden="true"
                className="inline-block text-3xl"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3 + index * 0.4, repeat: Infinity, ease: "easeInOut" }}
              >
                {item.emoji}
              </motion.span>

              <div className="mt-3 flex items-center justify-between gap-2">
                <h3 className="font-serif text-xl text-white">{item.title}</h3>
                <motion.span
                  animate={{ opacity: [1, 0.55, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-[0.15em] ${
                    item.status === "Open now" ? "bg-[#b5f5da]/20 text-[#b5f5da]" : "bg-[#ffd98a]/15 text-[#ffe9b0]"
                  }`}
                >
                  {item.status}
                </motion.span>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-white/60">{item.description}</p>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-all duration-1000 group-hover:left-full"
              />
            </div>
          );

          return (
            <StaggerItem key={item.title} as="li" className="h-full">
              {item.href ? <Link href={item.href} className="block h-full">{card}</Link> : card}
            </StaggerItem>
          );
        })}
      </StaggerGroup>
    </div>
  );
}