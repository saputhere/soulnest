"use client";

import { useState } from "react";

interface ClockPickerProps {
  /** "HH:MM" in 24-hour time, or an empty string when nothing is chosen. */
  readonly value: string;
  readonly onChange: (time: string) => void;
  /** Returns true if this hour and minute can be chosen. */
  readonly isAllowed: (hour24: number, minute: number) => boolean;
}

const HOURS_DIAL = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const;
const DIAL_RADIUS = 38;
const HAND_RADIUS = 30;

const pad = (value: number) => String(value).padStart(2, "0");
const to24 = (hour12: number, afternoon: boolean) => (hour12 % 12) + (afternoon ? 12 : 0);

/** Position of a dial item, as a percentage of the dial, given its index (0 is at the top). */
function position(index: number, radius: number): { x: number; y: number } {
  const angle = (index * Math.PI) / 6;
  return { x: 50 + radius * Math.sin(angle), y: 50 - radius * Math.cos(angle) };
}

/** An analog clock. Choose the hour on the dial, then the minute. AM and PM sit beside the readout. */
export function ClockPicker({ value, onChange, isAllowed }: ClockPickerProps) {
  const [dialMode, setDialMode] = useState<"hour" | "minute">("hour");
  const [afternoonChoice, setAfternoonChoice] = useState(false);

  const [hourText, minuteText] = value ? value.split(":") : ["", ""];
  const hour24 = hourText ? Number(hourText) : null;
  const minute = minuteText ? Number(minuteText) : null;
  const afternoon = hour24 !== null ? hour24 >= 12 : afternoonChoice;
  const hour12 = hour24 === null ? null : hour24 % 12 === 0 ? 12 : hour24 % 12;

  function hourHasTime(hour12Value: number, isAfternoon: boolean): boolean {
    const hour = to24(hour12Value, isAfternoon);
    return MINUTES.some((candidate) => isAllowed(hour, candidate));
  }

  function firstAllowedMinute(hour: number): number | undefined {
    return MINUTES.find((candidate) => isAllowed(hour, candidate));
  }

  function commit(hour: number, minuteValue: number): void {
    onChange(`${pad(hour)}:${pad(minuteValue)}`);
  }

  function pickHour(hour12Value: number): void {
    const hour = to24(hour12Value, afternoon);
    const chosen = minute !== null && isAllowed(hour, minute) ? minute : firstAllowedMinute(hour);
    if (chosen === undefined) return;
    commit(hour, chosen);
    setDialMode("minute");
  }

  function pickMinute(minuteValue: number): void {
    if (hour24 === null) return;
    commit(hour24, minuteValue);
  }

  function setPeriod(nextAfternoon: boolean): void {
    setAfternoonChoice(nextAfternoon);
    if (hour12 === null) return;
    const hour = to24(hour12, nextAfternoon);
    const chosen = minute !== null && isAllowed(hour, minute) ? minute : firstAllowedMinute(hour);
    if (chosen === undefined) {
      onChange("");
      return;
    }
    commit(hour, chosen);
  }

  const items =
    dialMode === "hour"
      ? HOURS_DIAL.map((hourValue) => ({
          label: pad(hourValue),
          value: hourValue,
          enabled: hourHasTime(hourValue, afternoon),
          selected: hour12 === hourValue,
        }))
      : MINUTES.map((minuteValue) => ({
          label: pad(minuteValue),
          value: minuteValue,
          enabled: hour24 !== null && isAllowed(hour24, minuteValue),
          selected: minute === minuteValue,
        }));

  const selectedIndex = items.findIndex((item) => item.selected);
  const hand = selectedIndex >= 0 ? position(selectedIndex, HAND_RADIUS) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setDialMode("hour")}
          aria-pressed={dialMode === "hour"}
          className={`rounded-2xl px-4 py-2 font-serif text-4xl tabular-nums transition ${
            dialMode === "hour" ? "bg-[#b5f5da]/20 text-white" : "text-white/55 hover:text-white"
          }`}
        >
          {hour12 === null ? "--" : pad(hour12)}
        </button>
        <span className="font-serif text-4xl text-white/50">:</span>
        <button
          type="button"
          onClick={() => hour24 !== null && setDialMode("minute")}
          disabled={hour24 === null}
          aria-pressed={dialMode === "minute"}
          className={`rounded-2xl px-4 py-2 font-serif text-4xl tabular-nums transition disabled:opacity-30 ${
            dialMode === "minute" ? "bg-[#b5f5da]/20 text-white" : "text-white/55 hover:text-white"
          }`}
        >
          {minute === null ? "--" : pad(minute)}
        </button>
        <div className="ml-2 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setPeriod(false)}
            aria-pressed={!afternoon}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              !afternoon ? "bg-[#ffd29a]/25 text-[#ffe6bd]" : "text-white/50 hover:text-white"
            }`}
          >
            AM
          </button>
          <button
            type="button"
            onClick={() => setPeriod(true)}
            aria-pressed={afternoon}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              afternoon ? "bg-[#ffd29a]/25 text-[#ffe6bd]" : "text-white/50 hover:text-white"
            }`}
          >
            PM
          </button>
        </div>
      </div>

      <div className="relative mx-auto aspect-square w-full max-w-[240px] rounded-full border border-white/10 bg-[#241a40] shadow-inner">
        {hand ? (
          <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <line x1={50} y1={50} x2={hand.x} y2={hand.y} stroke="#b5f5da" strokeWidth={1} strokeLinecap="round" />
            <circle cx={50} cy={50} r={1.8} fill="#b5f5da" />
          </svg>
        ) : (
          <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#b5f5da]/60" />
        )}

        {items.map((item, index) => {
          const point = position(index, DIAL_RADIUS);
          return (
            <button
              key={`${dialMode}-${item.value}`}
              type="button"
              disabled={!item.enabled}
              onClick={() => (dialMode === "hour" ? pickHour(item.value) : pickMinute(item.value))}
              aria-label={dialMode === "hour" ? `${item.label} o'clock` : `${item.label} minutes`}
              aria-pressed={item.selected}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              className={`absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm tabular-nums transition disabled:cursor-not-allowed disabled:opacity-25 ${
                item.selected
                  ? "bg-gradient-to-br from-[#c9f7e3] to-[#cfeaff] font-semibold text-[#2a1f4a]"
                  : "text-white/80 hover:bg-white/10"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-white/45">
        {dialMode === "hour" ? "Choose the hour" : hour24 === null ? "Choose an hour first" : "Choose the minutes"}
      </p>
    </div>
  );
}