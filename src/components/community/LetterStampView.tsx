"use client";

import { useState } from "react";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import { findStamp } from "@/lib/stamps/stampCatalog";

interface LetterStampViewProps {
  readonly stampId: string;
}

/** The stamp on a posted letter. Anyone can click it to see its name. Nobody can change it here. */
export function LetterStampView({ stampId }: LetterStampViewProps) {
  const [open, setOpen] = useState(false);
  const label = findStamp(stampId)?.label ?? "Uploaded stamp";

  return (
    <span className="relative block h-12 w-10 shrink-0">
      <button
        type="button"
        aria-label={`Stamp: ${label}`}
        aria-expanded={open}
        title={label}
        onClick={() => setOpen((value) => !value)}
        className="block h-full w-full rounded transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-white"
      >
        <StampDisplay stampId={stampId} />
      </button>

      {open ? (
        <span
          role="status"
          className="absolute right-0 top-14 z-20 whitespace-nowrap rounded-full bg-[#30265a] px-3 py-1 text-xs text-white shadow-lg"
        >
          {label}
        </span>
      ) : null}
    </span>
  );
}