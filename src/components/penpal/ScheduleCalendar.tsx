"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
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

/** A calendar for the day and a clock face for the time. Only times the route allows can be chosen. */
export function ScheduleCalendar({ value, onChange, minLeadMs = 0 }: ScheduleCalendarProps) {
  const today = slDate();
  const maxDate = slDate(MAX_DAYS * 24 * 60 * 60 * 1000);
  const leadMs = Math.max(DEFAULT_LEAD_MS, minLeadMs);

  const [view, setView] = useState(() => {
    const [year, month] = (value.date || today).split("-").map(Number);
    return { year, month: month - 1 };
  });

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

  return (
    <div className="rounded-2xl border border-white/10 bg-[#1e1638]/70 p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          disabled={!canGoBack}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="flex items-center gap-2 font-serif text-lg text-white">
          <CalendarDays className="h-4 w-4 text-[#b5f5da]" aria-hidden="true" />
          {monthLabel}
        </p>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10"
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
        <p className="mb-4 text-center text-[11px] uppercase tracking-[0.2em] text-white/50">
          Time · Sri Lanka · 7am to 9pm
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

      <AnimatePresence initial={false}>
        {value.date && value.time ? (
          <motion.p
            key="summary"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-xl bg-[#b5f5da]/10 px-3 py-2 text-xs text-[#b5f5da]"
          >
            Arrives {formatChoice(value.date, value.time)}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}