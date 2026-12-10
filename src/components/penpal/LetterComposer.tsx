"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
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
  Pilcrow,
  Plus,
  RemoveFormatting,
  Rocket,
  Send,
  Strikethrough,
  TextSelect,
  Trash2,
  Type,
  Underline,
  Undo2,
  X,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  sendLetterAction,
  sendPublicLetterAction,
  type LetterInput,
  type MailResult,
} from "@/app/community/pen-pal/mailActions";
import { PaperLines, paperSurfaceStyle } from "@/components/penpal/letter/PaperSurface";
import {
  NO_FORMATS,
  PaperEditor,
  type ActiveFormats,
  type FormatKey,
  type PaperEditorHandle,
} from "@/components/penpal/letter/PaperEditor";
import { ScheduleCalendar, type Schedule } from "@/components/penpal/ScheduleCalendar";
import { SignatureEditor } from "@/components/signature/SignatureEditor";
import { SignatureView } from "@/components/signature/SignatureView";
import { StampArt } from "@/components/stamps/StampArt";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { TransitQuote } from "@/lib/penpal/deliveryZones";
import { clearDraft, draftKey, loadDraft, saveDraft } from "@/lib/penpal/letterDrafts";
import {
  CLOSING_MAX,
  DEFAULT_LETTER_STYLE,
  FONT_IDS,
  FONT_STACK,
  GREETING_MAX,
  HIGHLIGHT_COLORS,
  joinLetter,
  MAX_SIZE,
  MIN_SIZE,
  SIZE_CQW,
  SPACING_EM,
  TEXT_INK_COLORS,
  sanitiseHeaderText,
  type FontId,
  type LetterStyle,
} from "@/lib/penpal/letterMarkup";
import {
  DEFAULT_PAPER_IDS,
  DELIVERY_DELAY_HOURS,
  MAX_LETTER_LENGTH,
  MAX_LETTERS_IN_TRANSIT,
  paperHint,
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
const AUTOSAVE_MS = 800;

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

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-4 shadow-xl backdrop-blur sm:p-5";
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-white/50";
const OPTION_ON = "border-[#b5f5da]/60 bg-[#b5f5da]/15 text-white";
const OPTION_OFF = "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]";
const TOOL_ROW = "flex items-center gap-1.5 overflow-x-auto pb-2 [scrollbar-width:thin]";
const INPUT =
  "w-full min-w-0 rounded-xl border border-white/15 bg-[#1e1638]/80 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#b5f5da]/60 focus:outline-none";

type Timing = "default" | "scheduled";
type PaperField = "greeting" | "closing";

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const sameColor = (a: string | null, b: string) => a !== null && a.toLowerCase() === b.toLowerCase();
const clockTime = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Divider() {
  return <span className="mx-1 h-6 w-px shrink-0 bg-white/10" aria-hidden="true" />;
}

/** A toolbar button. It ignores pointer-down so the selection in the letter stays put. */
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
      onPointerDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-lg border px-2 text-xs transition disabled:opacity-40 ${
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
  active = false,
}: {
  readonly color: string;
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`h-7 w-7 shrink-0 rounded-full border-2 transition hover:scale-110 disabled:opacity-40 ${
        active ? "scale-110 border-white ring-2 ring-[#b5f5da] ring-offset-2 ring-offset-[#241a40]" : "border-white/25"
      }`}
      style={{ backgroundColor: color }}
    />
  );
}

