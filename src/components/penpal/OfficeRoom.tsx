"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, Mail, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export interface OfficePal {
  readonly id: string;
  readonly name: string;
  readonly unreadCount: number;
  readonly awaiting: boolean;
}

interface OfficeRoomProps {
  readonly pals: readonly OfficePal[];
  readonly unreadTotal: number;
  readonly awaitingTotal: number;
  readonly signedIn: boolean;
  readonly children?: React.ReactNode;
}

/** The virtual office. Background, desk, chair, and letter box are drawn with CSS, so no images are needed. */
export function OfficeRoom({ pals, unreadTotal, awaitingTotal, signedIn, children }: OfficeRoomProps) {
  const reduceMotion = useReducedMotion();
  const [boxOpen, setBoxOpen] = useState(false);

  return (
    <section aria-label="Pen pal office" className="relative overflow-hidden rounded-[2.5rem] border border-white/10 shadow-2xl">
      {/* Wall and window */}
      <div className="relative h-72 bg-gradient-to-b from-[#3a2d63] via-[#2d2350] to-[#241a40] sm:h-80">
        <div className="absolute left-1/2 top-10 h-40 w-56 -translate-x-1/2 overflow-hidden rounded-t-[999px] border-4 border-[#4b3d7a] bg-gradient-to-b from-[#7fb6ff]/40 via-[#cfeaff]/20 to-[#ffd29a]/30">
          <motion.div
            aria-hidden="true"
            className="absolute right-6 top-6 h-10 w-10 rounded-full bg-[#fff3b8]/80 blur-[1px]"
            animate={reduceMotion ? undefined : { opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#2a1f4a]/60 to-transparent" />
        </div>

        {/* Floor */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1e1638] to-[#2d2350]" />

        {/* Desk, lamp, chair */}
        <div className="absolute bottom-16 left-1/2 h-4 w-72 -translate-x-1/2 rounded-md bg-[#8a6a4a] shadow-lg sm:w-96" />
        <div className="absolute bottom-20 left-1/2 h-16 w-3 -translate-x-[9rem] bg-[#6b5238] sm:-translate-x-[11rem]" />
        <motion.div
          aria-hidden="true"
          className="absolute bottom-[5.5rem] left-1/2 h-9 w-9 -translate-x-[10rem] rounded-full bg-[#ffd98a] shadow-[0_0_30px_#ffd98a] sm:-translate-x-[12.5rem]"
          animate={reduceMotion ? undefined : { opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <div className="absolute bottom-10 left-1/2 h-14 w-14 -translate-x-1/2 rounded-b-2xl rounded-t-md bg-[#4b3d7a]" aria-hidden="true" />

        {/* Letter box on the right */}
        <button
          type="button"
          onClick={() => setBoxOpen((open) => !open)}
          aria-expanded={boxOpen}
          aria-label={unreadTotal > 0 ? `Letter box, ${unreadTotal} new letters` : "Letter box"}
          className="absolute bottom-16 right-[12%] flex flex-col items-center focus-visible:outline-2 focus-visible:outline-white"
        >
          <motion.span
            className="relative flex h-16 w-20 items-end justify-center rounded-t-[2rem] rounded-b-lg border-2 border-[#ffd29a]/40 bg-gradient-to-b from-[#ffd29a] to-[#c98f5a] shadow-lg"
            animate={unreadTotal > 0 && !reduceMotion ? { y: [0, -4, 0] } : undefined}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <span className="mb-2 h-1 w-10 rounded-full bg-[#3b2a18]/60" />
            {unreadTotal > 0 ? (
              <motion.span
                className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#ffb8d6] px-1.5 text-xs font-semibold text-[#2a1f4a] shadow"
                animate={reduceMotion ? undefined : { scale: [1, 1.15, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              >
                {unreadTotal}
              </motion.span>
            ) : null}
          </motion.span>
          <span className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/60">Letter box</span>
        </button>

        {awaitingTotal > 0 ? (
          <motion.div
            aria-hidden="true"
            className="absolute left-[12%] top-8 flex items-center gap-2 rounded-full border border-[#ffd29a]/30 bg-[#241a40]/70 px-3 py-1.5 text-xs text-[#ffe6bd]"
            animate={reduceMotion ? undefined : { opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.6, repeat: Infinity }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {awaitingTotal} on the way
          </motion.div>
        ) : null}
      </div>

      {/* Letter box panel */}
      <AnimatePresence initial={false}>
        {boxOpen ? (
          <motion.div
            key="box"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="overflow-hidden bg-[#241a40]/95"
          >
            <div className="relative p-6">
              <button
                type="button"
                onClick={() => setBoxOpen(false)}
                aria-label="Close letter box"
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="font-serif text-xl text-white">
                {!signedIn
                  ? "Sign in to receive letters"
                  : unreadTotal > 0
                    ? `You have ${unreadTotal} ${unreadTotal === 1 ? "letter" : "letters"} waiting`
                    : "No new letters right now"}
              </p>
              {awaitingTotal > 0 ? (
                <p className="mt-1 text-sm text-white/55">
                  {awaitingTotal} {awaitingTotal === 1 ? "letter is" : "letters are"} on the way. Each one stays sealed until it arrives.
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Pen pal shelf */}
      <div className="bg-[#241a40]/90 p-6">
        <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Your pen pals</p>
        {pals.length === 0 ? (
          <p className="mt-3 text-sm text-white/55">
            No pen pals yet. Visit the community members list and add someone to your desk.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pals.map((pal) => (
              <li key={pal.id}>
                <Link
                  href={`/community/pen-pal/${pal.id}`}
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:-translate-y-0.5 hover:border-[#b5f5da]/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] font-semibold text-[#2a1f4a]">
                    {pal.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">{pal.name}</span>
                    {pal.awaiting ? (
                      <span className="flex items-center gap-1 text-xs text-[#ffe6bd]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Awaiting a surprise
                      </span>
                    ) : pal.unreadCount > 0 ? (
                      <span className="flex items-center gap-1 text-xs text-[#ffb8d6]">
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        {pal.unreadCount} new {pal.unreadCount === 1 ? "letter" : "letters"}
                      </span>
                    ) : (
                      <span className="text-xs text-white/45">Write a letter</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </section>
  );
}