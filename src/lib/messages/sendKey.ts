import { useSyncExternalStore } from "react";

/** Which key sends a message. "enter": Enter sends, Shift+Enter starts a new line. "shift-enter": the reverse. */
export type SendKey = "enter" | "shift-enter";

const STORAGE_KEY = "soulnest-send-key";
const CHANGE_EVENT = "soulnest:send-key";
const DEFAULT_KEY: SendKey = "enter";

/** Reads the saved choice on this device. Falls back to the default if nothing is saved or storage is blocked. */
export function readSendKey(): SendKey {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "shift-enter" ? "shift-enter" : DEFAULT_KEY;
  } catch {
    return DEFAULT_KEY;
  }
}

/** Saves the choice on this device and tells every open message box to update. */
export function writeSendKey(value: SendKey): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Storage may be blocked. The choice then lasts only for this page visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The current send key. Updates straight away when the member changes it, including in other tabs. */
export function useSendKey(): SendKey {
  return useSyncExternalStore(subscribe, readSendKey, () => DEFAULT_KEY);
}

/**
 * True when this key press should send the message. Ignores key presses that are part of
 * typing a character with an input method, so Japanese, Chinese, or similar input isn't interrupted.
 */
export function isSendKeypress(
  event: Pick<KeyboardEvent, "key" | "shiftKey">,
  mode: SendKey,
  composing: boolean,
): boolean {
  if (composing || event.key !== "Enter") return false;
  return mode === "enter" ? !event.shiftKey : event.shiftKey;
}