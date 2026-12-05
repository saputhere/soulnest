"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bold,
  Brush,
  CalendarClock,
  Check,
  Clock,
  Eraser,
  Highlighter,
  Italic,
  Lock,
  Mail,
  Minus,
  PenLine,
  Plus,
  RemoveFormatting,
  Rocket,
  Send,
  Type,
  Underline,
  Undo2,
  X,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  sendLetterAction,
  sendPublicLetterAction,
  type LetterInput,
  type MailResult,
} from "@/app/community/pen-pal/mailActions";
import { LetterText } from "@/components/penpal/LetterText";
import { ScheduleCalendar, type Schedule } from "@/components/penpal/ScheduleCalendar";
import { SignatureEditor } from "@/components/signature/SignatureEditor";
import { SignatureView } from "@/components/signature/SignatureView";
import { StampArt } from "@/components/stamps/StampArt";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { TransitQuote } from "@/lib/penpal/deliveryZones";
import {
  DEFAULT_LETTER_STYLE,
  FONT_IDS,
  FONT_STACK,
  HIGHLIGHT_COLORS,
  joinLetter,
  MAX_SIZE,
  MIN_SIZE,
  stripInlineTags,
  tagPair,
  TEXT_INK_COLORS,
  type FontId,
  type InlineTag,
  type LetterStyle,
} from "@/lib/penpal/letterMarkup";
import {
  DEFAULT_PAPER_IDS,
  DELIVERY_DELAY_HOURS,
  MAX_LETTER_LENGTH,
  MAX_LETTERS_IN_TRANSIT,
  STATIONERY,
  STATIONERY_IDS,
  type Stationery,
} from "@/lib/penpal/slowMailRules";
import type { Signature } from "@/lib/signature/signatureRules";
import { STAMPS, type StampId } from "@/lib/stamps/stampCatalog";

const PAPER_WIDTH = 720;
const PAPER_HEIGHT = 900;
const INK_STROKE = 3;
const INK_COLORS = ["#3b1f3a", "#b9a2f5", "#ff9e8a", "#22394f"] as const;
const SRI_LANKA_OFFSET = "+05:30";
const HOUR_MS = 60 * 60 * 1000;
/** Room for the style header (about 25 characters) inside the server's 2000 character limit. */
const TEXT_MAX = MAX_LETTER_LENGTH - 40;

/** Paper layout in rows. The paper is 18 rows wide and 22.5 rows tall (4:5). */
const LINES_ACROSS = 18;
const row = (lines: number) => `${((lines * 100) / LINES_ACROSS).toFixed(4)}cqw`;

const ROW = {
  date: 0,
  arrival: 1,
  greeting: 2,
  bodyTop: 5,
  bodyRows: 12,
  closing: 17,
  signatureTop: 18,
  signatureRows: 3,
} as const;

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur";
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-white/50";
const OPTION_ON = "border-[#b5f5da]/60 bg-[#b5f5da]/15 text-white";
const OPTION_OFF = "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]";

type Timing = "default" | "scheduled";

