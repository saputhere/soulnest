"use client";

import { motion } from "framer-motion";
import { Camera, Feather, Gift, MessageCircle, type LucideIcon } from "lucide-react";
import { StaggerGroup, StaggerItem } from "@/components/motion/StaggerGroup";

interface UpcomingItem {
  readonly Icon: LucideIcon;
  readonly title: string;
  readonly description: string;
}

const ITEMS: readonly UpcomingItem[] = [
  {
    Icon: Feather,
    title: "Memorial letters",
    description: "Write handwritten or typed letters for people you miss, in a private space.",
  },
  {
    Icon: Gift,
    title: "Anonymous gifts",
    description: "Send a surprise to someone you love, without revealing who it's from.",
  },
  {
    Icon: MessageCircle,
    title: "Group chats",
    description: "Small private rooms for friends and families to talk together.",
  },
  {
    Icon: Camera,
    title: "Custom prints",
    description: "Turn your favourite photos into a keepsake print set for your box.",
  },
];

/** Popup content for the Coming soon planet. Cards rise in one by one and icons float gently. */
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
        {ITEMS.map((item, index) => (
          <StaggerItem key={item.title} as="li" className="h-full">
            <div className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#b5f5da]/35 hover:bg-white/[0.07]">
              <div className="flex items-center justify-between gap-3">
                <motion.span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#e0d4ff] to-[#9b86e8] text-[#2a1f4a]"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 3 + index * 0.4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <item.Icon className="h-5 w-5" />
                </motion.span>
                <motion.span
                  animate={{ opacity: [1, 0.55, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                  className="shrink-0 rounded-full bg-[#ffd98a]/15 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.15em] text-[#ffe9b0]"
                >
                  Coming soon
                </motion.span>
              </div>

              <h3 className="mt-4 font-serif text-xl text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{item.description}</p>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-all duration-1000 group-hover:left-full"
              />
            </div>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
}