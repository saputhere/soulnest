"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { updatePublicLetterAction } from "@/app/community/public-letter/adminLetterActions";
import type { StampOption } from "@/components/community/AdminLetterEditor";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import type { PublicLetter } from "@/lib/penpal/publicLetterRepository";

interface LetterStampPickerProps {
  readonly letter: PublicLetter;
  /** Stamps this viewer may use. */
  readonly options: readonly StampOption[];
  /** True for admins, and for the author when the admin permission allows. */
  readonly canEdit: boolean;
}

/** The stamp on a letter. When the viewer may edit, clicking it opens a panel to choose another stamp. */
export function LetterStampPicker({ letter, options, canEdit }: LetterStampPickerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!open) return;

    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  function choose(stampId: string): void {
    if (stampId === letter.stampId) {
      setOpen(false);
      return;
    }

    setError(null);
    start(async () => {
      const result = await updatePublicLetterAction({
        letterId: letter.id,
        body: letter.body,
        stationery: letter.stationery,
        stamp: stampId,
        signature: letter.signature,
      });

      if (result.status === "ok") {
        setOpen(false);
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  if (!canEdit) {
    return (
      <span className="block h-12 w-10 shrink-0">
        <StampDisplay stampId={letter.stampId} />
      </span>
    );
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Change stamp"
        title="Change stamp"
        disabled={pending}
        className="block h-12 w-10 rounded transition hover:-translate-y-0.5 hover:ring-2 hover:ring-[#b5f5da]/60 disabled:opacity-60"
      >
        <StampDisplay stampId={letter.stampId} />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Choose a stamp"
          className="absolute right-0 top-14 z-20 w-64 rounded-2xl border border-white/10 bg-[#30265a] p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-white/50">Choose a stamp</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full px-2 py-0.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
            >
              Close
            </button>
          </div>

          {options.length === 0 ? (
            <p className="text-xs text-white/55">No stamps are available to you yet.</p>
          ) : (
            <ul role="radiogroup" aria-label="Stamps" className="grid grid-cols-4 gap-2">
              {options.map((option) => {
                const selected = option.id === letter.stampId;
                return (
                  <li key={option.id}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={option.label}
                      title={option.label}
                      disabled={pending}
                      onClick={() => choose(option.id)}
                      className={`block aspect-[4/5] w-full rounded-md transition hover:-translate-y-0.5 disabled:opacity-60 ${
                        selected ? "ring-2 ring-[#b5f5da] ring-offset-2 ring-offset-[#30265a]" : ""
                      }`}
                    >
                      <StampDisplay stampId={option.id} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {error ? (
            <p role="alert" className="mt-2 text-xs text-rose-300">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}