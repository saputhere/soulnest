"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Brush, Check, Clock, Eraser, Mail, Send, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { sendLetterAction, type MailResult } from "@/app/community/pen-pal/mailActions";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import {
  DELIVERY_DELAY_HOURS,
  MAX_LETTER_LENGTH,
  STATIONERY,
  STATIONERY_IDS,
  type Stationery,
} from "@/lib/penpal/slowMailRules";

/** Stamp designs. Each is a self-contained SVG, so no image files are needed. */
const STAMPS = [
  { id: "moon", label: "Moon", color: "#b9a2f5", path: "M14 2a10 10 0 1 0 8 16 8 8 0 1 1-8-16z" },
  { id: "star", label: "Star", color: "#ffd98a", path: "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" },
  { id: "flower", label: "Flower", color: "#ffb8d6", path: "M12 2a4 4 0 0 1 4 4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1-4-4 4 4 0 0 1 4-4 4 4 0 0 1 4-4z" },
  { id: "leaf", label: "Leaf", color: "#b5f5da", path: "M4 20C4 10 10 4 20 4c0 10-6 16-16 16zM4 20l8-8" },
] as const;

type StampId = (typeof STAMPS)[number]["id"];

const PAPER_WIDTH = 720;
const PAPER_HEIGHT = 900;
const INK_STROKE = 3;