/** Small popup for typing the greeting or closing. Closes on Enter, Escape, Done, or a click away. */
function PaperPopover({
  label,
  value,
  placeholder,
  max,
  style,
  onChange,
  onClose,
}: {
  readonly label: string;
  readonly value: string;
  readonly placeholder: string;
  readonly max: number;
  readonly style: CSSProperties;
  readonly onChange: (next: string) => void;
  readonly onClose: () => void;
}) {
  function handleKey(event: ReactKeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-label={label}
      className="absolute z-20 rounded-xl border border-white/15 bg-[#241a40] p-2.5 shadow-2xl"
      style={style}
    >
      <label className="block text-[11px] uppercase tracking-wider text-white/55">
        {label}
        <input
          autoFocus
          value={value}
          maxLength={max}
          placeholder={placeholder}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
          onKeyDown={handleKey}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={onClose}
          className={`${INPUT} mt-1.5 normal-case tracking-normal`}
        />
      </label>
      <div className="mt-2 flex justify-end gap-2">
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChange("")}
          className={BTN_SECONDARY}
        >
          Use default
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClose}
          className={BTN_PRIMARY}
        >
          Done
        </button>
      </div>
    </div>
  );
}

interface LetterComposerProps {
  readonly mode: "private" | "public";
  readonly partnerId?: string;
  readonly partnerName?: string;
  readonly blocked: boolean;
  readonly ownedStamps: readonly string[];
  /** Uploaded stamps this viewer may use. */
  readonly customStamps?: readonly { readonly id: string; readonly label: string }[];
  readonly ownedPapers?: readonly Stationery[];
  readonly history?: ReactNode;
  readonly transit?: TransitQuote;
  readonly profileSignature?: Signature | null;
  readonly onDone?: () => void;
  readonly onCancel?: () => void;
  /** Passed by the mailbox. Access is decided on the server, so the composer doesn't use it. */
  readonly isAdmin?: boolean;
}

/**
 * Letter studio. Writes directly on the paper. Drafts are saved in this browser for each recipient,
 * saved automatically as you write, and cleared when the letter is sent. Drawings and signatures are not
 * kept in drafts because they are too large for browser storage.
 */
