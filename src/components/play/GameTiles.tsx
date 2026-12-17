"use client";

import { motion } from "framer-motion";
import { Car, Flower2, Gamepad2, Handshake, Mail, Package, Puzzle, ShoppingBag, Sparkles, Star, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { GameInfo } from "@/lib/games/gameCatalog";
import { containerVariants, itemVariants } from "./PlayKit";

const SHOP_DESCRIPTION = "Fly to earn coins. Spend them on stamps, papers, and profile pictures.";

const ICON: Record<string, LucideIcon> = {
  "memory-garden": Flower2,
  "brain-spark": Sparkles,
  "pattern-puzzles": Puzzle,
  "lane-drive": Car,
};

const TONE: Record<string, string> = {
  "memory-garden": "from-[#c9f7e3]/30 to-[#cfeaff]/5",
  "brain-spark": "from-[#fff3b8]/30 to-[#ffd1e5]/5",
  "pattern-puzzles": "from-[#e3d7ff]/30 to-[#cfeaff]/5",
  "lane-drive": "from-[#ffd29a]/30 to-[#ffb8d6]/5",
};

interface GameTilesProps {
  readonly games: readonly GameInfo[];
  readonly bests: Record<string, number>;
}

export function GameTiles({ games, bests }: GameTilesProps) {
  return (
    <motion.ul
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <motion.li variants={itemVariants} whileHover={{ y: -5 }} className="sm:col-span-2 lg:col-span-4">
        {/* A full navigation loads the standalone HTML response and its game-only permission headers. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/play/windbell"
          className="group flex flex-wrap items-center gap-5 rounded-3xl border border-white/15 bg-gradient-to-r from-[#523b70] via-[#382d59] to-[#243d50] p-6 text-white shadow-xl hover:border-white/40"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-[#ffb8d6]">
            <Mail aria-hidden="true" className="h-7 w-7" />
          </span>
          <div className="min-w-44 flex-1">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#ffccdf]">Sky post · Solo or 2–4 friends</p>
            <h2 className="mt-1 font-serif text-3xl">Windbell</h2>
            <p className="mt-1 text-sm text-white/75">
              Carry letters across five skies. Dress your courier and fly together with optional text and voice chat.
            </p>
            <p className="mt-2 text-xs text-white/60">Journey saved on this device. Room progress is shared.</p>
          </div>
          <span className="rounded-full bg-[#b5f5da] px-5 py-3 text-sm font-semibold text-[#241a40]">Take flight →</span>
        </a>
      </motion.li>

      {games.map((game) => {
        const Icon = ICON[game.id] ?? Sparkles;
        const best = bests[game.id];
        return (
          <motion.li key={game.id} variants={itemVariants} whileHover={{ y: -6 }} className="h-full">
            <Link
              href={`/play/${game.id}`}
              className={`group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b ${TONE[game.id] ?? ""} bg-[#241a40]/80 p-6 shadow-xl transition hover:border-white/25`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#b5f5da]">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-white/45">{game.tagline}</p>
              <h2 className="mt-1 font-serif text-2xl text-white">{game.title}</h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-white/60">{game.description}</p>
              <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-[#b5f5da] transition group-hover:bg-white/15">
                {best !== undefined ? (
                  <>
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    Your best: {best}
                  </>
                ) : (
                  "Play your first round"
                )}
              </span>
            </Link>
          </motion.li>
        );
      })}

      <motion.li variants={itemVariants} whileHover={{ y: -6 }} className="h-full sm:col-span-2 lg:col-span-4">
        <Link
          href="/play/team"
          className="group flex flex-col items-start gap-4 overflow-hidden rounded-3xl border border-[#b5f5da]/25 bg-gradient-to-r from-[#b5f5da]/10 via-[#cfeaff]/5 to-[#ffd1e5]/10 p-6 shadow-xl transition hover:border-[#b5f5da]/45 sm:flex-row sm:items-center sm:justify-between sm:p-7"
        >
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#b5f5da]">
              <Handshake className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">Together</p>
              <h2 className="mt-1 font-serif text-2xl text-white">Team play</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">
                Form a team of 2 to 4 members, take turns on a shared round, and see the team total on the weekly board.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-4 py-2 text-sm text-white transition group-hover:bg-white/15">
            Open team room
          </span>
        </Link>
      </motion.li>

      {/* Arcade pages are standalone HTML, so they use a full navigation. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <motion.li variants={itemVariants} whileHover={{ y: -6 }} className="h-full sm:col-span-1 lg:col-span-2">
        <a
          href="/play/arcade/lantern-catch"
          className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#ffd29a]/25 to-[#ffb8d6]/5 bg-[#241a40]/80 p-6 shadow-xl transition hover:border-white/25"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#ffd29a]">
            <Gamepad2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-white/45">Arcade · 60 seconds</p>
          <h2 className="mt-1 font-serif text-2xl text-white">Lantern Catch</h2>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-white/60">
            Move the basket to catch falling lanterns. Avoid the storm drops, and keep all three hearts.
          </p>
          <span className="mt-5 inline-flex w-fit rounded-full bg-white/10 px-3 py-1 text-xs text-[#b5f5da]">Play now</span>
        </a>
      </motion.li>

      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <motion.li variants={itemVariants} whileHover={{ y: -6 }} className="h-full sm:col-span-1 lg:col-span-2">
        <a
          href="/play/arcade/postal-sort"
          className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#cfeaff]/25 to-[#e3d7ff]/5 bg-[#241a40]/80 p-6 shadow-xl transition hover:border-white/25"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#cfeaff]">
            <Package className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-white/45">Arcade · 45 seconds</p>
          <h2 className="mt-1 font-serif text-2xl text-white">Postal Sort</h2>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-white/60">
            Read each letter&apos;s destination and tap the right country. Correct deliveries earn points, and wrong bins cost points.
          </p>
          <span className="mt-5 inline-flex w-fit rounded-full bg-white/10 px-3 py-1 text-xs text-[#b5f5da]">Play now</span>
        </a>
      </motion.li>

      <motion.li variants={itemVariants} whileHover={{ y: -6 }} className="h-full sm:col-span-2 lg:col-span-4">
        <Link
          href="/community/shop"
          className="group flex flex-col items-start gap-4 overflow-hidden rounded-3xl border border-[#ffd29a]/25 bg-gradient-to-r from-[#ffd29a]/10 via-[#ffd1e5]/5 to-[#cfeaff]/10 p-6 shadow-xl transition hover:border-[#ffd29a]/45 sm:flex-row sm:items-center sm:justify-between sm:p-7"
        >
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#ffd29a]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">Shop</p>
              <h2 className="mt-1 font-serif text-2xl text-white">Coin shop</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">{SHOP_DESCRIPTION}</p>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-4 py-2 text-sm text-white transition group-hover:bg-white/15">
            Open shop
          </span>
        </Link>
      </motion.li>
    </motion.ul>
  );
}