"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { Check } from "lucide-react";
import { useMemo } from "react";

export type SendPhase = "writing" | "sealing" | "sent";

interface LetterSendAnimationProps {
  readonly phase: SendPhase;
  /** Shown once the letter has left the desk. */
  readonly doneLabel?: string;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN = [0.5, 0, 0.75, 0] as const;
const INK = "#7a2f3f";
const WAX = "#9b2f3f";
const PAPER_EDGE = "#d9c7a6";
const HEART_PATH = "M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z";

interface HeartSpec {
  readonly x: number;
  readonly delay: number;
}

const HEARTS: readonly HeartSpec[] = [
  { x: -56, delay: 0.5 },
  { x: -28, delay: 0.66 },
  { x: 2, delay: 0.52 },
  { x: 30, delay: 0.72 },
  { x: 54, delay: 0.58 },
  { x: 14, delay: 0.84 },
];

/** The date shown in the postmark, in Sri Lanka time, for example "11 DEC 2026". */
function postmarkDate(): string {
  return new Date()
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Colombo" })
    .toUpperCase();
}

/**
 * The sending sequence over the paper:
 * 1. A soft veil settles, and the envelope rises into place.
 * 2. The flap folds shut, and a wax seal presses down with a ripple.
 * 3. A postmark thuds onto the stamp, and the envelope flies off with hearts rising.
 * Renders nothing while the letter is being written.
 */
export function LetterSendAnimation({ phase, doneLabel = "Sealed and on its way" }: LetterSendAnimationProps) {
  const reduce = useReducedMotion();
  const dateLine = useMemo(() => postmarkDate(), []);
  const stage = phase === "sent" ? "fly" : "seal";

  const veil: Variants = {
    hidden: { opacity: 0 },
    seal: { opacity: 1, transition: { duration: 0.4, ease: EASE_OUT } },
    fly: { opacity: 0, transition: { duration: 0.7, delay: 0.55, ease: EASE_OUT } },
  };

  const envelope: Variants = {
    hidden: { opacity: 0, y: "35%", scale: 0.9 },
    seal: { opacity: 1, y: "0%", scale: 1, transition: { duration: 0.75, ease: EASE_OUT } },
    fly: reduce
      ? { opacity: 0, transition: { duration: 0.3 } }
      : {
          opacity: [1, 1, 0],
          x: "95%",
          y: "-170%",
          rotate: -16,
          scale: 0.3,
          transition: { duration: 1.1, delay: 0.1, ease: EASE_IN, times: [0, 0.7, 1] },
        },
  };

  const flap: Variants = {
    hidden: { rotateX: 165 },
    seal: { rotateX: 0, transition: { delay: 0.55, duration: 0.6, ease: EASE_OUT } },
    fly: { rotateX: 0 },
  };

  const waxSeal: Variants = {
    hidden: { scale: 0, opacity: 0 },
    seal: {
      scale: [0, 1.22, 1],
      opacity: [0, 1, 1],
      transition: { delay: 1.15, duration: 0.6, times: [0, 0.6, 1], ease: "easeOut" },
    },
    fly: { scale: 1, opacity: 1 },
  };

  const ripple: Variants = {
    hidden: { scale: 1, opacity: 0 },
    seal: {
      scale: [1, 2.5],
      opacity: [0.7, 0],
      transition: { delay: 1.6, duration: 0.8, ease: "easeOut" },
    },
    fly: { opacity: 0 },
  };

  const postmark: Variants = {
    hidden: { opacity: 0, scale: 1.9, rotate: -32 },
    seal: { opacity: 0, scale: 1.9, rotate: -32 },
    fly: reduce
      ? { opacity: 0.85, scale: 1, rotate: -12, transition: { duration: 0.2 } }
      : {
          opacity: [0, 0.9, 0.85],
          scale: [1.9, 0.92, 1],
          rotate: -12,
          transition: { delay: 0.45, duration: 0.45, ease: "easeOut", times: [0, 0.5, 1] },
        },
  };

  const heart: Variants = {
    hidden: { opacity: 0, x: 0, y: 0, scale: 0.6 },
    seal: { opacity: 0, x: 0, y: 0, scale: 0.6 },
    fly: (spec: HeartSpec) => ({
      opacity: [0, 1, 0],
      x: [0, spec.x],
      y: [0, -90, -150],
      scale: [0.6, 1.1, 0.9],
      transition: { delay: spec.delay, duration: 1.7, ease: "easeOut", times: [0, 0.4, 1] },
    }),
  };

  const doneChip: Variants = {
    hidden: { opacity: 0, y: 12 },
    seal: { opacity: 0, y: 12 },
    fly: { opacity: 1, y: 0, transition: { delay: 0.9, duration: 0.4, ease: EASE_OUT } },
  };

  return (
    <AnimatePresence>
      {phase !== "writing" ? (
        <motion.div
          key="send-overlay"
          variants={veil}
          initial="hidden"
          animate={stage}
          exit={{ opacity: 0, transition: { duration: 0.3 } }}
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden bg-[#fff8ef]/40 backdrop-blur-[1.5px]"
          role="status"
          aria-live="polite"
        >
          {/* Envelope, centred on the paper. Flap and seal are children so they move with it. */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              variants={envelope}
              className="relative aspect-[3/2] w-[62%] drop-shadow-[0_18px_24px_rgba(59,31,58,0.28)]"
              style={{ perspective: 900 }}
            >
              <svg viewBox="0 0 240 160" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <rect x="1" y="1" width="238" height="158" rx="6" fill="#fffaf2" stroke={PAPER_EDGE} strokeWidth="1.5" />
                <path d="M1 7 L120 100 L239 7" fill="none" stroke="#e6d3b1" strokeWidth="1.5" />
              </svg>

              <motion.svg
                variants={flap}
                viewBox="0 0 240 160"
                className="absolute inset-0 h-full w-full"
                style={{ transformOrigin: "50% 0%", backfaceVisibility: "hidden" }}
                aria-hidden="true"
              >
                <path
                  d="M1 7 L120 100 L239 7 Z"
                  fill="#f5ead6"
                  stroke={PAPER_EDGE}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </motion.svg>

              <div className="absolute inset-0 flex items-end justify-center pb-[23%]">
                <motion.div variants={waxSeal} className="relative aspect-square w-[24%]">
                  <motion.span
                    variants={ripple}
                    className="absolute inset-0 rounded-full border-2"
                    style={{ borderColor: WAX }}
                    aria-hidden="true"
                  />
                  <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow-md" aria-hidden="true">
                    <circle cx="20" cy="20" r="18" fill={WAX} />
                    <circle cx="20" cy="20" r="14.5" fill="none" stroke="#7a2232" strokeWidth="1" opacity="0.6" />
                    <path
                      transform="translate(12 12) scale(0.67)"
                      d={HEART_PATH}
                      fill="#f3d6c4"
                      opacity="0.9"
                    />
                    <circle cx="13" cy="13" r="2.6" fill="#ffffff" opacity="0.18" />
                  </svg>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Hearts rising from the envelope as it leaves. Skipped for reduced motion. */}
          {reduce ? null : (
            <div className="absolute left-1/2 top-1/2 h-0 w-0" aria-hidden="true">
              {HEARTS.map((spec) => (
                <motion.span
                  key={spec.x}
                  custom={spec}
                  variants={heart}
                  className="absolute left-0 top-0 block h-4 w-4"
                  style={{ marginLeft: -8, marginTop: -8 }}
                >
                  <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
                    <path d={HEART_PATH} fill="#ff9fb5" />
                  </svg>
                </motion.span>
              ))}
            </div>
          )}

          {/* Postmark over the stamp in the top right corner of the paper. */}
          <motion.svg
            variants={postmark}
            viewBox="0 0 100 100"
            className="absolute"
            style={{ top: "1.5cqw", right: "3cqw", width: "24cqw", height: "24cqw", mixBlendMode: "multiply" }}
            fill="none"
            stroke={INK}
            aria-hidden="true"
          >
            <path id="soulnest-postmark-arc" d="M 14 50 A 36 36 0 0 1 86 50" />
            <circle cx="50" cy="50" r="46" strokeWidth="2.5" />
            <circle cx="50" cy="50" r="36" strokeWidth="1" />
            <text
              fill={INK}
              stroke="none"
              fontSize="9"
              fontWeight="700"
              letterSpacing="2"
              fontFamily="Georgia, serif"
            >
              <textPath href="#soulnest-postmark-arc" startOffset="50%" textAnchor="middle">
                SOULNEST · SRI LANKA
              </textPath>
            </text>
            <text
              x="50"
              y="55"
              textAnchor="middle"
              fill={INK}
              stroke="none"
              fontSize="9"
              fontWeight="700"
              letterSpacing="1"
              fontFamily="Georgia, serif"
            >
              {dateLine}
            </text>
            <path d="M 20 70 Q 35 64 50 70 T 80 70" strokeWidth="1.2" />
            <path d="M 24 76 Q 37 70 50 76 T 76 76" strokeWidth="1" />
          </motion.svg>

          {/* A short confirmation once the envelope has gone. */}
          <motion.div
            variants={doneChip}
            className="absolute inset-x-0 flex justify-center"
            style={{ bottom: "3cqw" }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2a1f4a]/90 px-4 py-1.5 text-xs font-semibold text-[#b5f5da] shadow-lg">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {doneLabel}
            </span>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}