"use client";

import { motion } from "framer-motion";
import { Leaf, Moon, Sparkles, Trophy } from "lucide-react";
import { Confetti, PlayButton } from "@/components/play/PlayKit";

interface GameResultProps {
  readonly points: number | null;
  readonly best: number | null;
  readonly error: string | null;
  readonly onAgain: () => void;
}

export function GameResult({ points, best, error, onAgain }: GameResultProps) {
  const isNewBest = points !== null && points > 0 && points >= (best ?? 0);
  const shownBest = Math.max(best ?? 0, points ?? 0);
  const Icon = error ? Moon : isNewBest ? Trophy : Leaf;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/85 p-8 text-center shadow-2xl"
    >
      {isNewBest && !error ? <Confetti /> : null}

      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.15 }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] text-[#2a1f4a]"
        aria-hidden="true"
      >
        <Icon className="h-8 w-8" />
      </motion.span>

      <p className="mt-4 text-xs uppercase tracking-[0.25em] text-white/45">Round complete</p>

      {error ? (
        <p role="status" className="mt-4 text-sm text-rose-300">
          {error}
        </p>
      ) : (
        <>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="mt-3 font-serif text-6xl text-white"
          >
            {points ?? "—"}
          </motion.p>
          <p className="mt-1 text-sm text-white/55">points this round</p>
          <p className="mt-4 text-sm text-[#b5f5da]">
            {isNewBest ? "New personal best. Lovely work!" : `Your best so far: ${shownBest}`}
          </p>
        </>
      )}

      <div className="mt-8 flex justify-center">
        <PlayButton onClick={onAgain}>
          <span className="inline-flex items-center gap-2">
            Play again
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
        </PlayButton>
      </div>
    </motion.div>
  );
}