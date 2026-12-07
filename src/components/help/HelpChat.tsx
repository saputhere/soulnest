"use client";

import { MessageCircle, Send, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { HELP_ENTRIES, SUPPORT_EMAIL, type HelpEntry } from "@/content/helpKnowledge";
import { answerQuestion, suggestionsAfter } from "@/lib/help/matchHelp";

interface Message {
  readonly id: number;
  readonly from: "bot" | "user";
  readonly text: string;
}

/** Where the bubble sits: horizontal side plus vertical position as a fraction of the screen height. */
interface Spot {
  readonly side: "left" | "right";
  readonly y: number;
}

const GREETING = "Hi, I'm the SoulNest help assistant. Pick a question below, or type your own.";

const CHIP =
  "shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white";

const THIN_SCROLL = "[scrollbar-width:thin] [scrollbar-color:rgba(181,245,218,0.35)_transparent]";

const INITIAL_SUGGESTIONS = HELP_ENTRIES.filter((entry) => entry.id !== "crisis").slice(0, 5);

const HINT_KEY = "soulnest-help-hint-seen";
const SPOT_KEY = "soulnest-help-spot";

/** Pixels the pointer must move before a press counts as a drag rather than a tap. */
const DRAG_THRESHOLD = 6;
/** Distance from the screen edge, and from the top and bottom, in pixels. */
const EDGE_GAP = 20;
/** Size of the bubble in pixels. Matches the h-16 w-16 classes below. */
const BUBBLE = 64;
/** Space between the bubble and the chat panel, in pixels. */
const PANEL_GAP = 12;
/** Pixels moved per arrow key press. */
const KEY_STEP = 16;

const DEFAULT_SPOT: Spot = { side: "right", y: 0.82 };

/** Keyframes for the attention effects. Constant CSS only. */
const HELP_CSS = `
@keyframes help-glow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(181, 245, 218, 0.55), 0 10px 30px -8px rgba(181, 245, 218, 0.6); }
  50% { box-shadow: 0 0 0 12px rgba(181, 245, 218, 0), 0 10px 30px -8px rgba(181, 245, 218, 0.9); }
}
@keyframes help-bounce {
  0%, 85%, 100% { transform: translateY(0); }
  90% { transform: translateY(-6px); }
  95% { transform: translateY(-2px); }
}
@keyframes help-hint-in {
  from { opacity: 0; transform: translateX(8px); }
  to { opacity: 1; transform: translateX(0); }
}
.help-trigger {
  animation: help-glow 2.4s ease-in-out infinite, help-bounce 5s ease-in-out infinite;
}
.help-hint {
  animation: help-hint-in 0.5s ease-out both;
}
@media (prefers-reduced-motion: reduce) {
  .help-trigger, .help-hint { animation: none; }
}
`;

/** Reads the saved spot, or returns the default if none is saved or the saved value is unusable. */
function loadSpot(): Spot {
  try {
    const raw = window.localStorage.getItem(SPOT_KEY);
    if (!raw) return DEFAULT_SPOT;
    const data = JSON.parse(raw) as Partial<Spot>;
    const side = data.side === "left" || data.side === "right" ? data.side : DEFAULT_SPOT.side;
    const y = typeof data.y === "number" && data.y >= 0 && data.y <= 1 ? data.y : DEFAULT_SPOT.y;
    return { side, y };
  } catch {
    return DEFAULT_SPOT;
  }
}

function saveSpot(spot: Spot): void {
  try {
    window.localStorage.setItem(SPOT_KEY, JSON.stringify(spot));
  } catch {
    // Storage may be blocked. The bubble simply returns to the default spot next visit.
  }
}

/** Turns a spot into pixel coordinates for the current window size. Keeps the bubble fully on screen. */
function pixelPosition(spot: Spot): { left: number; top: number } {
  const maxTop = window.innerHeight - BUBBLE - EDGE_GAP;
  const top = Math.min(Math.max(EDGE_GAP, spot.y * window.innerHeight), Math.max(EDGE_GAP, maxTop));
  const left = spot.side === "left" ? EDGE_GAP : window.innerWidth - BUBBLE - EDGE_GAP;
  return { left, top };
}

/** Floating help chat. Drag it anywhere, and it snaps to the nearest side when released. */
export function HelpChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ id: 0, from: "bot", text: GREETING }]);
  const [suggestions, setSuggestions] = useState<HelpEntry[]>(INITIAL_SUGGESTIONS);
  const [draft, setDraft] = useState("");
  const [spot, setSpot] = useState<Spot>(DEFAULT_SPOT);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [ready, setReady] = useState(false);

  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Drag state lives in refs so pointer moves don't re-render on every frame.
  const pressRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number; pointerId: number } | null>(null);
  const movedRef = useRef(false);
  const livePosRef = useRef<{ left: number; top: number } | null>(null);

  // Load the saved spot once the page is in the browser, so server and browser markup match.
  useEffect(() => {
    const saved = loadSpot();
    setSpot(saved);
    const position = pixelPosition(saved);
    livePosRef.current = position;
    setPos(position);
    setReady(true);
  }, []);

  // Keep the bubble on screen when the window is resized or rotated.
  useEffect(() => {
    function onResize(): void {
      const next = pixelPosition(spot);
      livePosRef.current = next;
      setPos(next);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [spot]);

  // Show the "Need help?" hint once per browser, after a short delay.
  useEffect(() => {
    let seen = false;
    try {
      seen = window.localStorage.getItem(HINT_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) return;

    const showTimer = window.setTimeout(() => setShowHint(true), 1500);
    const hideTimer = window.setTimeout(() => setShowHint(false), 9000);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: globalThis.KeyboardEvent): void {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  /** Moves the bubble to the nearest side and saves the spot. Called when a drag ends or a key moves it. */
  function settle(left: number, top: number): void {
    const centre = left + BUBBLE / 2;
    const side: Spot["side"] = centre < window.innerWidth / 2 ? "left" : "right";
    const y = Math.min(1, Math.max(0, top / window.innerHeight));
    const next: Spot = { side, y };
    setSpot(next);
    saveSpot(next);
    const snapped = pixelPosition(next);
    livePosRef.current = snapped;
    setPos(snapped);
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>): void {
    if (!pos) return;
    pressRef.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - pos.left,
      offsetY: event.clientY - pos.top,
      pointerId: event.pointerId,
    };
    movedRef.current = false;
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>): void {
    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId) return;

    const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    if (!movedRef.current && distance < DRAG_THRESHOLD) return;

    if (!movedRef.current) {
      movedRef.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const maxLeft = window.innerWidth - BUBBLE - EDGE_GAP;
    const maxTop = window.innerHeight - BUBBLE - EDGE_GAP;
    const left = Math.min(Math.max(EDGE_GAP, event.clientX - press.offsetX), Math.max(EDGE_GAP, maxLeft));
    const top = Math.min(Math.max(EDGE_GAP, event.clientY - press.offsetY), Math.max(EDGE_GAP, maxTop));

    livePosRef.current = { left, top };
    setPos({ left, top });
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>): void {
    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId) return;
    pressRef.current = null;

    if (movedRef.current) {
      // A drag ended: snap to the nearest side and keep the bubble from opening.
      setDragging(false);
      const live = livePosRef.current ?? pos;
      if (live) settle(live.left, live.top);
      return;
    }

    // A short press is a tap, so open or close the chat.
    toggle();
  }

  function handlePointerCancel(): void {
    pressRef.current = null;
    movedRef.current = false;
    setDragging(false);
    const live = livePosRef.current ?? pos;
    if (live) settle(live.left, live.top);
  }

  /** Keyboard users nudge the bubble with the arrow keys. Enter and Space still open the chat. */
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    };
    const move = moves[event.key];
    if (!move || !pos) return;
    event.preventDefault();
    const maxLeft = window.innerWidth - BUBBLE - EDGE_GAP;
    const maxTop = window.innerHeight - BUBBLE - EDGE_GAP;
    const left = Math.min(Math.max(EDGE_GAP, pos.left + move[0]), Math.max(EDGE_GAP, maxLeft));
    const top = Math.min(Math.max(EDGE_GAP, pos.top + move[1]), Math.max(EDGE_GAP, maxTop));
    settle(left, top);
  }

  function toggle(): void {
    setIsOpen((open) => !open);
    setShowHint(false);
    try {
      window.localStorage.setItem(HINT_KEY, "1");
    } catch {
      // Storage may be blocked. The hint will simply show again next visit.
    }
  }

  function closeChat(): void {
    setIsOpen(false);
  }

  function ask(question: string, shownAs?: string): void {
    const trimmed = question.trim();
    if (!trimmed) return;

    const { answer, matched } = answerQuestion(trimmed);
    const userMessage: Message = { id: nextId.current++, from: "user", text: shownAs ?? trimmed };
    const botMessage: Message = { id: nextId.current++, from: "bot", text: answer };

    setMessages((current) => [...current, userMessage, botMessage]);
    setSuggestions(suggestionsAfter(matched));
    setDraft("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    ask(draft);
  }

  // The panel sits beside the bubble, never over it, so the bubble and its close control stay usable.
  // In the lower half of the screen the panel opens upward. In the upper half it opens downward.
  const panelOnLeft = pos ? pos.left < window.innerWidth / 2 : false;
  const bubbleInLowerHalf = pos ? pos.top + BUBBLE / 2 > window.innerHeight / 2 : true;

  const panelStyle = pos
    ? {
        left: panelOnLeft ? EDGE_GAP : undefined,
        right: panelOnLeft ? undefined : EDGE_GAP,
        bottom: bubbleInLowerHalf ? window.innerHeight - pos.top + PANEL_GAP : undefined,
        top: bubbleInLowerHalf ? undefined : pos.top + BUBBLE + PANEL_GAP,
        maxHeight: bubbleInLowerHalf
          ? Math.max(200, pos.top - PANEL_GAP - EDGE_GAP)
          : Math.max(200, window.innerHeight - (pos.top + BUBBLE + PANEL_GAP) - EDGE_GAP),
      }
    : undefined;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HELP_CSS }} />

      {showHint && !isOpen && pos ? (
        <div
          role="status"
          className="help-hint fixed z-40 rounded-full border border-[#b5f5da]/40 bg-[#241a40]/95 px-4 py-2 text-sm font-semibold text-white shadow-xl backdrop-blur"
          style={{
            top: pos.top + BUBBLE / 2 - 18,
            left: panelOnLeft ? pos.left + BUBBLE + 12 : undefined,
            right: panelOnLeft ? undefined : window.innerWidth - pos.left + 12,
          }}
        >
          Need help? Ask us here
        </div>
      ) : null}

      {isOpen && pos ? (
        <section
          id={titleId}
          aria-labelledby={`${titleId}-title`}
          style={panelStyle}
          className="fixed z-40 flex w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#241a40] shadow-2xl"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div className="flex min-w-0 items-baseline gap-3">
              <h2 id={`${titleId}-title`} className="font-serif text-lg text-white">
                SoulNest help
              </h2>
              <span className="hidden text-[11px] uppercase tracking-[0.2em] text-white/40 sm:inline">
                Quick answers
              </span>
            </div>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Close help chat"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div
            ref={listRef}
            className={`min-h-40 flex-1 space-y-3 overflow-y-auto px-4 py-4 ${THIN_SCROLL}`}
            role="log"
            aria-live="polite"
          >
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.from === "user" ? "justify-end" : "justify-start"}`}>
                <p
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    message.from === "user"
                      ? "rounded-br-sm bg-[#b5f5da] text-[#2a1f4a]"
                      : "rounded-tl-sm bg-white/10 text-white/90"
                  }`}
                >
                  {message.text}
                </p>
              </div>
            ))}
          </div>

          <div className="shrink-0 border-t border-white/10 px-4 py-3">
            <p className="mb-2 text-[11px] uppercase tracking-[0.18em] text-white/40">Suggested questions</p>
            <div className={`flex snap-x gap-2 overflow-x-auto pb-2 ${THIN_SCROLL}`}>
              {suggestions.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => ask(entry.question, entry.question)}
                  className={`${CHIP} snap-start`}
                >
                  {entry.question}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-2 border-t border-white/10 bg-white/5 p-3">
            <label htmlFor={`${titleId}-input`} className="sr-only">
              Type your question
            </label>
            <input
              id={`${titleId}-input`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={300}
              placeholder="Type your question..."
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-white"
            />
            <button
              type="submit"
              disabled={draft.trim().length === 0}
              aria-label="Send question"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#c9f7e3] text-[#2a1f4a] transition hover:scale-105 disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="shrink-0 px-4 pb-3 text-[11px] text-white/35">Need a person? Email {SUPPORT_EMAIL}</p>
        </section>
      ) : null}

      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
        aria-expanded={isOpen}
        aria-controls={titleId}
        aria-label={isOpen ? "Close help. Drag or use arrow keys to move." : "Open help chat. Drag or use arrow keys to move."}
        style={
          pos
            ? { left: pos.left, top: pos.top, touchAction: "none", transition: dragging ? "none" : "left 0.25s ease, top 0.25s ease" }
            : { visibility: "hidden" }
        }
        className={`fixed z-50 flex h-16 w-16 cursor-grab select-none items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#b5f5da] via-[#cfeaff] to-[#ffd1e5] text-[#2a1f4a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
          dragging ? "scale-110 cursor-grabbing" : "transition-transform hover:scale-110"
        } ${isOpen || !ready ? "" : "help-trigger"}`}
      >
        {isOpen ? (
          <X className="pointer-events-none h-7 w-7" aria-hidden="true" />
        ) : (
          <MessageCircle className="pointer-events-none h-7 w-7" strokeWidth={2.4} aria-hidden="true" />
        )}
      </button>
    </>
  );
}