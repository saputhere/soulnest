"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Brush, CalendarClock, Check, Clock, Eraser, Lock, Mail, Send, Undo2, X, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import {
  sendLetterAction,
  sendPublicLetterAction,
  type LetterInput,
  type MailResult,
} from "@/app/community/pen-pal/mailActions";
import { StampArt } from "@/components/stamps/StampArt";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import {
  DELIVERY_DELAY_HOURS,
  MAX_LETTER_LENGTH,
  STATIONERY,
  STATIONERY_IDS,
  type Stationery,
} from "@/lib/penpal/slowMailRules";
import { STAMPS, type StampId } from "@/lib/stamps/stampCatalog";

const PAPER_WIDTH = 720;
const PAPER_HEIGHT = 900;
const INK_STROKE = 3;
const INK_COLORS = ["#3b1f3a", "#b9a2f5", "#ff9e8a", "#22394f"] as const;
const SRI_LANKA_OFFSET = "+05:30";

type DeliveryMode = "default" | "scheduled";

function ruledStyle(rule: string): CSSProperties {
  return {
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent 39px, ${rule} 39px, ${rule} 40px)`,
  };
}

/** Today's date in Sri Lanka, as YYYY-MM-DD, used as the date picker's minimum. */
function todayInSriLanka(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}

/** Formats a YYYY-MM-DD plus HH:MM pair for display on the letter. */
function formatPicked(date: string, time: string): string {
  const instant = new Date(`${date}T${time}:00${SRI_LANKA_OFFSET}`);
  return instant.toLocaleString("en-GB", {
    timeZone: "Asia/Colombo",
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const FIELD =
  "rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white [color-scheme:dark] focus:outline-none focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50";

interface LetterComposerProps {
  readonly mode: "private" | "public";
  /** Required in private mode. */
  readonly partnerId?: string;
  /** Required in private mode. */
  readonly partnerName?: string;
  readonly blocked: boolean;
  /** Stamps the member has collected. Locked stamps are shown but can't be chosen. */
  readonly ownedStamps: readonly string[];
  readonly onDone?: () => void;
  readonly onCancel?: () => void;
}

/**
 * Letter paper with a delivery choice at the top. Scheduled letters show the chosen arrival
 * date on the paper. The stamp is shown at full size, with no dashed edge.
 */
export function LetterComposer({ mode, partnerId, partnerName, blocked, ownedStamps, onDone, onCancel }: LetterComposerProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const defaultStamp: StampId = ownedStamps.includes("first-letter")
    ? "first-letter"
    : ((ownedStamps[0] as StampId | undefined) ?? "first-letter");

  const [delivery, setDelivery] = useState<DeliveryMode>("default");
  const [sendDate, setSendDate] = useState("");
  const [sendTime, setSendTime] = useState("");
  const [stationery, setStationery] = useState<Stationery>("cream");
  const [stampId, setStampId] = useState<StampId>(defaultStamp);
  const [body, setBody] = useState("");
  const [drawMode, setDrawMode] = useState(false);
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0]);
  const [hasInk, setHasInk] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [phase, setPhase] = useState<"writing" | "sealing" | "sent">("writing");
  const [note, setNote] = useState<MailResult | null>(null);

  const paper = STATIONERY[stationery];
  const isScheduled = mode === "private" && delivery === "scheduled";
  const scheduledReady = isScheduled && sendDate !== "" && sendTime !== "";

  // The date at the top of the letter: the chosen arrival when scheduled, otherwise today.
  const letterDate = scheduledReady
    ? formatPicked(sendDate, sendTime)
    : new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "long", year: "numeric" });

  const greeting = mode === "private" ? `Dear ${partnerName ?? "friend"},` : "Dear friends,";
  const canPost =
    !blocked && phase === "writing" && (body.trim().length > 0 || hasInk) && (!isScheduled || scheduledReady);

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

  async function post(): Promise<void> {
    setNote(null);

    if (isScheduled && !scheduledReady) {
      setNote({ status: "error", message: "Choose both a date and a time for your scheduled letter." });
      return;
    }

    const deliverAt = isScheduled ? `${sendDate}T${sendTime}:00${SRI_LANKA_OFFSET}` : null;

    setPhase("sealing");
    const payload: LetterInput = {
      body,
      imageData: hasInk && canvasRef.current ? canvasRef.current.toDataURL("image/png") : null,
      stationery,
      stamp: stampId,
      deliverAt,
    };

    const send =
      mode === "private" && partnerId ? sendLetterAction({ partnerId, ...payload }) : sendPublicLetterAction(payload);

    const [result] = await Promise.all([send, new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : 1600))]);

    if (result.status === "ok") {
      setPhase("sent");
      setNote(result);
      setTimeout(
        () => {
          setBody("");
          setSendDate("");
          setSendTime("");
          setDelivery("default");
          clearCanvas();
          setPhase("writing");
          router.refresh();
          onDone?.();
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
      {/* Delivery choice, at the top */}
      {mode === "private" ? (
        <section className="rounded-2xl border border-white/10 bg-[#241a40]/80 p-4" aria-labelledby="delivery-heading">
          <h3 id="delivery-heading" className="text-xs uppercase tracking-[0.18em] text-white/50">
            Delivery
          </h3>
          <div role="radiogroup" aria-label="Delivery" className="mt-3 grid grid-cols-2 gap-2 sm:max-w-sm">
            {(
              [
                { id: "default", label: "Default", hint: `Arrives in ${DELIVERY_DELAY_HOURS} hours`, Icon: Zap },
                { id: "scheduled", label: "Scheduled", hint: "Pick a date and time", Icon: CalendarClock },
              ] as const
            ).map(({ id, label, hint, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={delivery === id}
                onClick={() => setDelivery(id)}
                disabled={phase !== "writing"}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                  delivery === id
                    ? "border-[#b5f5da]/60 bg-[#b5f5da]/15 text-white"
                    : "border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]"
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </span>
                <span className="text-xs text-white/50">{hint}</span>
              </button>
            ))}
          </div>

          <AnimatePresence initial={false}>
            {isScheduled ? (
              <motion.div
                key="schedule"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="mt-4 flex flex-wrap gap-3">
                  <label className="flex flex-col gap-1 text-xs text-white/65">
                    Arrival date
                    <input
                      type="date"
                      value={sendDate}
                      min={todayInSriLanka()}
                      onChange={(event) => setSendDate(event.target.value)}
                      disabled={phase !== "writing"}
                      className={FIELD}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-white/65">
                    Arrival time (Sri Lanka)
                    <input
                      type="time"
                      value={sendTime}
                      onChange={(event) => setSendTime(event.target.value)}
                      disabled={phase !== "writing"}
                      className={FIELD}
                    />
                  </label>
                </div>
                <p className="mt-2 text-xs text-white/45">
                  Your pen pal receives the letter at this exact time. The date appears on the letter.
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      ) : null}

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

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Stamp">
          {STAMPS.map((stamp) => {
            const owned = ownedStamps.includes(stamp.id);
            const selected = stampId === stamp.id;
            return (
              <button
                key={stamp.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={owned ? `${stamp.label} stamp` : `${stamp.label} stamp, locked`}
                title={owned ? stamp.label : stamp.earn.hint}
                disabled={!owned}
                onClick={() => setStampId(stamp.id)}
                className={`relative h-10 w-10 rounded-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed ${selected ? "ring-2 ring-[#b5f5da]" : ""}`}
              >
                <StampArt stampId={stamp.id} locked={!owned} />
                {!owned ? (
                  <Lock className="absolute bottom-0 right-0 h-3 w-3 text-[#3b1f3a]" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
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
              {INK_COLORS.map((color) => (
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
          {/* Stamp at full size, in a solid square with no dashed edge */}
          <div
            className="absolute right-4 top-4 h-20 w-20 overflow-hidden rounded-sm bg-[#fff8ef] shadow-sm sm:right-6 sm:top-6 sm:h-24 sm:w-24"
            aria-hidden="true"
          >
            <StampArt stampId={stampId} />
          </div>

          <p className="absolute left-6 right-32 top-6 font-serif text-xs italic opacity-70 sm:left-10 sm:top-8 sm:right-40">
            {letterDate}
          </p>
          <p className="absolute left-6 top-16 font-serif text-lg sm:left-10 sm:top-20">{greeting}</p>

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

        {/* Envelope animation */}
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

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p role="status" className={`text-sm ${note?.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
          {phase === "sent" ? (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" aria-hidden="true" />
              {mode === "private" ? "Sealed and scheduled." : "Shared with the community."}
            </span>
          ) : (
            note?.message
          )}
        </p>
        <div className="flex gap-2">
          {onCancel ? (
            <button type="button" onClick={onCancel} disabled={phase !== "writing"} className={BTN_SECONDARY}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          ) : null}
          <button type="button" onClick={post} disabled={!canPost} className={`${BTN_PRIMARY} gap-2`}>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {phase === "writing" ? "Post letter" : "Sealing..."}
          </button>
        </div>
      </div>
    </div>
  );
}