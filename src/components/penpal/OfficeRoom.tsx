"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, Mail, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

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
  readonly children?: ReactNode;
}

/**
 * Full-page virtual office. Wall with window, desk with lamp, chair, and letter box on the right.
 * Pen pals sit on a side shelf, so the room fills the screen and the shelf never covers the desk.
 */
export function OfficeRoom({ pals, unreadTotal, awaitingTotal, signedIn, children }: OfficeRoomProps) {
  const reduceMotion = useReducedMotion();
  const [boxOpen, setBoxOpen] = useState(false);

  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      {/* Wall */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#3a2d63] via-[#2d2350] to-[#1e1638]" />

      {/* Window */}
      <div className="absolute left-1/2 top-[12%] h-[38%] w-[min(60vw,36rem)] -translate-x-1/2 overflow-hidden rounded-t-[999px] border-[6px] border-[#4b3d7a] bg-gradient-to-b from-[#7fb6ff]/40 via-[#cfeaff]/20 to-[#ffd29a]/30">
        <motion.div
          aria-hidden="true"
          className="absolute right-[18%] top-[18%] h-14 w-14 rounded-full bg-[#fff3b8]/80"
          animate={reduceMotion ? undefined : { opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
      </div>

      {/* Floor */}
      <div className="absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-t from-[#171230] to-[#2d2350]" />

      {/* Desk */}
      <div className="absolute bottom-[30%] left-1/2 h-5 w-[min(70vw,44rem)] -translate-x-1/2 rounded-md bg-[#8a6a4a] shadow-xl" />
      <div className="absolute bottom-[25%] left-[calc(50%-min(35vw,22rem))] h-[calc(30%-0px)] w-3 bg-[#6b5238]" />
      <div className="absolute bottom-[25%] left-[calc(50%+min(35vw,22rem)-0.75rem)] h-[30%] w-3 bg-[#6b5238]" />

      {/* Lamp on the desk */}
      <div className="absolute bottom-[calc(30%+1.25rem)] left-[calc(50%-min(30vw,18rem))] h-16 w-1 bg-[#c9a77a]" />
      <motion.div
        aria-hidden="true"
        className="absolute bottom-[calc(30%+4.5rem)] left-[calc(50%-min(30vw,18rem)-0.75rem)] h-6 w-10 rounded-t-full bg-[#ffd98a] shadow-[0_0_40px_#ffd98a]"
        animate={reduceMotion ? undefined : { opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 3, repeat: Infinity }}
      />

      {/* Chair */}
      <div className="absolute bottom-[calc(30%-0.5rem)] left-1/2 h-16 w-20 -translate-x-1/2 rounded-b-2xl rounded-t-md bg-[#4b3d7a]" aria-hidden="true" />
      <div className="absolute bottom-[calc(30%-0.5rem)] left-1/2 h-40 w-3 -translate-x-1/2 translate-y-0 bg-[#3a2d63]" aria-hidden="true" />

      {/* Letter box on the desk, right side */}
      <button
        type="button"
        onClick={() => setBoxOpen((open) => !open)}
        aria-expanded={boxOpen}
        aria-label={unreadTotal > 0 ? `Letter box, ${unreadTotal} new letters` : "Letter box"}
        className="absolute bottom-[calc(30%+1.25rem)] right-[calc(50%-min(30vw,18rem))] flex flex-col items-center focus-visible:outline-2 focus-visible:outline-white"
      >
        <motion.span
          className="relative flex h-20 w-24 items-end justify-center rounded-t-[2.25rem] rounded-b-lg border-2 border-[#ffd29a]/40 bg-gradient-to-b from-[#ffd29a] to-[#c98f5a] shadow-lg"
          animate={unreadTotal > 0 && !reduceMotion ? { y: [0, -5, 0] } : undefined}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="mb-2 h-1 w-12 rounded-full bg-[#3b2a18]/60" />
          {unreadTotal > 0 ? (
            <motion.span
              className="absolute -right-2 -top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#ffb8d6] px-1.5 text-xs font-semibold text-[#2a1f4a] shadow"
              animate={reduceMotion ? undefined : { scale: [1, 1.15, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            >
              {unreadTotal}
            </motion.span>
          ) : null}
        </motion.span>
        <span className="mt-2 text-[11px] uppercase tracking-[0.2em] text-white/70">Letter box</span>
      </button>

      {awaitingTotal > 0 ? (
        <motion.div
          aria-hidden="true"
          className="absolute left-[8%] top-[8%] flex items-center gap-2 rounded-full border border-[#ffd29a]/30 bg-[#241a40]/70 px-4 py-2 text-sm text-[#ffe6bd] backdrop-blur"
          animate={reduceMotion ? undefined : { opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2.6, repeat: Infinity }}
        >
          <Sparkles className="h-4 w-4" />
          {awaitingTotal} on the way
        </motion.div>
      ) : null}

      {/* Letter box panel */}
      <AnimatePresence initial={false}>
        {boxOpen ? (
          <motion.div
            key="box"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="absolute left-6 top-28 z-10 w-[min(22rem,calc(100vw-3rem))] rounded-3xl border border-white/10 bg-[#241a40]/95 p-6 shadow-2xl backdrop-blur"
          >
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
              <p className="mt-2 text-sm text-white/55">
                {awaitingTotal} {awaitingTotal === 1 ? "letter is" : "letters are"} on the way. Each stays sealed until it arrives.
              </p>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Pen pal shelf on the right edge */}
      <aside className="absolute bottom-6 right-6 top-28 z-10 w-[min(20rem,calc(100vw-3rem))] overflow-y-auto rounded-3xl border border-white/10 bg-[#241a40]/85 p-5 shadow-2xl backdrop-blur [scrollbar-width:thin]">
        <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Your pen pals</p>
        {pals.length === 0 ? (
          <p className="mt-3 text-sm text-white/55">No pen pals yet. Add a member from the community list.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {pals.map((pal) => (
              <li key={pal.id}>
                <Link
                  href={`/community/pen-pal/${pal.id}`}
                  className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 transition hover:-translate-y-0.5 hover:border-[#b5f5da]/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] font-semibold text-[#2a1f4a]">
                    {pal.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">{pal.name}</span>
                    {pal.awaiting ? (
                      <span className="flex items-center gap-1 text-xs text-[#ffe6bd]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        A letter is on its way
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
      </aside>
    </div>
  );
}