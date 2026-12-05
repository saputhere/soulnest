"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, Mail, Sparkles, Users, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AnalogClock } from "./AnalogClock";
import { FADE, PERIOD_ORDER, THEMES, type Period } from "./office-room-theme";
import { useRoomPeriod } from "./use-room-period";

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
  /** Extra content shown at the foot of the pen pal card, such as a sign-in button. */
  readonly children?: ReactNode;
  /** Pin a time of day, for previews and tests. Defaults to the viewer's local time. */
  readonly previewPeriod?: Period;
}

const WALL_WIDTH_STRIPES = "repeating-linear-gradient(90deg, rgba(255,255,255,0.028) 0 2px, transparent 2px 56px)";
const FLOOR_PLANKS = "repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0 2px, transparent 2px 84px)";
const CURTAIN_FOLDS = "repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0 3px, rgba(255,255,255,0.05) 3px 9px, transparent 9px 14px)";

/**
 * Full-page virtual office with a look for morning, day, evening, and night, following the viewer's clock.
 * Click the desk lamp to switch it on or off. It is on by default in the evening and at night.
 * An analog wall clock shows the viewer's own time. The pen pal card is a sidebar on wide screens and a
 * slide-in drawer on smaller ones, so it never covers the room.
 */
export function OfficeRoom({ pals, unreadTotal, awaitingTotal, signedIn, children, previewPeriod }: OfficeRoomProps) {
  const reduceMotion = useReducedMotion();
  const [boxOpen, setBoxOpen] = useState(false);
  const [palsOpen, setPalsOpen] = useState(false);
  const [lampSwitch, setLampSwitch] = useState<boolean | null>(null);
  const { period, theme } = useRoomPeriod(previewPeriod);

  const lampOn = lampSwitch ?? (period === "evening" || period === "night");
  const lightLevel = lampOn ? 0.75 : 0;

  return (
    <div data-period={period} className="relative min-h-dvh w-full overflow-hidden bg-[#1e1638]">
      {/* Wall */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-[26%] top-0 bg-gradient-to-b from-[#3d3068] via-[#33285c] to-[#2a2050]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-[26%] top-0" style={{ backgroundImage: WALL_WIDTH_STRIPES }} />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[26%] top-0"
        style={{ backgroundColor: theme.wallOverlay, transition: `background-color ${FADE}` }}
      />

      {/* Crown moulding */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-3 bg-[#4b3d7a] shadow-[0_6px_14px_rgba(0,0,0,0.25)]" />

      {/* Wainscot panelling */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-[26%] h-[22%] bg-[#2b2150]" />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[26%] h-[22%]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent 0 calc(12rem - 2px), rgba(255,255,255,0.07) calc(12rem - 2px) 12rem)",
        }}
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-[calc(26%+22%)] h-1.5 bg-[#5a4a8f]" />

      {/* Baseboard */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-[26%] h-4 bg-[#4b3d7a] shadow-[0_-2px_0_rgba(255,255,255,0.08)]" />

      {/* Window */}
      <div aria-hidden="true" className="absolute left-1/2 top-[6%] h-1.5 w-[min(72vw,43rem)] -translate-x-1/2 rounded-full bg-[#c9a77a]" />
      <div className="absolute left-1/2 top-[9%] h-[38%] w-[min(54vw,32rem)] -translate-x-1/2 overflow-hidden rounded-t-[999px] border-[6px] border-[#5a4a8f] bg-[#2a2050]">
        {PERIOD_ORDER.map((p) => (
          <div
            key={p}
            aria-hidden="true"
            className="absolute inset-0 transition-opacity duration-[1500ms]"
            style={{ background: THEMES[p].sky, opacity: p === period ? 1 : 0 }}
          />
        ))}
        <div aria-hidden="true" className="absolute inset-0 transition-opacity duration-[1500ms]" style={{ opacity: theme.starsOpacity }}>
          <span className="absolute left-[22%] top-[14%] h-1 w-1 rounded-full bg-white/80" />
          <span className="absolute left-[38%] top-[8%] h-0.5 w-0.5 rounded-full bg-white/70" />
          <span className="absolute left-[62%] top-[26%] h-1 w-1 rounded-full bg-white/60" />
          <span className="absolute left-[30%] top-[34%] h-0.5 w-0.5 rounded-full bg-white/60" />
        </div>
        <motion.div
          aria-hidden="true"
          className="absolute inset-0"
          animate={reduceMotion ? undefined : { opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 4, repeat: Infinity }}
        >
          <div
            className="absolute rounded-full"
            style={{
              left: theme.body.left,
              top: theme.body.top,
              width: theme.body.size,
              height: theme.body.size,
              backgroundColor: theme.body.color,
              boxShadow: theme.body.glow,
              transition: `left ${FADE}, top ${FADE}, width ${FADE}, height ${FADE}, background-color ${FADE}, box-shadow ${FADE}`,
            }}
          />
        </motion.div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[22%] [clip-path:polygon(0_60%,18%_25%,38%_55%,60%_15%,82%_50%,100%_30%,100%_100%,0_100%)]"
          style={{ backgroundColor: theme.hills, transition: `background-color ${FADE}` }}
        />
        <div className="absolute inset-y-0 left-1/2 w-[6px] -translate-x-1/2 bg-[#5a4a8f]" />
        <div className="absolute inset-x-0 top-[45%] h-[6px] bg-[#5a4a8f]" />
      </div>
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[calc(9%+38%)] h-3 w-[min(60vw,36rem)] -translate-x-1/2 rounded-sm bg-[#6b5aa0] shadow-[0_6px_10px_rgba(0,0,0,0.3)]"
      />
      <div
        aria-hidden="true"
        className="absolute left-[calc(50%-min(36vw,21.5rem))] top-[6%] h-[44%] w-[min(10vw,4.5rem)] rounded-b-3xl bg-gradient-to-b from-[#8a4f7d] to-[#5e3566]"
        style={{ backgroundImage: CURTAIN_FOLDS }}
      />
      <div
        aria-hidden="true"
        className="absolute right-[calc(50%-min(36vw,21.5rem))] top-[6%] h-[44%] w-[min(10vw,4.5rem)] rounded-b-3xl bg-gradient-to-b from-[#8a4f7d] to-[#5e3566]"
        style={{ backgroundImage: CURTAIN_FOLDS }}
      />

      {/* Wall clock, between the left curtain and the framed pictures. Hidden on small phones to keep the room clear. */}
      <div
        aria-hidden="false"
        className="absolute left-[calc(50%-min(36vw,21.5rem)-9.5rem)] top-[20%] hidden sm:block"
      >
        <AnalogClock size={96} />
      </div>

      {/* Wall decor */}
      <div aria-hidden="true" className="absolute left-[7%] top-[40%] hidden md:block">
        <div className="h-28 w-24 rounded-sm border-[5px] border-[#c9a77a] bg-gradient-to-br from-[#ffd1e5] via-[#cfeaff] to-[#b5f5da] shadow-lg" />
        <div className="ml-14 mt-3 h-16 w-16 rounded-sm border-[4px] border-[#c9a77a] bg-gradient-to-br from-[#ffd29a] to-[#ff9ec1] shadow-lg" />
      </div>
      <div aria-hidden="true" className="absolute left-[calc(50%-min(36vw,21.5rem)-14rem)] top-[44%] hidden lg:block">
        <div className="flex items-end gap-1 px-2">
          <span className="h-12 w-3 rounded-sm bg-[#ffb8d6]" />
          <span className="h-14 w-4 rounded-sm bg-[#b5f5da]" />
          <span className="h-10 w-3 rounded-sm bg-[#ffd29a]" />
          <span className="h-[3.25rem] w-4 rounded-sm bg-[#cfeaff]" />
          <span className="ml-2 h-8 w-8 rounded-full bg-[#c98f5a]" />
        </div>
        <div className="h-2 w-40 rounded-sm bg-[#8a6a4a] shadow-[0_6px_10px_rgba(0,0,0,0.3)]" />
      </div>

      {/* Lamp glow on the wall */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[34%] left-[calc(50%-min(30vw,18rem)-9rem)] h-[22rem] w-[18rem]"
        style={{ opacity: lightLevel, transition: `opacity ${FADE}` }}
      >
        <motion.div
          className="h-full w-full rounded-full"
          style={{ background: "radial-gradient(closest-side, rgba(255,217,138,0.28), transparent)" }}
          animate={reduceMotion || !lampOn ? undefined : { opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      </div>

      {/* Floor */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-b from-[#40304a] via-[#2a1f3d] to-[#171230]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[26%]" style={{ backgroundImage: FLOOR_PLANKS }} />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 h-[26%] w-[min(50vw,30rem)] -translate-x-1/2 [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)]"
        style={{ backgroundColor: theme.floorLight, transition: `background-color ${FADE}` }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[3%] left-1/2 h-[14%] w-[min(62vw,38rem)] -translate-x-1/2 rounded-[50%] border-4 border-[#ffb8d6]/40 bg-[#6a3a6e]/80 shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[5.5%] left-1/2 h-[9%] w-[min(50vw,30rem)] -translate-x-1/2 rounded-[50%] border-2 border-[#ffd29a]/30"
      />

      {/* Plant */}
      <div aria-hidden="true" className="absolute bottom-[calc(14%)] left-[calc(50%-min(35vw,22rem)-6rem)] hidden md:block">
        <div className="relative flex h-24 w-20 items-end justify-center">
          <span className="absolute bottom-10 left-1 h-16 w-6 origin-bottom -rotate-[28deg] rounded-[60%_60%_10%_10%] bg-[#4fae8a]" />
          <span className="absolute bottom-10 left-6 h-20 w-6 rounded-[60%_60%_10%_10%] bg-[#6bd0a6]" />
          <span className="absolute bottom-10 right-1 h-16 w-6 origin-bottom rotate-[28deg] rounded-[60%_60%_10%_10%] bg-[#4fae8a]" />
          <span className="relative h-12 w-16 rounded-b-xl rounded-t-sm bg-gradient-to-b from-[#d97a6a] to-[#a8503f]" />
        </div>
      </div>

      {/* Desk */}
      <div aria-hidden="true" className="absolute bottom-[9%] left-1/2 h-[5%] w-[min(68vw,42rem)] -translate-x-1/2 rounded-[50%] bg-black/30 blur-md" />
      <div aria-hidden="true" className="absolute bottom-[12%] left-[calc(50%-min(35vw,22rem)+0.5rem)] h-[calc(22%-0.5rem)] w-3 bg-[#6b5238]" />
      <div aria-hidden="true" className="absolute bottom-[12%] right-[calc(50%-min(35vw,22rem)+0.5rem)] h-[calc(22%-0.5rem)] w-3 bg-[#6b5238]" />
      <div aria-hidden="true" className="absolute bottom-[calc(34%-2.25rem)] left-1/2 h-9 w-[min(66vw,41rem)] -translate-x-1/2 bg-[#7a5c3f] shadow-inner">
        <span className="absolute left-1/2 top-1/2 h-1.5 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c9a77a]" />
      </div>
      <div
        aria-hidden="true"
        className="absolute bottom-[34%] left-1/2 h-4 w-[min(70vw,44rem)] -translate-x-1/2 rounded-md bg-gradient-to-b from-[#a37f58] to-[#8a6a4a] shadow-[0_10px_20px_rgba(0,0,0,0.35)]"
      />

      {/* Desk lamp */}
      <div
        aria-hidden="true"
        className="absolute bottom-[calc(34%+0.9rem)] left-[calc(50%-min(30vw,18rem)-2.5rem)] h-3 w-24 rounded-full bg-[#ffd98a] blur-sm"
        style={{ opacity: lightLevel * 0.45, transition: `opacity ${FADE}` }}
      />
      <div aria-hidden="true" className="absolute bottom-[calc(34%+1rem)] left-[calc(50%-min(30vw,18rem)-1rem)] h-3 w-10 rounded-t-full bg-[#c9a77a]" />
      <div aria-hidden="true" className="absolute bottom-[calc(34%+1rem)] left-[calc(50%-min(30vw,18rem))] h-16 w-1 bg-[#c9a77a]" />
      <div
        aria-hidden="true"
        className="absolute bottom-[calc(34%+1rem+3.75rem)] left-[calc(50%-min(30vw,18rem)-1.25rem)] h-6 w-11 rounded-t-full"
        style={{
          backgroundColor: lampOn ? theme.lampShade : "#4a3f6e",
          boxShadow: theme.lampShadow,
          transition: `background-color ${FADE}, box-shadow ${FADE}`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[calc(34%+1rem+3.75rem-0.35rem)] left-[calc(50%-min(30vw,18rem)-0.19rem)] h-2.5 w-2.5 rounded-full"
        style={{
          backgroundColor: lampOn ? theme.bulb : "#5a4d7a",
          boxShadow: lampOn ? "0 0 12px 3px rgba(255,230,160,0.8)" : "none",
          transition: `background-color ${FADE}, box-shadow ${FADE}`,
        }}
      />
      {/* Lamp switch: a clickable area over the lamp */}
      <button
        type="button"
        onClick={() => setLampSwitch(!lampOn)}
        aria-pressed={lampOn}
        aria-label={lampOn ? "Desk lamp is on. Turn off" : "Desk lamp is off. Turn on"}
        title={lampOn ? "Turn lamp off" : "Turn lamp on"}
        className="absolute bottom-[calc(34%+1rem)] left-[calc(50%-min(30vw,18rem)-1.75rem)] h-24 w-14 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-white"
      />

      {/* Notebook and mug */}
      <div aria-hidden="true" className="absolute bottom-[calc(34%+1rem)] left-[calc(50%-min(14vw,9rem))] h-2 w-20 -rotate-3 rounded-sm bg-[#cfeaff]" />
      <div aria-hidden="true" className="absolute bottom-[calc(34%+1rem+0.5rem)] left-[calc(50%-min(14vw,9rem)+0.5rem)] h-1.5 w-16 -rotate-3 rounded-sm bg-[#ffd1e5]" />
      <div aria-hidden="true" className="absolute bottom-[calc(34%+1rem)] left-[calc(50%+min(12vw,7rem))] h-7 w-6 rounded-b-md bg-[#ffe6bd]" />

      {/* Chair */}
      <div aria-hidden="true" className="absolute bottom-[7%] left-1/2 h-1.5 w-24 -translate-x-1/2 rounded-full bg-[#2a2050]" />
      <div aria-hidden="true" className="absolute bottom-[calc(7%-0.25rem)] left-[calc(50%-3rem)] h-2.5 w-2.5 rounded-full bg-[#171230]" />
      <div aria-hidden="true" className="absolute bottom-[calc(7%-0.25rem)] left-[calc(50%+2.1rem)] h-2.5 w-2.5 rounded-full bg-[#171230]" />
      <div aria-hidden="true" className="absolute bottom-[7%] left-1/2 h-[9%] w-2 -translate-x-1/2 bg-[#3a2d63]" />
      <div aria-hidden="true" className="absolute bottom-[16%] left-1/2 h-5 w-28 -translate-x-1/2 rounded-xl bg-[#5a4a8f] shadow-lg" />
      <div
        aria-hidden="true"
        className="absolute bottom-[calc(16%+1.25rem)] left-1/2 h-[7.5rem] w-24 -translate-x-1/2 rounded-t-[2rem] rounded-b-md bg-gradient-to-b from-[#6a5aa8] to-[#4b3d7a] shadow-lg"
      />

      {/* Letter box */}
      <button
        type="button"
        onClick={() => setBoxOpen((open) => !open)}
        aria-expanded={boxOpen}
        aria-label={unreadTotal > 0 ? `Letter box, ${unreadTotal} new letters` : "Letter box"}
        className="absolute bottom-[calc(34%+1rem)] right-[calc(50%-min(30vw,18rem)-1.5rem)] flex flex-col items-center focus-visible:outline-2 focus-visible:outline-white"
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

      {/* Vignette: stronger at night, lighter in daylight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at 50% 55%, transparent 45%, rgba(10,6,24,1) 100%)",
          opacity: theme.vignette,
          transition: `opacity ${FADE}`,
        }}
      />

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
            <p className="pr-8 font-serif text-xl text-white">
              {!signedIn
                ? "Sign in to receive letters"
                : unreadTotal > 0
                  ? `You have ${unreadTotal} ${unreadTotal === 1 ? "letter" : "letters"} waiting`
                  : "No new letters right now"}
            </p>
            {awaitingTotal > 0 ? (
              <p className="mt-2 text-sm text-white/55">
                {awaitingTotal} {awaitingTotal === 1 ? "letter is" : "letters are"} on the way. Each stays sealed until it
                arrives.
              </p>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Dimmed backdrop behind the drawer. Only exists on screens where the card is a drawer. */}
      {palsOpen ? (
        <button
          type="button"
          onClick={() => setPalsOpen(false)}
          aria-label="Close pen pals"
          className="absolute inset-0 z-20 cursor-default bg-black/40 min-[1400px]:hidden"
        />
      ) : null}

      {/* Pen pal card: a sidebar on wide screens, a slide-in drawer on smaller ones */}
      <aside
        id="pen-pal-card"
        className={`absolute bottom-28 right-3 top-24 z-30 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/95 shadow-2xl backdrop-blur transition-[transform,visibility] duration-300 min-[1400px]:visible min-[1400px]:bottom-6 min-[1400px]:right-6 min-[1400px]:top-28 min-[1400px]:z-10 min-[1400px]:w-[min(20rem,calc(100vw-3rem))] min-[1400px]:translate-x-0 min-[1400px]:bg-[#241a40]/85 ${
          palsOpen ? "visible translate-x-0" : "invisible translate-x-[calc(100%+1rem)]"
        }`}
      >
        <div className="border-b border-white/10 px-5 py-4">
          <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Your pen pals</p>
          <p className="mt-1 text-xs text-white/40">
            {pals.length === 0 ? "None yet" : `${pals.length} ${pals.length === 1 ? "pen pal" : "pen pals"}`}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 [scrollbar-width:thin]">
          {pals.length === 0 ? (
            <p className="px-1 py-2 text-sm leading-relaxed text-white/55">
              No pen pals yet. Add a member from the community list.
            </p>
          ) : (
            <ul className="space-y-3">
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
        </div>

        {children ? <div className="border-t border-white/10 p-4">{children}</div> : null}
      </aside>

      {/* Drawer toggle, top right level with the Home button. Hidden on wide screens, where the card is always visible. */}
      <button
        type="button"
        onClick={() => setPalsOpen((open) => !open)}
        aria-expanded={palsOpen}
        aria-controls="pen-pal-card"
        aria-label={palsOpen ? "Close pen pals" : unreadTotal > 0 ? `Open pen pals, ${unreadTotal} new letters` : "Open pen pals"}
        className="absolute right-4 top-5 z-40 flex h-12 items-center gap-2 rounded-full border border-white/15 bg-[#241a40]/90 px-4 text-sm font-semibold text-white shadow-xl backdrop-blur transition hover:bg-[#2e2252] focus-visible:outline-2 focus-visible:outline-white sm:right-8 sm:top-8 min-[1400px]:hidden"
      >
        {palsOpen ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Users className="h-4 w-4 text-[#b5f5da]" aria-hidden="true" />
        )}
        <span>{palsOpen ? "Close" : "Pen pals"}</span>
        {!palsOpen && unreadTotal > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffb8d6] px-1.5 text-[11px] font-semibold text-[#2a2050]">
            {unreadTotal}
          </span>
        ) : null}
      </button>
    </div>
  );
}