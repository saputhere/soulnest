"use client";

import { motion } from "framer-motion";
import { Cloud, Feather, Flower2, Leaf, type LucideIcon, Moon, Sparkles, Sprout, Star, Waves } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveMemoryResultAction } from "@/app/play/actions";
import { PlayCard } from "@/components/play/PlayKit";
import { MEMORY_GAME_ID } from "@/lib/games/gameCatalog";
import { GameResult } from "./GameResult";

const CARDS: readonly { readonly Icon: LucideIcon; readonly label: string }[] = [
  { Icon: Moon, label: "Moon" },
  { Icon: Star, label: "Star" },
  { Icon: Flower2, label: "Flower" },
  { Icon: Leaf, label: "Leaf" },
  { Icon: Feather, label: "Feather" },
  { Icon: Sprout, label: "Sprout" },
  { Icon: Waves, label: "Waves" },
  { Icon: Cloud, label: "Cloud" },
];

const FLIP_BACK_MS = 800;
const FLIP_EASE = [0.22, 1, 0.36, 1] as const;

/** Keeps each face hidden when it faces away, so only the side toward the viewer shows. */
const HIDDEN_BACK = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDeck(): number[] {
  const indexes = CARDS.map((_, index) => index);
  return shuffle([...indexes, ...indexes]);
}

interface MemoryGameProps {
  readonly best: number | null;
}

/** Calm matching game with 3D card flips. No timer. The deck is shuffled after mount, so server and browser match. */
export function MemoryGame({ best }: MemoryGameProps) {
  const router = useRouter();
  const [deck, setDeck] = useState<number[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [phase, setPhase] = useState<"playing" | "saving" | "done">("playing");
  const [points, setPoints] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lockRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDeck(buildDeck());
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (deck.length === 0 || matched.length !== deck.length || phase !== "playing") return;

    setPhase("saving");
    saveMemoryResultAction({ gameId: MEMORY_GAME_ID, moves }).then((result) => {
      if (result.status === "saved") setPoints(result.points);
      else setError(result.message);
      setPhase("done");
    });
  }, [matched.length, deck.length, phase, moves]);

  function flip(index: number): void {
    if (lockRef.current || phase !== "playing" || open.includes(index) || matched.includes(index)) return;

    const next = [...open, index];
    setOpen(next);
    if (next.length < 2) return;

    lockRef.current = true;
    setMoves((count) => count + 1);
    const [first, second] = next;

    if (deck[first] === deck[second]) {
      setMatched((current) => [...current, first, second]);
      setOpen([]);
      lockRef.current = false;
    } else {
      timerRef.current = window.setTimeout(() => {
        setOpen([]);
        lockRef.current = false;
      }, FLIP_BACK_MS);
    }
  }

  if (phase === "done") {
    return (
      <GameResult
        points={points}
        best={best}
        error={error}
        onAgain={() => router.push(`/play/${MEMORY_GAME_ID}?run=${Date.now()}`)}
      />
    );
  }

  return (
    <PlayCard>
      <div className="flex items-center justify-between text-xs text-white/55">
        <span className="flex items-center gap-1.5">
          <Flower2 className="h-3.5 w-3.5 text-[#b5f5da]" aria-hidden="true" />
          Moves: {moves}
        </span>
        <span className="flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 text-[#ffd98a]" aria-hidden="true" />
          {matched.length / 2} of {CARDS.length} pairs
        </span>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-2.5 sm:gap-3" role="group" aria-label="Memory cards">
        {deck.length === 0
          ? Array.from({ length: 16 }, (_, index) => (
              <div key={index} className="aspect-square animate-pulse rounded-2xl bg-white/5" />
            ))
          : deck.map((cardIndex, index) => {
              const card = CARDS[cardIndex];
              const isRevealed = open.includes(index) || matched.includes(index);
              const isMatched = matched.includes(index);

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => flip(index)}
                  aria-label={isRevealed ? `Card: ${card.label}` : "Hidden card"}
                  className="relative aspect-square focus-visible:outline-2 focus-visible:outline-white"
                  style={{ perspective: "800px" }}
                >
                  {/* Only this wrapper rotates. Framer Motion sets its transform, and the faces stay untouched. */}
                  <motion.div
                    className="relative h-full w-full"
                    style={{ transformStyle: "preserve-3d" }}
                    animate={{ rotateY: isRevealed ? 180 : 0 }}
                    transition={{ duration: 0.5, ease: FLIP_EASE }}
                  >
                    {/* Front face: shows the sparkle. */}
                    <span
                      className="absolute inset-0 flex items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-[#c9f7e3]/25 to-[#cfeaff]/10 text-white/70"
                      style={HIDDEN_BACK}
                    >
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </span>

                    {/* Back face: the symbol. Pre-rotated, so it's correct once the wrapper turns. */}
                    <span
                      className={`absolute inset-0 flex items-center justify-center rounded-2xl border text-[#f5eefc] ${
                        isMatched ? "border-[#b5f5da]/60 bg-[#b5f5da]/20" : "border-white/20 bg-white/10"
                      }`}
                      style={{ ...HIDDEN_BACK, transform: "rotateY(180deg)" }}
                    >
                      <motion.span
                        className="flex h-full w-full items-center justify-center"
                        animate={isMatched ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                        transition={{ duration: 0.5 }}
                      >
                        <card.Icon className="h-7 w-7 sm:h-9 sm:w-9" aria-hidden="true" />
                      </motion.span>
                    </span>
                  </motion.div>
                </button>
              );
            })}
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-white/40">
        <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
        No timer. Go at your own pace.
      </p>
    </PlayCard>
  );
}