"use client";

import { Lock, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import { findStamp, type Rarity } from "@/lib/stamps/stampCatalog";

const RARITY_LABEL: Record<Rarity, string> = {
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

const RARITY_TONE: Record<Rarity, string> = {
  common: "bg-white/10 text-white/80",
  rare: "bg-[#cfeaff]/15 text-[#cfeaff]",
  epic: "bg-[#c5b3ff]/20 text-[#e3d9ff]",
  legendary: "bg-[#ffd98a]/20 text-[#ffe6b5]",
};

/** The name shown for a stamp: its built-in name, or the fallback for uploaded stamps. */
export function stampName(stampId: string, fallbackLabel?: string): string {
  return findStamp(stampId)?.label ?? fallbackLabel ?? "Uploaded stamp";
}

interface StampLightboxProps {
  readonly stampId: string;
  readonly fallbackLabel?: string;
  readonly locked: boolean;
  readonly onClose: () => void;
}

/** The large view of one stamp. Closes with the X, the Escape key, or a click outside it. */
function StampLightbox({ stampId, fallbackLabel, locked, onClose }: StampLightboxProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const stamp = findStamp(stampId);
  const name = stampName(stampId, fallbackLabel);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="dark fixed inset-0 z-[110] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        aria-label="Close stamp view"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-[#140f2a]/80 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex w-full max-w-sm flex-col items-center rounded-[2rem] border border-white/10 bg-[#241a40] p-6 shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="rounded-2xl bg-gradient-to-b from-[#fff8ef] to-[#f3e4cc] p-5 shadow-inner">
          <div className="relative h-72 w-56">
            <StampDisplay stampId={stampId} locked={locked} />
          </div>
        </div>

        <h2 id={titleId} className="mt-6 text-center font-serif text-2xl text-white">
          {name}
        </h2>

        {stamp ? (
          <span className={`mt-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${RARITY_TONE[stamp.rarity]}`}>
            {RARITY_LABEL[stamp.rarity]}
          </span>
        ) : null}

        <p className="mt-4 flex items-center gap-2 text-center text-sm leading-relaxed text-white/70">
          {locked ? <Lock className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" /> : null}
          <span>
            {locked ? "Locked. " : ""}
            {stamp ? `How to earn it: ${stamp.earn.hint}.` : "An uploaded stamp from the SoulNest library."}
          </span>
        </p>
      </div>
    </div>,
    document.body,
  );
}

interface StampPreviewProps {
  readonly stampId: string;
  /** Name for uploaded stamps. Built-in stamps use their own name. */
  readonly fallbackLabel?: string;
  /** Greys the stamp out and says it is locked in the large view. */
  readonly locked?: boolean;
  /** Extra classes for the button, such as rounding or a hover lift. */
  readonly className?: string;
}

/**
 * A stamp that shows its name on hover and opens a large view when clicked.
 * Use it anywhere a stamp appears. It fills the box it is placed in.
 */
export function StampPreview({ stampId, fallbackLabel, locked = false, className = "" }: StampPreviewProps) {
  const [open, setOpen] = useState(false);
  const name = stampName(stampId, fallbackLabel);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${name}${locked ? ", locked" : ""}. Open larger view.`}
        className={`group relative block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}
      >
        <StampDisplay stampId={stampId} locked={locked} />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-full z-30 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#2a1f4a] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {name}
        </span>
      </button>

      {open ? (
        <StampLightbox
          stampId={stampId}
          fallbackLabel={fallbackLabel}
          locked={locked}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}