"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const INTERVAL_MS = 15_000;

/** Pauses refreshes while something the member is working on is open. */
export const BUSY_EVENT = "soulnest:busy";
export const IDLE_EVENT = "soulnest:idle";

/**
 * Refreshes the page's server data every 15 seconds, and when the tab becomes visible again.
 * Paused while a drawing or an unsent post is open, so the work is never reset. Renders nothing.
 */
export function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    // Counts the open pieces of work, so two at once don't resume refreshing too early.
    let busyCount = 0;

    const refreshIfVisible = () => {
      if (busyCount > 0) return;
      if (document.visibilityState === "visible") router.refresh();
    };

    const onBusy = () => {
      busyCount += 1;
    };
    const onIdle = () => {
      busyCount = Math.max(0, busyCount - 1);
    };

    const timer = window.setInterval(refreshIfVisible, INTERVAL_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener(BUSY_EVENT, onBusy);
    window.addEventListener(IDLE_EVENT, onIdle);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener(BUSY_EVENT, onBusy);
      window.removeEventListener(IDLE_EVENT, onIdle);
    };
  }, [router]);

  return null;
}

/** Tells the live refresh to pause. Call with `true` when work starts, and `false` when it ends. */
export function setWorkBusy(busy: boolean): void {
  window.dispatchEvent(new Event(busy ? BUSY_EVENT : IDLE_EVENT));
}