function ruledStyle(rule: string): CSSProperties {
  return {
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent 39px, ${rule} 39px, ${rule} 40px)`,
  };
}

/** Postage stamp drawn as SVG, with a dashed perforated edge. */
function PostageStamp({ stampId, selected }: { readonly stampId: StampId; readonly selected: boolean }) {
  const stamp = STAMPS.find((item) => item.id === stampId) ?? STAMPS[0];
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        rx="2"
        fill="#fff8ef"
        stroke={selected ? "#3b1f3a" : "#c9b59a"}
        strokeWidth="1"
        strokeDasharray="1.2 1"
      />
      <path d={stamp.path} fill={stamp.color} stroke="#3b1f3a" strokeWidth="0.6" transform="translate(2 2) scale(0.8)" />
    </svg>
  );
}

interface LetterComposerProps {
  readonly partnerId: string;
  readonly partnerName: string;
  readonly blocked: boolean;
}

/**
 * Standard letter layout: date and greeting at the top, text in the middle, and a stamp
 * top-right. Members can draw on the paper, then press Post for the envelope animation.
 */
export function LetterComposer({ partnerId, partnerName, blocked }: LetterComposerProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const [stationery, setStationery] = useState<Stationery>("cream");
  const [stampId, setStampId] = useState<StampId>("flower");
  const [body, setBody] = useState("");
  const [drawMode, setDrawMode] = useState(false);
  const [inkColor, setInkColor] = useState("#3b1f3a");
  const [hasInk, setHasInk] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [phase, setPhase] = useState<"writing" | "sealing" | "sent">("writing");
  const [note, setNote] = useState<MailResult | null>(null);

  const paper = STATIONERY[stationery];
  const today = new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const canPost = !blocked && phase === "writing" && (body.trim().length > 0 || hasInk);

  function pointOn(event: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * PAPER_WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * PAPER_HEIGHT) / rect.height,
    };
  }

  function snapshot(): void {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    historyRef.current = [...historyRef.current.slice(-9), ctx.getImageData(0, 0, PAPER_WIDTH, PAPER_HEIGHT)];
    setCanUndo(true);
  }

  function handleDown(event: ReactPointerEvent<HTMLCanvasElement>): void {
    if (!drawMode) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    snapshot();
    drawingRef.current = true;
    const point = pointOn(event);
    lastRef.current = point;
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(point.x, point.y, INK_STROKE, 0, Math.PI * 2);
    ctx.fill();
    setHasInk(true);
  }

  function handleMove(event: ReactPointerEvent<HTMLCanvasElement>): void {
    if (!drawingRef.current || !lastRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const point = pointOn(event);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = INK_STROKE * 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastRef.current = point;
  }

  function endStroke(): void {
    drawingRef.current = false;
    lastRef.current = null;
  }

  function undo(): void {
    const ctx = canvasRef.current?.getContext("2d");
    const previous = historyRef.current.pop();
    if (!ctx || !previous) return;
    ctx.putImageData(previous, 0, 0);
    setCanUndo(historyRef.current.length > 0);
  }

  function clearCanvas(): void {
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, PAPER_WIDTH, PAPER_HEIGHT);
    historyRef.current = [];
    setCanUndo(false);
    setHasInk(false);
  }

  function clearDrawing(): void {
    snapshot();
    clearCanvas();
  }

  /** Exports the drawing layer as a PNG, then sends the letter. The envelope animation runs while it saves. */
  async function post(): Promise<void> {
    setNote(null);
    setPhase("sealing");

    const imageData = hasInk && canvasRef.current ? canvasRef.current.toDataURL("image/png") : null;

    const [result] = await Promise.all([
      sendLetterAction({ partnerId, body, imageData, stationery, stamp: stampId }),
      new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : 1600)),
    ]);

    if (result.status === "ok") {
      setPhase("sent");
      setNote(result);
      setTimeout(
        () => {
          setBody("");
          clearCanvas();
          setPhase("writing");
          router.refresh();
        },
        reduceMotion ? 0 : 1800,
      );
    } else {
      setPhase("writing");
      setNote(result);
    }
  }

  if (blocked) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 bg-[#241a40]/80 p-8 text-center">
        <Clock className="mx-auto h-8 w-8 text-[#ffd29a]" aria-hidden="true" />
        <p className="mt-3 font-serif text-xl text-white">Your letter is on its way</p>
        <p className="mt-2 text-sm text-white/55">You can write again once it arrives.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#241a40]/80 p-3">
        <div className="flex gap-2" role="radiogroup" aria-label="Paper colour">
          {STATIONERY_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={stationery === id}
              aria-label={`${STATIONERY[id].label} paper`}
              onClick={() => setStationery(id)}
              className={`h-7 w-7 rounded-full border-2 transition hover:scale-110 ${stationery === id ? "scale-110 border-white" : "border-white/20"}`}
              style={{ backgroundColor: STATIONERY[id].paper }}
            />
          ))}
        </div>

        <div className="flex gap-1.5" role="radiogroup" aria-label="Stamp">
          {STAMPS.map((stamp) => (
            <button
              key={stamp.id}
              type="button"
              role="radio"
              aria-checked={stampId === stamp.id}
              aria-label={`${stamp.label} stamp`}
              onClick={() => setStampId(stamp.id)}
              className={`h-9 w-7 rounded-sm transition hover:-translate-y-0.5 ${stampId === stamp.id ? "ring-2 ring-[#b5f5da]" : ""}`}
            >
              <PostageStamp stampId={stamp.id} selected={stampId === stamp.id} />
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawMode((value) => !value)}
            aria-pressed={drawMode}
            className={`${BTN_SECONDARY} ${drawMode ? "bg-[#b5f5da]/20 text-[#b5f5da]" : ""}`}
          >
            <Brush className="h-3.5 w-3.5" aria-hidden="true" />
            {drawMode ? "Drawing" : "Draw"}
          </button>
          {drawMode ? (
            <>
              {["#3b1f3a", "#b9a2f5", "#ff9e8a", "#22394f"].map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Ink ${color}`}
                  onClick={() => setInkColor(color)}
                  className={`h-6 w-6 rounded-full border-2 ${inkColor === color ? "border-white" : "border-white/20"}`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" className={BTN_SECONDARY}>
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button type="button" onClick={clearDrawing} aria-label="Clear drawing" className={BTN_SECONDARY}>
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* The letter */}
      <div className="relative mx-auto w-full max-w-[640px]">
        <div
          className="relative aspect-[720/900] w-full overflow-hidden rounded-md shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          style={{ backgroundColor: paper.paper, color: paper.ink, ...ruledStyle(paper.rule) }}
        >
          <div className="absolute right-4 top-4 h-20 w-16 sm:right-6 sm:top-6 sm:h-24 sm:w-20" aria-hidden="true">
            <PostageStamp stampId={stampId} selected />
          </div>

          <p className="absolute left-6 top-6 font-serif text-xs italic opacity-60 sm:left-10 sm:top-8">{today}</p>
          <p className="absolute left-6 top-16 font-serif text-lg sm:left-10 sm:top-20">Dear {partnerName},</p>

          <label htmlFor="letter-body" className="sr-only">
            Your letter
          </label>
          <textarea
            id="letter-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_LETTER_LENGTH}
            disabled={phase !== "writing"}
            placeholder="Write your letter here..."
            className="absolute inset-x-6 bottom-20 top-28 resize-none bg-transparent font-serif text-lg leading-[40px] placeholder:opacity-40 focus:outline-none sm:inset-x-10 sm:top-32"
            style={{ color: paper.ink }}
          />

          <p className="absolute bottom-6 right-6 font-serif text-lg sm:bottom-8 sm:right-10">With love,</p>

          <canvas
            ref={canvasRef}
            width={PAPER_WIDTH}
            height={PAPER_HEIGHT}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={endStroke}
            onPointerLeave={endStroke}
            onPointerCancel={endStroke}
            aria-label="Drawing layer for your letter"
            className={`absolute inset-0 h-full w-full ${drawMode ? "cursor-crosshair touch-none" : "pointer-events-none"}`}
          />
        </div>

        {/* Envelope animation: the letter slides in, the seal appears, and the envelope flies off. */}
        <AnimatePresence>
          {phase === "sealing" || phase === "sent" ? (
            <motion.div
              key="envelope"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="relative h-[60%] w-[78%] rounded-md bg-gradient-to-b from-[#f2dfc4] to-[#e8cfa8] shadow-2xl"
                initial={{ y: 0, scale: 1 }}
                animate={phase === "sent" ? { y: -420, x: 260, rotate: -8, scale: 0.6, opacity: 0 } : { y: 0, scale: 1 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.div
                  className="absolute inset-x-[8%] top-[8%] h-[70%] rounded-sm bg-white shadow"
                  initial={{ y: -180, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-x-0 top-0 h-1/2 bg-[#e0bd8a]"
                  style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
                  aria-hidden="true"
                />
                <motion.div
                  className="absolute left-1/2 top-[45%] flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-[#9b2f3f] text-white shadow-lg"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.9, type: "spring", stiffness: 300, damping: 14 }}
                  aria-hidden="true"
                >
                  <Mail className="h-4 w-4" />
                </motion.div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Footer: send */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p role="status" className={`text-sm ${note?.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
          {phase === "sent" ? (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" aria-hidden="true" />
              Sealed and on its way. Arrives in {DELIVERY_DELAY_HOURS} hours.
            </span>
          ) : (
            note?.message
          )}
        </p>
        <button type="button" onClick={post} disabled={!canPost} className={`${BTN_PRIMARY} gap-2`}>
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {phase === "writing" ? "Post letter" : "Sealing..."}
        </button>
      </div>
    </div>
  );
}