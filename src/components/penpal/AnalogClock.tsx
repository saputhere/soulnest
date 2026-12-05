"use client";

import { useEffect, useState } from "react";

const TICKS = Array.from({ length: 12 }, (_, index) => index);

/** Hour and minute offsets in degrees, from the viewer's own device time. */
function angles(now: Date) {
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  return {
    second: seconds * 6,
    minute: minutes * 6,
    hour: hours * 30,
  };
}

interface AnalogClockProps {
  /** Pixel size of the whole clock face. */
  readonly size?: number;
}

/** A wall clock that follows the viewer's device time, so it matches their own time zone. */
export function AnalogClock({ size = 112 }: AnalogClockProps) {
  // The first render uses a fixed time so the server and browser output match. The real time appears after mount.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hand = now ? angles(now) : { second: 0, minute: 0, hour: 0 };

  return (
    <div
      role="img"
      aria-label={now ? `Wall clock showing ${now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : "Wall clock"}
      className="relative rounded-full border-[6px] border-[#c9a77a] bg-gradient-to-br from-[#fff8ef] to-[#f0e2c8] shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
      style={{ width: size, height: size }}
    >
      {/* Hour ticks */}
      {TICKS.map((index) => (
        <span
          key={index}
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 origin-center"
          style={{
            width: index % 3 === 0 ? 3 : 1.5,
            height: index % 3 === 0 ? size * 0.09 : size * 0.05,
            backgroundColor: "#3b2a18",
            transform: `translate(-50%, -50%) rotate(${index * 30}deg) translateY(${-size * 0.38}px)`,
          }}
        />
      ))}

      {/* Hour hand */}
      <span
        aria-hidden="true"
        className="absolute left-1/2 bottom-1/2 origin-bottom rounded-full bg-[#3b2a18]"
        style={{
          width: 4,
          height: size * 0.26,
          transform: `translateX(-50%) rotate(${hand.hour}deg)`,
          transition: "transform 0.4s cubic-bezier(0.4, 2.3, 0.6, 1)",
        }}
      />

      {/* Minute hand */}
      <span
        aria-hidden="true"
        className="absolute left-1/2 bottom-1/2 origin-bottom rounded-full bg-[#3b2a18]"
        style={{
          width: 3,
          height: size * 0.36,
          transform: `translateX(-50%) rotate(${hand.minute}deg)`,
          transition: "transform 0.4s cubic-bezier(0.4, 2.3, 0.6, 1)",
        }}
      />

      {/* Second hand */}
      <span
        aria-hidden="true"
        className="absolute left-1/2 bottom-1/2 origin-bottom rounded-full bg-[#b5651d]"
        style={{
          width: 1.5,
          height: size * 0.4,
          transform: `translateX(-50%) rotate(${hand.second}deg)`,
        }}
      />

      {/* Centre pin */}
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#b5651d]" />
    </div>
  );
}