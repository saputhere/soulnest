"use client";

import { Check } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { isSendKeypress, useSendKey, writeSendKey, type SendKey } from "@/lib/messages/sendKey";

const OPTIONS: readonly {
  readonly value: SendKey;
  readonly title: string;
  readonly detail: string;
}[] = [
  { value: "enter", title: "Enter sends", detail: "Shift + Enter starts a new line" },
  { value: "shift-enter", title: "Shift + Enter sends", detail: "Enter starts a new line" },
];

/** Lets the member choose which key sends a message, with a small box to try it. */
export function MessageSendPreference() {
  const current = useSendKey();
  const [sentPreview, setSentPreview] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (isSendKeypress(event, current, event.nativeEvent.isComposing)) {
      event.preventDefault();
      if (draft.trim().length > 0) {
        setSentPreview(draft.trim());
        setDraft("");
      }
    }
  }

  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="Message send key" className="grid gap-3 sm:grid-cols-2">
        {OPTIONS.map((option) => {
          const on = current === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => writeSendKey(option.value)}
              className={`rounded-2xl border p-4 text-left transition ${
                on
                  ? "border-[#b5f5da]/60 bg-[#b5f5da]/10"
                  : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-semibold text-white">{option.title}</span>
                {on ? (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#b5f5da] text-[#2a1f4a]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                ) : null}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-white/55">{option.detail}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
        <label htmlFor="send-key-try" className="text-xs uppercase tracking-[0.18em] text-white/45">
          Try it
        </label>
        <textarea
          id="send-key-try"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          placeholder="Type here, then try your send key"
          className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm leading-relaxed text-white placeholder:text-white/35 focus:border-[#b5f5da]/60 focus:outline-none"
        />
        <p role="status" className="mt-2 min-h-5 text-xs text-[#b5f5da]">
          {sentPreview ? `Sent: "${sentPreview}"` : ""}
        </p>
      </div>

      <p className="text-xs text-white/45">Saved on this device. Your choice applies to comments and messages.</p>
    </div>
  );
}