/** A formatting button. It ignores mouse-down so the text selection stays put. */
function ToolButton({
  label,
  onClick,
  disabled = false,
  active = false,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg border px-2 text-xs transition disabled:opacity-40 ${
        active ? OPTION_ON : OPTION_OFF
      }`}
    >
      {children}
    </button>
  );
}

function ColorDot({
  color,
  label,
  onClick,
  disabled = false,
}: {
  readonly color: string;
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="h-6 w-6 rounded-full border-2 border-white/25 transition hover:scale-110 disabled:opacity-40"
      style={{ backgroundColor: color }}
    />
  );
}

interface LetterComposerProps {
  readonly mode: "private" | "public";
  readonly partnerId?: string;
  readonly partnerName?: string;
  readonly blocked: boolean;
  readonly ownedStamps: readonly string[];
  readonly ownedPapers?: readonly Stationery[];
  readonly history?: ReactNode;
  /** The route between the two members. Private letters only. */
  readonly transit?: TransitQuote;
  /** The member's saved signature from their account. Private letters only. */
  readonly profileSignature?: Signature | null;
  readonly onDone?: () => void;
  readonly onCancel?: () => void;
}

/**
 * Letter studio. Large screens: delivery, signature, and paper on the left, paper in the centre, history on the right.
 * Smaller screens: history first, then delivery, signature, and style, then the paper.
 */
export function LetterComposer({
  mode,
  partnerId,
  partnerName,
  blocked,
  ownedStamps,
  ownedPapers = DEFAULT_PAPER_IDS,
  history,
  transit,
  profileSignature = null,
  onDone,
  onCancel,
}: LetterComposerProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const defaultStamp: StampId = ownedStamps.includes("first-letter")
    ? "first-letter"
    : (ownedStamps[0] ?? "first-letter");

  const [stationery, setStationery] = useState<Stationery>("cream");
  const [stampId, setStampId] = useState<StampId>(defaultStamp);
  const [text, setText] = useState("");
  const [style, setStyle] = useState<LetterStyle>(DEFAULT_LETTER_STYLE);
  const [drawMode, setDrawMode] = useState(false);
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0]);
  const [hasInk, setHasInk] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [timing, setTiming] = useState<Timing>("default");
  const [schedule, setSchedule] = useState<Schedule>({ date: "", time: "" });
  const [signature, setSignature] = useState<Signature | null>(profileSignature);
  const [editingSignature, setEditingSignature] = useState(false);
  const [phase, setPhase] = useState<"writing" | "sealing" | "sent">("writing");
  const [note, setNote] = useState<MailResult | null>(null);

  const paper = STATIONERY[stationery];
  const locked = phase !== "writing";
  const today = new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const greeting = mode === "private" ? `Dear ${partnerName ?? "friend"},` : "Dear friends,";
  const minLeadMs = (transit?.hours ?? 0) * HOUR_MS;
  const scheduleReady = timing === "default" || (schedule.date !== "" && schedule.time !== "");
  const arrivalLine =
    mode === "private" && timing === "scheduled" && schedule.date && schedule.time
      ? `To arrive ${new Date(`${schedule.date}T${schedule.time}:00${SRI_LANKA_OFFSET}`).toLocaleString("en-GB", {
          timeZone: "Asia/Colombo",
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })}`
      : null;
  const canPost = !blocked && phase === "writing" && (text.trim().length > 0 || hasInk) && scheduleReady;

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

  /** Wraps the selected text in a style marker. With no selection, it inserts an empty pair and places the cursor inside. */
  function wrapSelection(tag: InlineTag, color?: string): void {
    const el = editorRef.current;
    if (!el || locked) return;

    const [open, close] = tagPair(tag, color);
    if (text.length + open.length + close.length > TEXT_MAX) return;

    const { selectionStart: start, selectionEnd: end } = el;
    setText(text.slice(0, start) + open + text.slice(start, end) + close + text.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + open.length, end + open.length);
    });
  }

  function bumpSize(delta: number): void {
    setStyle((current) => ({ ...current, size: Math.min(MAX_SIZE, Math.max(MIN_SIZE, current.size + delta)) }));
  }

  function chooseFont(event: ChangeEvent<HTMLSelectElement>): void {
    setStyle((current) => ({ ...current, font: event.target.value as FontId }));
  }

  async function post(): Promise<void> {
    setNote(null);
    if (!scheduleReady) {
      setNote({ status: "error", message: "Choose both a day and a time for a scheduled letter." });
      return;
    }

    const deliverAt =
      mode === "private" && timing === "scheduled" ? `${schedule.date}T${schedule.time}:00${SRI_LANKA_OFFSET}` : null;

    setPhase("sealing");
    const payload: LetterInput = {
      body: joinLetter(style, text),
      imageData: hasInk && canvasRef.current ? canvasRef.current.toDataURL("image/png") : null,
      stationery,
      stamp: stampId,
      deliverAt,
      signature: mode === "private" ? signature : null,
    };

    const send =
      mode === "private" && partnerId ? sendLetterAction({ partnerId, ...payload }) : sendPublicLetterAction(payload);

    const [result] = await Promise.all([send, new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : 1600))]);

    if (result.status === "ok") {
      setPhase("sent");
      setNote(result);
      setTimeout(
        () => {
          setText("");
          setSchedule({ date: "", time: "" });
          setTiming("default");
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

  const deliveryPanel =
    mode === "private" ? (
      <section className={PANEL} aria-labelledby="delivery-heading">
        <p id="delivery-heading" className={LABEL}>
          Delivery
        </p>

        <div role="radiogroup" aria-label="Delivery" className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            role="radio"
            aria-checked={timing === "default"}
            disabled={locked}
            onClick={() => setTiming("default")}
            className={`rounded-2xl border p-3 text-left transition disabled:opacity-50 ${timing === "default" ? OPTION_ON : OPTION_OFF}`}
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Zap className="h-4 w-4" aria-hidden="true" />
              Standard
            </span>
            <span className="mt-1 block text-xs leading-snug text-white/55">
              {transit?.label ?? `Arrives in ${DELIVERY_DELAY_HOURS} hours`}
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={timing === "scheduled"}
            disabled={locked}
            onClick={() => setTiming("scheduled")}
            className={`rounded-2xl border p-3 text-left transition disabled:opacity-50 ${timing === "scheduled" ? OPTION_ON : OPTION_OFF}`}
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              Scheduled
            </span>
            <span className="mt-1 block text-xs leading-snug text-white/55">Pick a day and time</span>
          </button>

          <div
            aria-disabled="true"
            className="col-span-2 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-3 opacity-70"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-white/70">
              <Rocket className="h-4 w-4" aria-hidden="true" />
              Speed Post
            </span>
            <span className="rounded-full bg-[#ffd29a]/15 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#ffe6bd]">
              Premium · coming soon
            </span>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {timing === "scheduled" ? (
            <motion.div
              key="schedule"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4"
            >
              <ScheduleCalendar value={schedule} onChange={setSchedule} minLeadMs={minLeadMs} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    ) : null;

  const signaturePanel =
    mode === "private" ? (
      <section className={PANEL} aria-labelledby="signature-heading">
        <p id="signature-heading" className={LABEL}>
          Signature
        </p>

        <div className="mt-3 flex min-h-[72px] items-center justify-center rounded-xl bg-[#fff8ef] px-4 py-3">
          {signature ? (
            <div className="flex h-12 w-full items-center justify-center" style={{ fontSize: "26px" }}>
              <SignatureView signature={signature} ink="#3b1f3a" className="h-full max-w-full" />
            </div>
          ) : (
            <p className="text-xs text-[#3b1f3a]/55">No signature on this letter.</p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {profileSignature && signature !== profileSignature ? (
            <button type="button" onClick={() => setSignature(profileSignature)} disabled={locked} className={BTN_SECONDARY}>
              Use my saved
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setEditingSignature((value) => !value)}
            disabled={locked}
            className={BTN_SECONDARY}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Sign for this letter
          </button>
          {signature ? (
            <button type="button" onClick={() => setSignature(null)} disabled={locked} className={BTN_SECONDARY}>
              No signature
            </button>
          ) : null}
        </div>

        <AnimatePresence initial={false}>
          {editingSignature ? (
            <motion.div
              key="signature-editor"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4 overflow-hidden"
            >
              <SignatureEditor
                saveLabel="Use for this letter"
                onSave={(next) => {
                  setSignature(next);
                  setEditingSignature(false);
                }}
                onCancel={() => setEditingSignature(false)}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    ) : null;

  const stylePanel = (
    <section className={PANEL} aria-labelledby="style-heading">
      <p id="style-heading" className={LABEL}>
        Paper
      </p>
      <div role="radiogroup" aria-label="Paper" className="mt-3 flex flex-wrap gap-2">
        {STATIONERY_IDS.map((id) => {
          const owned = ownedPapers.includes(id);
          const def = STATIONERY[id];
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={stationery === id}
              aria-label={owned ? `${def.label} paper` : `${def.label} paper, locked`}
              title={owned ? def.label : def.earn?.hint}
              disabled={!owned}
              onClick={() => setStationery(id)}
              className={`relative h-8 w-8 rounded-full border-2 transition hover:scale-110 disabled:cursor-not-allowed ${
                stationery === id ? "scale-110 border-white" : "border-white/20"
              }`}
              style={{ backgroundColor: def.paper }}
            >
              {!owned ? (
                <Lock
                  className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-[#3b1f3a]"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <p className={`${LABEL} mt-5`}>Stamp</p>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-4" role="radiogroup" aria-label="Stamp">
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
              className={`relative aspect-[4/5] rounded-md transition hover:-translate-y-0.5 disabled:cursor-not-allowed ${
                selected ? "ring-2 ring-[#b5f5da] ring-offset-2 ring-offset-[#241a40]" : ""
              }`}
            >
              <StampArt stampId={stamp.id} locked={!owned} />
              {!owned ? (
                <Lock
                  className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#241a40]/80 p-0.5 text-white"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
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
    </section>
  );

  const editorPanel = (
    <section className={PANEL} aria-labelledby="editor-heading">
      <p id="editor-heading" className={LABEL}>
        Write
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Text formatting">
        <ToolButton label="Bold" onClick={() => wrapSelection("b")} disabled={locked}>
          <Bold className="h-3.5 w-3.5" aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Italic" onClick={() => wrapSelection("i")} disabled={locked}>
          <Italic className="h-3.5 w-3.5" aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Underline" onClick={() => wrapSelection("u")} disabled={locked}>
          <Underline className="h-3.5 w-3.5" aria-hidden="true" />
        </ToolButton>
        <ToolButton label="Remove formatting" onClick={() => setText(stripInlineTags(text))} disabled={locked}>
          <RemoveFormatting className="h-3.5 w-3.5" aria-hidden="true" />
        </ToolButton>

        <span className="mx-1 h-6 w-px bg-white/10" aria-hidden="true" />

        <span className="flex items-center gap-1.5">
          <Highlighter className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
          {HIGHLIGHT_COLORS.map((color) => (
            <ColorDot
              key={color}
              color={color}
              label={`Highlight ${color}`}
              disabled={locked}
              onClick={() => wrapSelection("h", color)}
            />
          ))}
        </span>

        <span className="flex items-center gap-1.5">
          <Type className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
          {TEXT_INK_COLORS.map((color) => (
            <ColorDot
              key={color}
              color={color}
              label={`Text colour ${color}`}
              disabled={locked}
              onClick={() => wrapSelection("c", color)}
            />
          ))}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-white/55">Font</span>
        <select
          aria-label="Font"
          value={style.font}
          onChange={chooseFont}
          disabled={locked}
          className="h-8 rounded-lg border border-white/15 bg-[#1e1638]/80 px-2 text-xs text-white [color-scheme:dark] focus:outline-none"
        >
          {FONT_IDS.map((id) => (
            <option key={id} value={id}>
              {FONT_STACK[id].label}
            </option>
          ))}
        </select>

        <span className="ml-2 text-xs text-white/55">Size</span>
        <ToolButton label="Smaller text" onClick={() => bumpSize(-1)} disabled={locked || style.size <= MIN_SIZE}>
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </ToolButton>
        <span className="w-5 text-center text-xs tabular-nums text-white/80">{style.size}</span>
        <ToolButton label="Larger text" onClick={() => bumpSize(1)} disabled={locked || style.size >= MAX_SIZE}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </ToolButton>
      </div>

      <textarea
        ref={editorRef}
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={TEXT_MAX}
        disabled={locked}
        rows={7}
        placeholder="Write here. Select words, then press a style to apply it."
        className="mt-4 w-full min-w-0 resize-y rounded-2xl border border-white/10 bg-[#1e1638]/70 p-4 text-sm leading-relaxed text-white placeholder:text-white/35 focus:border-[#b5f5da]/50 focus:outline-none"
      />
      <p className="mt-2 text-xs text-white/45">
        {TEXT_MAX - text.length} characters left. The paper shows the start of a long letter; the full text is delivered.
      </p>
    </section>
  );

  const paperBlock = blocked ? (
    <div className="rounded-3xl border border-dashed border-white/15 bg-[#241a40]/80 p-10 text-center">
      <Clock className="mx-auto h-8 w-8 text-[#ffd29a]" aria-hidden="true" />
      <p className="mt-3 font-serif text-xl text-white">You have {MAX_LETTERS_IN_TRANSIT} letters on the way</p>
      <p className="mt-2 text-sm text-white/55">You can write again when one arrives.</p>
    </div>
  ) : (
    <div className="space-y-5">
      <div style={{ containerType: "inline-size" }} className="relative mx-auto w-full max-w-[720px]">
        <div
          className="relative w-full overflow-hidden rounded-md shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          style={{ aspectRatio: "4 / 5", backgroundColor: paper.paper, color: paper.ink } as CSSProperties}
        >
          <div
            className="absolute"
            style={{
              top: "0.9cqw",
              right: "6cqw",
              width: "17cqw",
              height: "21.25cqw",
              filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.22))",
            }}
            aria-hidden="true"
          >
            <StampArt stampId={stampId} />
          </div>

          <p
            className="absolute font-serif italic"
            style={{
              top: row(ROW.date),
              left: "8cqw",
              right: "26cqw",
              height: row(1),
              lineHeight: row(1),
              fontSize: "2.4cqw",
              opacity: 0.6,
            }}
          >
            {today}
          </p>

          {arrivalLine ? (
            <p
              className="absolute font-serif italic"
              style={{
                top: row(ROW.arrival),
                left: "8cqw",
                right: "26cqw",
                height: row(1),
                lineHeight: row(1),
                fontSize: "2.4cqw",
                opacity: 0.8,
              }}
            >
              {arrivalLine}
            </p>
          ) : null}

          <p
            className="absolute font-serif"
            style={{ top: row(ROW.greeting), left: "8cqw", right: "26cqw", height: row(1), lineHeight: row(1), fontSize: "4cqw" }}
          >
            {greeting}
          </p>

          <div
            className="absolute overflow-hidden"
            style={{ top: row(ROW.bodyTop), left: "8cqw", right: "8cqw", height: row(ROW.bodyRows) }}
          >
            {text.trim() ? (
              <LetterText raw={joinLetter(style, text)} ink={paper.ink} unit="cqw" />
            ) : (
              <p className="font-serif italic" style={{ fontSize: "3.6cqw", opacity: 0.35, lineHeight: 1.7 }}>
                Your letter appears here as you write.
              </p>
            )}
          </div>

          <p
            className="absolute right-[8cqw] text-right font-serif"
            style={{ top: row(ROW.closing), height: row(1), lineHeight: row(1), fontSize: "4cqw" }}
          >
            With love,
          </p>

          {signature && mode === "private" ? (
            <div
              className="absolute flex items-center justify-end"
              style={{
                top: row(ROW.signatureTop),
                right: "8cqw",
                width: "34cqw",
                height: row(ROW.signatureRows),
                fontSize: "4.6cqw",
              }}
            >
              <SignatureView signature={signature} ink={paper.ink} className="h-full max-w-full" />
            </div>
          ) : null}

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
                  animate={
                    phase === "sent" ? { y: -420, x: 260, rotate: -8, scale: 0.6, opacity: 0 } : { y: 0, scale: 1 }
                  }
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
      </div>

      <div className="mx-auto w-full max-w-[720px]">{editorPanel}</div>

      <div className="mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-between gap-4">
        <p role="status" className={`text-sm ${note?.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
          {phase === "sent" ? (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" aria-hidden="true" />
              {mode === "private" ? "Sealed and on its way." : "Shared with the community."}
            </span>
          ) : (
            note?.message
          )}
        </p>
        <div className="flex gap-2">
          {onCancel ? (
            <button type="button" onClick={onCancel} disabled={locked} className={BTN_SECONDARY}>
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

  if (mode === "public") {
    return (
      <div className="space-y-5">
        {stylePanel}
        {paperBlock}
      </div>
    );
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)_300px] xl:items-start">
      <div className="order-1 xl:order-3 xl:sticky xl:top-6">{history}</div>
      <div className="order-2 space-y-5 xl:order-1">
        {deliveryPanel}
        {signaturePanel}
        {stylePanel}
      </div>
      <div className="order-3 min-w-0 xl:order-2">{paperBlock}</div>
    </div>
  );
}