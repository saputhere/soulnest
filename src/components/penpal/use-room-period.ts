"use client";

import { useEffect, useState } from "react";
import { periodForHour, THEMES, type Period } from "./office-room-theme";

/**
 * Tracks the time of day on the viewer's device. The first render uses "day", which matches the server,
 * then the client switches to the real period. A preview period pins the look for testing.
 */
export function useRoomPeriod(preview?: Period) {
  const [period, setPeriod] = useState<Period>("day");

  useEffect(() => {
    if (preview) return;
    const update = () => setPeriod(periodForHour(new Date().getHours()));
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, [preview]);

  const active = preview ?? period;
  return { period: active, theme: THEMES[active] };
}