export function LetterComposer({
  mode,
  partnerId,
  partnerName,
  blocked,
  ownedStamps,
  customStamps = [],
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
  const editorRef = useRef<PaperEditorHandle>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const storageKey = draftKey(mode, partnerId);
  const defaultStamp: string = ownedStamps.includes("first-letter")
    ? "first-letter"
    : (ownedStamps[0] ?? "first-letter");

  const defaultGreeting = mode === "private" ? `Dear ${partnerName ?? "friend"},` : "Dear friends,";
  const defaultClosing = "With love,";

  const [stationery, setStationery] = useState<Stationery>("cream");
  const [stampId, setStampId] = useState<string>(defaultStamp);
  const [letterStyle, setLetterStyle] = useState<LetterStyle>(DEFAULT_LETTER_STYLE);
  const [greetingText, setGreetingText] = useState("");
  const [closingText, setClosingText] = useState("");
  const [editingField, setEditingField] = useState<PaperField | null>(null);
  const [raw, setRaw] = useState("");
  const [plain, setPlain] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [draftRaw, setDraftRaw] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [draftFailed, setDraftFailed] = useState(false);
  const [active, setActive] = useState<ActiveFormats>(NO_FORMATS);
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

  // Load a saved draft once the page is in the browser, so server and browser markup match.
  useEffect(() => {
    const draft = loadDraft(storageKey);
    if (draft) {
      if (ownedPapers.includes(draft.stationery)) setStationery(draft.stationery);
      if (ownedStamps.includes(draft.stampId)) setStampId(draft.stampId);
      setLetterStyle({ ...DEFAULT_LETTER_STYLE, font: draft.font, size: draft.size });
      setGreetingText(draft.greeting);
      setClosingText(draft.closing);
      setTiming(draft.timing);
      setSchedule({ date: draft.date, time: draft.time });
      setDraftRaw(draft.body);
      setEditorKey((key) => key + 1);
      setSavedAt(draft.savedAt);
    }
    setDraftReady(true);
    // Runs once for each recipient. The key changes only when the recipient changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Keeps the latest values for the autosave timer, so it never saves an older copy.
  const latest = useRef({ raw, plain, greetingText, closingText, stationery, stampId, letterStyle, timing, schedule });
  latest.current = { raw, plain, greetingText, closingText, stationery, stampId, letterStyle, timing, schedule };

  function persistDraft(): void {
    const current = latest.current;
    const empty = current.plain.trim() === "" && current.greetingText.trim() === "" && current.closingText.trim() === "";
    if (empty) {
      clearDraft(storageKey);
      setSavedAt(null);
      setDraftFailed(false);
      return;
    }
    const at = saveDraft(storageKey, {
      body: current.raw,
      greeting: current.greetingText,
      closing: current.closingText,
      stationery: current.stationery,
      stampId: current.stampId,
      font: current.letterStyle.font,
      size: current.letterStyle.size,
      timing: current.timing,
      date: current.schedule.date,
      time: current.schedule.time,
    });
    setSavedAt(at);
    setDraftFailed(at === null);
  }

  function discardDraft(): void {
    clearDraft(storageKey);
    setGreetingText("");
    setClosingText("");
    setRaw("");
    setPlain("");
    setDraftRaw(null);
    setSavedAt(null);
    setDraftFailed(false);
    setSchedule({ date: "", time: "" });
    setTiming("default");
    setEditorKey((key) => key + 1);
  }

  // Autosave: saves a short pause after the last change. Paused while a letter is being sent.
  useEffect(() => {
    if (!draftReady || phase !== "writing") return;
    const timer = window.setTimeout(persistDraft, AUTOSAVE_MS);
    return () => window.clearTimeout(timer);
    // persistDraft reads the latest values through a ref, so the dependencies below are enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftReady, phase, raw, plain, greetingText, closingText, stationery, stampId, letterStyle, timing, schedule]);

  // The selection controls show what the selected text has, falling back to the letter's own settings.
  const selFont: FontId = active.f ?? letterStyle.font;
  const selSize = active.z ?? letterStyle.size;
  const selSpacing = active.k ?? 0;

  const paper = STATIONERY[stationery];
  const locked = phase !== "writing";
  const canStyle = !locked && !drawMode;
  const today = new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // What the paper shows is exactly what gets saved, so the recipient reads the same greeting and closing.
  const shownGreeting = sanitiseHeaderText(greetingText, GREETING_MAX) || defaultGreeting;
  const shownClosing = sanitiseHeaderText(closingText, CLOSING_MAX) || defaultClosing;

  const minLeadMs = (transit?.hours ?? 0) * HOUR_MS;
  const scheduleReady = timing === "default" || (schedule.date !== "" && schedule.time !== "");
  const body = joinLetter({ ...letterStyle, greeting: shownGreeting, closing: shownClosing }, raw);
  const overLimit = body.length > MAX_LETTER_LENGTH;
  const hasText = plain.trim().length > 0;
  const canPost = !blocked && phase === "writing" && (hasText || hasInk) && scheduleReady && !overLimit;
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

  function format(key: FormatKey, value?: string): void {
    editorRef.current?.format(key, value);
  }

  function bumpSelectionSize(delta: number): void {
    format("z", String(clamp(selSize + delta, MIN_SIZE, MAX_SIZE)));
  }

  function bumpSelectionSpacing(delta: number): void {
    format("k", String(clamp(selSpacing + delta, 0, SPACING_EM.length - 1)));
  }

  function bumpLetterSize(delta: number): void {
    setLetterStyle((current) => ({ ...current, size: clamp(current.size + delta, MIN_SIZE, MAX_SIZE) }));
  }

  async function post(): Promise<void> {
    setNote(null);
    setEditingField(null);
    if (!scheduleReady) {
      setNote({ status: "error", message: "Choose both a day and a time for a scheduled letter." });
      return;
    }

    const deliverAt =
      mode === "private" && timing === "scheduled" ? `${schedule.date}T${schedule.time}:00${SRI_LANKA_OFFSET}` : null;

    setPhase("sealing");
    const payload: LetterInput = {
      body,
      imageData: hasInk && canvasRef.current ? canvasRef.current.toDataURL("image/png") : null,
      stationery,
      stamp: stampId,
      deliverAt,
      signature,
    };

    const send =
      mode === "private" && partnerId ? sendLetterAction({ partnerId, ...payload }) : sendPublicLetterAction(payload);

    const [result] = await Promise.all([send, new Promise((resolve) => setTimeout(resolve, reduceMotion ? 0 : 1600))]);

    if (result.status === "ok") {
      clearDraft(storageKey);
      setPhase("sent");
      setNote(result);
      setTimeout(
        () => {
          setRaw("");
          setPlain("");
          setGreetingText("");
          setClosingText("");
          setDraftRaw(null);
          setSavedAt(null);
          setActive(NO_FORMATS);
          setEditorKey((key) => key + 1);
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
            className={`min-h-16 rounded-2xl border p-3 text-left transition disabled:opacity-50 ${timing === "default" ? OPTION_ON : OPTION_OFF}`}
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
            className={`min-h-16 rounded-2xl border p-3 text-left transition disabled:opacity-50 ${timing === "scheduled" ? OPTION_ON : OPTION_OFF}`}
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

  const signaturePanel = (
    <section className={PANEL} aria-labelledby="signature-heading">
      <p id="signature-heading" className={LABEL}>
        Signature
      </p>

      <div className="mt-3 flex min-h-[72px] items-center justify-center overflow-hidden rounded-xl bg-[#fff8ef] px-4 py-3">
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
  );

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
              title={owned ? def.label : paperHint(id)}
              disabled={!owned}
              onClick={() => setStationery(id)}
              className={`relative h-9 w-9 rounded-full border-2 transition hover:scale-110 disabled:cursor-not-allowed ${
                stationery === id ? "scale-110 border-white" : "border-white/20"
              }`}
              style={{ backgroundColor: def.paper }}
            >
              {!owned ? (
                <Lock className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-[#3b1f3a]" aria-hidden="true" />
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
        {customStamps.map((stamp) => {
          const selected = stampId === stamp.id;
          return (
            <button
              key={stamp.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${stamp.label} stamp`}
              title={stamp.label}
              onClick={() => setStampId(stamp.id)}
              className={`relative aspect-[4/5] rounded-md transition hover:-translate-y-0.5 ${
                selected ? "ring-2 ring-[#b5f5da] ring-offset-2 ring-offset-[#241a40]" : ""
              }`}
            >
              <StampDisplay stampId={stamp.id} />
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
                className={`h-7 w-7 rounded-full border-2 ${inkColor === color ? "border-white" : "border-white/20"}`}
                style={{ backgroundColor: color }}
              />
            ))}
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo drawing" className={BTN_SECONDARY}>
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

      <div className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-[#241a40]/80 p-3" role="toolbar" aria-label="Text tools">
        <div className={TOOL_ROW}>
          <ToolButton label="Bold (Ctrl+B)" onClick={() => format("b")} disabled={!canStyle} active={active.b}>
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Italic (Ctrl+I)" onClick={() => format("i")} disabled={!canStyle} active={active.i}>
            <Italic className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Underline (Ctrl+U)" onClick={() => format("u")} disabled={!canStyle} active={active.u}>
            <Underline className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Strikethrough" onClick={() => format("s")} disabled={!canStyle} active={active.s}>
            <Strikethrough className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>

          <Divider />

          <ToolButton label="Upper case" onClick={() => format("t", "upper")} disabled={!canStyle} active={active.t === "upper"}>
            <span className="text-[11px] font-semibold">AA</span>
          </ToolButton>
          <ToolButton label="Lower case" onClick={() => format("t", "lower")} disabled={!canStyle} active={active.t === "lower"}>
            <span className="text-[11px] font-semibold">aa</span>
          </ToolButton>
          <ToolButton label="Title case" onClick={() => format("t", "title")} disabled={!canStyle} active={active.t === "title"}>
            <span className="text-[11px] font-semibold">Aa</span>
          </ToolButton>

          <Divider />

          <ToolButton label="Align left" onClick={() => editorRef.current?.align("l")} disabled={!canStyle} active={active.align === "l"}>
            <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Align centre" onClick={() => editorRef.current?.align("c")} disabled={!canStyle} active={active.align === "c"}>
            <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Align right" onClick={() => editorRef.current?.align("r")} disabled={!canStyle} active={active.align === "r"}>
            <AlignRight className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>

          <Divider />

          <ToolButton label="Select word" onClick={() => editorRef.current?.selectWord()} disabled={!canStyle}>
            <TextSelect className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Select paragraph" onClick={() => editorRef.current?.selectParagraph()} disabled={!canStyle}>
            <Pilcrow className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>

          <Divider />

          <ToolButton label="Clear styles from selection" onClick={() => editorRef.current?.clearSelection()} disabled={!canStyle}>
            <RemoveFormatting className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Clear all styles" onClick={() => editorRef.current?.clearAll()} disabled={!canStyle}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </ToolButton>
        </div>

        <div className={TOOL_ROW}>
          <Type className="h-3.5 w-3.5 shrink-0 text-white/55" aria-hidden="true" />
          {TEXT_INK_COLORS.map((color) => (
            <ColorDot
              key={color}
              color={color}
              label={`Text colour ${color}`}
              disabled={!canStyle}
              active={sameColor(active.c, color)}
              onClick={() => format("c", color)}
            />
          ))}
          <Divider />
          <Highlighter className="h-3.5 w-3.5 shrink-0 text-white/55" aria-hidden="true" />
          {HIGHLIGHT_COLORS.map((color) => (
            <ColorDot
              key={color}
              color={color}
              label={`Highlight ${color}`}
              disabled={!canStyle}
              active={sameColor(active.h, color)}
              onClick={() => format("h", color)}
            />
          ))}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className={`${TOOL_ROW} rounded-xl bg-white/[0.03] px-2 py-1.5`}>
            <span className="shrink-0 text-[11px] uppercase tracking-wider text-white/45">Selection</span>
            <select
              aria-label="Font for selection"
              value={selFont}
              disabled={!canStyle}
              onChange={(event: ChangeEvent<HTMLSelectElement>) => format("f", event.target.value)}
              className="h-9 shrink-0 rounded-lg border border-white/15 bg-[#1e1638]/80 px-2 text-xs text-white [color-scheme:dark] focus:outline-none"
            >
              {FONT_IDS.map((id) => (
                <option key={id} value={id}>
                  {FONT_STACK[id].label}
                </option>
              ))}
            </select>
            <ToolButton label="Smaller selection" onClick={() => bumpSelectionSize(-1)} disabled={!canStyle || selSize <= MIN_SIZE}>
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </ToolButton>
            <span className="w-4 shrink-0 text-center text-xs tabular-nums text-white/80">{selSize}</span>
            <ToolButton label="Larger selection" onClick={() => bumpSelectionSize(1)} disabled={!canStyle || selSize >= MAX_SIZE}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </ToolButton>
            <ToolButton label="Tighter spacing" onClick={() => bumpSelectionSpacing(-1)} disabled={!canStyle || selSpacing <= 0}>
              <span className="text-[10px]">· ·</span>
            </ToolButton>
            <ToolButton label="Wider spacing" onClick={() => bumpSelectionSpacing(1)} disabled={!canStyle || selSpacing >= SPACING_EM.length - 1}>
              <span className="text-[10px]">·  ·</span>
            </ToolButton>
          </div>

          <div className={`${TOOL_ROW} rounded-xl bg-white/[0.03] px-2 py-1.5`}>
            <span className="shrink-0 text-[11px] uppercase tracking-wider text-white/45">Whole letter</span>
            <select
              aria-label="Font for whole letter"
              value={letterStyle.font}
              disabled={!canStyle}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                setLetterStyle((current) => ({ ...current, font: event.target.value as FontId }))
              }
              className="h-9 shrink-0 rounded-lg border border-white/15 bg-[#1e1638]/80 px-2 text-xs text-white [color-scheme:dark] focus:outline-none"
            >
              {FONT_IDS.map((id) => (
                <option key={id} value={id}>
                  {FONT_STACK[id].label}
                </option>
              ))}
            </select>
            <ToolButton label="Smaller letter text" onClick={() => bumpLetterSize(-1)} disabled={!canStyle || letterStyle.size <= MIN_SIZE}>
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </ToolButton>
            <span className="w-4 shrink-0 text-center text-xs tabular-nums text-white/80">{letterStyle.size}</span>
            <ToolButton label="Larger letter text" onClick={() => bumpLetterSize(1)} disabled={!canStyle || letterStyle.size >= MAX_SIZE}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </ToolButton>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-white/40">
          Select text on the paper, then press a style. Highlighted buttons show what is already applied, and pressing one again turns it off. Click the greeting or closing on the paper to change it.
        </p>
      </div>
    </section>
  );

  const paperBlock = blocked ? (
    <div className="rounded-3xl border border-dashed border-white/15 bg-[#241a40]/80 p-10 text-center">
      <Clock className="mx-auto h-8 w-8 text-[#ffd29a]" aria-hidden="true" />
      <p className="mt-3 font-serif text-xl text-white">You have {MAX_LETTERS_IN_TRANSIT} letters on the way</p>
      <p className="mt-2 text-sm text-white/55">You can write again when one arrives.</p>
    </div>
  ) : (
    <div className="space-y-4">
      <div className="mx-auto w-full max-w-[720px]">{editorPanel}</div>

      <div style={{ containerType: "inline-size" }} className="relative mx-auto w-full max-w-[720px]">
        <div
          className="relative w-full overflow-hidden rounded-md shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          style={{ aspectRatio: "4 / 5", ...paperSurfaceStyle(paper) }}
        >
          <PaperLines paper={paper} rowCss={row(1)} />

          <div
            className="absolute"
            style={{ top: "0.9cqw", right: "6cqw", width: "17cqw", height: "21.25cqw", filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.22))" }}
            aria-hidden="true"
          >
            <StampDisplay stampId={stampId} />
          </div>

          <p
            className="absolute font-serif italic"
            style={{ top: row(ROW.date), left: "8cqw", right: "26cqw", height: row(1), lineHeight: row(1), fontSize: "2.4cqw", opacity: 0.6 }}
          >
            {today}
          </p>

          {arrivalLine ? (
            <p
              className="absolute font-serif italic"
              style={{ top: row(ROW.arrival), left: "8cqw", right: "26cqw", height: row(1), lineHeight: row(1), fontSize: "2.4cqw", opacity: 0.8 }}
            >
              {arrivalLine}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => setEditingField("greeting")}
            disabled={locked}
            aria-label={`Greeting: ${shownGreeting}. Click to change.`}
            title="Click to change the greeting"
            className="absolute block cursor-text truncate rounded font-serif transition hover:bg-black/5 disabled:cursor-default disabled:hover:bg-transparent"
            style={{ top: row(ROW.greeting), left: "8cqw", right: "26cqw", height: row(1), lineHeight: row(1), fontSize: "4cqw", textAlign: "left", color: "inherit" }}
          >
            {shownGreeting}
          </button>

          <PaperEditor
            key={editorKey}
            ref={editorRef}
            top={row(ROW.bodyTop)}
            height={row(ROW.bodyRows)}
            lineHeight={row(1)}
            ink={paper.ink}
            fontCss={FONT_STACK[letterStyle.font].css}
            baseCqw={SIZE_CQW[letterStyle.size - 1]}
            editable={canStyle}
            placeholder="Start your letter here. Select any words to style them."
            initialRaw={draftRaw ?? undefined}
            onChange={(nextRaw, nextPlain) => {
              setRaw(nextRaw);
              setPlain(nextPlain);
            }}
            onActiveChange={setActive}
          />

          <button
            type="button"
            onClick={() => setEditingField("closing")}
            disabled={locked}
            aria-label={`Closing: ${shownClosing}. Click to change.`}
            title="Click to change the closing"
            className="absolute block cursor-text truncate rounded font-serif transition hover:bg-black/5 disabled:cursor-default disabled:hover:bg-transparent"
            style={{ top: row(ROW.closing), right: "8cqw", maxWidth: "60cqw", height: row(1), lineHeight: row(1), fontSize: "4cqw", textAlign: "right", color: "inherit" }}
          >
            {shownClosing}
          </button>

          {signature ? (
            <div
              className="absolute flex items-center justify-end"
              style={{ top: row(ROW.signatureTop), right: "8cqw", width: "34cqw", height: row(ROW.signatureRows), fontSize: "4.6cqw" }}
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
                  <div className="absolute inset-x-0 top-0 h-1/2 bg-[#e0bd8a]" style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} aria-hidden="true" />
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

        {editingField === "greeting" && !locked ? (
          <PaperPopover
            label="Greeting"
            value={greetingText}
            placeholder={defaultGreeting}
            max={GREETING_MAX}
            style={{ top: row(ROW.greeting + 1), left: "8cqw", width: "min(84cqw, 20rem)" }}
            onChange={setGreetingText}
            onClose={() => setEditingField(null)}
          />
        ) : null}

        {editingField === "closing" && !locked ? (
          <PaperPopover
            label="Closing"
            value={closingText}
            placeholder={defaultClosing}
            max={CLOSING_MAX}
            style={{ top: row(ROW.closing), right: "8cqw", width: "min(84cqw, 20rem)", transform: "translateY(calc(-100% - 0.6cqw))" }}
            onChange={setClosingText}
            onClose={() => setEditingField(null)}
          />
        ) : null}
      </div>

      <div className="mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 text-xs text-white/55">
        <span role="status">
          {draftFailed
            ? "Couldn't save the draft on this device. Check browser storage."
            : savedAt
              ? `Draft saved at ${clockTime(savedAt)} on this device`
              : "Drafts save automatically on this device"}
        </span>
        <span className="flex gap-2">
          <button type="button" onClick={persistDraft} disabled={locked} className={BTN_SECONDARY}>
            Save draft
          </button>
          {savedAt ? (
            <button type="button" onClick={discardDraft} disabled={locked} className={BTN_SECONDARY}>
              Discard draft
            </button>
          ) : null}
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3">
        <p role="status" className={`min-w-0 text-sm ${note?.status === "error" || overLimit ? "text-rose-300" : "text-[#b5f5da]"}`}>
          {phase === "sent" ? (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" aria-hidden="true" />
              {mode === "private" ? "Sealed and on its way." : "Shared with the community."}
            </span>
          ) : overLimit ? (
            "This letter is too long with its formatting. Remove some styling or shorten it."
          ) : (
            note?.message
          )}
        </p>
        <p className="text-[11px] tabular-nums text-white/40">
          {body.length} of {MAX_LETTER_LENGTH} stored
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
        {paperBlock}
        {signaturePanel}
        {stylePanel}
      </div>
    );
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)_300px] xl:items-start">
      <div className="order-1 min-w-0 xl:order-2">{paperBlock}</div>

      <div className="order-2 grid gap-5 md:grid-cols-2 xl:order-1 xl:grid-cols-1">
        {deliveryPanel}
        {signaturePanel}
        {stylePanel}
      </div>

      <div className="order-3 min-w-0 xl:sticky xl:top-6 xl:order-3">{history}</div>
    </div>
  );
}