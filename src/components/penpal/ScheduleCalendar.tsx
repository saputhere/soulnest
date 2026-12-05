"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ClockPicker } from "./ClockPicker";

export interface Schedule {
  readonly date: string;
  readonly time: string;
}

interface ScheduleCalendarProps {
  readonly value: Schedule;
  readonly onChange: (next: Schedule) => void;
  /** The shortest time from now that the route allows, in milliseconds. */
  readonly minLeadMs?: number;
}

const TZ = "Asia/Colombo";
const SRI_LANKA_OFFSET = "+05:30";
const DEFAULT_LEAD_MS = 10 * 60 * 1000;
const MAX_DAYS = 365;
/** Post offices take letters between 7:00 and 21:00. */
const WINDOW_START_MIN = 7 * 60;
const WINDOW_END_MIN = 21 * 60;
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Today in Sri Lanka as YYYY-MM-DD, optionally shifted by milliseconds. */
function slDate(offsetMs = 0): string {
  return new Date(Date.now() + offsetMs).toLocaleDateString("en-CA", { timeZone: TZ });
}

function formatChoice(date: string, time: string): string {
  return new Date(`${date}T${time}:00${SRI_LANKA_OFFSET}`).toLocaleString("en-GB", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * A field that shows the chosen arrival. Tapping it opens a popup with the calendar and clock face.
 * Only days and times the route allows can be chosen.
 *
 * The popup is rendered in a portal on document.body. Parent panels use backdrop-blur, which makes
 * them the containing block for `fixed` children and gives them their own stacking context, so a
 * popup rendered inline gets clipped to the panel and painted under later siblings.
 */
export function ScheduleCalendar({ value, onChange, minLeadMs = 0 }: ScheduleCalendarProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const today = slDate();
  const maxDate = slDate(MAX_DAYS * 24 * 60 * 60 * 1000);
  const leadMs = Math.max(DEFAULT_LEAD_MS, minLeadMs);

  const [view, setView] = useState(() => {
    const [year, month] = (value.date || today).split("-").map(Number);
    return { year, month: month - 1 };
  });

  // Portals need `document`, which does not exist during server rendering.
  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape and lock page scroll while the popup is open.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const firstWeekday = new Date(Date.UTC(view.year, view.month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();
  const monthLabel = new Date(Date.UTC(view.year, view.month, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const canGoBack = `${view.year}-${pad(view.month + 1)}` > today.slice(0, 7);

  function shiftMonth(delta: number): void {
    const next = new Date(Date.UTC(view.year, view.month + delta, 1));
    setView({ year: next.getUTCFullYear(), month: next.getUTCMonth() });
  }

  /** A time is allowed only if the full arrival moment is far enough ahead and inside postal hours. */
  function timeAllowed(date: string, time: string): boolean {
    if (!date || date > maxDate) return false;
    if (!time) return true;
    const [hour, minute] = time.split(":").map(Number);
    const minutes = hour * 60 + minute;
    if (minutes < WINDOW_START_MIN || minutes > WINDOW_END_MIN) return false;
    return Date.parse(`${date}T${time}:00${SRI_LANKA_OFFSET}`) >= Date.now() + leadMs;
  }

  function dayAllowed(date: string): boolean {
    if (date > maxDate) return false;
    return timeAllowed(date, "21:00");
  }

  function pickDay(date: string): void {
    const keep = timeAllowed(date, value.time) ? value.time : "";
    onChange({ date, time: keep });
  }

  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${view.year}-${pad(view.month + 1)}-${pad(day)}`);
  }

  const chosen = value.date && value.time;

  const popup = (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="schedule-popup"
          role="presentation"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0d0a1c]/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Choose arrival date and time"
            onClick={(event) => event.stopPropagation()}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[90dvh] w-full max-w-[420px] overflow-y-auto rounded-3xl border border-white/10 bg-[#241a40] p-5 shadow-2xl [scrollbar-width:thin] sm:p-6"
          >
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.22em] text-white/50">Arrival · Sri Lanka</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                disabled={!canGoBack}
                aria-label="Previous month"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="font-serif text-xl text-white">{monthLabel}</p>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-white/40">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-1" role="grid" aria-label="Choose a day">
              {cells.map((date, index) => {
                if (!date) return <span key={`blank-${index}`} />;
                const disabled = !dayAllowed(date);
                const selected = value.date === date;
                const isToday = date === today;
                return (
                  <button
                    key={date}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickDay(date)}
                    aria-pressed={selected}
                    aria-label={date}
                    className={`aspect-square rounded-full text-sm transition disabled:cursor-not-allowed disabled:opacity-25 ${
                      selected
                        ? "bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] font-semibold text-[#2a1f4a]"
                        : isToday
                          ? "text-[#b5f5da] ring-1 ring-[#b5f5da]/50 hover:bg-white/10"
                          : "text-white/85 hover:bg-white/10"
                    }`}
                  >
                    {Number(date.slice(8))}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="mb-4 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/50">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Time · 7am to 9pm
              </p>
              {!value.date ? (
                <p className="text-center text-xs text-white/45">Pick a day first.</p>
              ) : (
                <ClockPicker
                  value={value.time}
                  onChange={(time) => onChange({ date: value.date, time })}
                  isAllowed={(hour, minute) => timeAllowed(value.date, `${pad(hour)}:${pad(minute)}`)}
                />
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-xs text-[#b5f5da]">
                {chosen ? `Arrives ${formatChoice(value.date, value.time)}` : "Choose a day and time"}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={!chosen}
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-2 text-xs font-semibold text-[#3b1f3a] transition disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Done
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#1e1638]/70 px-4 py-3 text-left transition hover:border-[#b5f5da]/40"
      >
        <span className="flex items-center gap-2.5">
          <CalendarDays className="h-4 w-4 text-[#b5f5da]" aria-hidden="true" />
          <span className="text-sm text-white/85">
            {chosen ? formatChoice(value.date, value.time) : "Pick a day and time"}
          </span>
        </span>
        <span className="text-[11px] uppercase tracking-wider text-white/45">Change</span>
      </button>

      {mounted ? createPortal(popup, document.body) : null}
    </>
  );
}