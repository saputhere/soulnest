"use client";

import { useEffect, type CSSProperties } from "react";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import { STAMPS } from "@/lib/stamps/stampCatalog";

interface UploadedStamp {
  readonly id: string;
  readonly label: string;
}

interface StampChoicePopoverProps {
  readonly ownedStamps: readonly string[];
  readonly customStamps: readonly UploadedStamp[];
  readonly selectedId: string;
  /** Where the panel sits on the paper. Defaults to just below the stamp. */
  readonly style?: CSSProperties;
  readonly onChoose: (stampId: string) => void;
  readonly onClose: () => void;
}

/** Stamps the writer may use, shown over the paper. Choosing one closes the panel. */
export function StampChoicePopover({
  ownedStamps,
  customStamps,
  selectedId,
  style = { top: "23cqw", right: "6cqw" },
  onChoose,
  onClose,
}: StampChoicePopoverProps) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const choices = [
    ...STAMPS.filter((stamp) => ownedStamps.includes(stamp.id)).map((stamp) => ({
      id: stamp.id,
      label: stamp.label,
    })),
    ...customStamps,
  ];

  return (
    <>
      <button
        type="button"
        aria-label="Close stamp choices"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 z-20 cursor-default"
      />

      <div
        role="dialog"
        aria-label="Choose a stamp"
        className="absolute z-30 w-64 rounded-2xl border border-white/10 bg-[#30265a] p-3 shadow-2xl"
        style={style}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-white/50">Choose a stamp</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-2 py-0.5 text-xs text-white/60 hover:bg-white/10 hover:text-white"
          >
            Close
          </button>
        </div>

        {choices.length === 0 ? (
          <p className="text-xs text-white/55">No stamps are available to you yet.</p>
        ) : (
          <ul
            role="radiogroup"
            aria-label="Stamps"
            className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto pr-1 [scrollbar-width:thin]"
          >
            {choices.map((choice) => {
              const selected = choice.id === selectedId;
              return (
                <li key={choice.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={choice.label}
                    title={choice.label}
                    onClick={() => onChoose(choice.id)}
                    className={`block aspect-[4/5] w-full rounded-md transition hover:-translate-y-0.5 ${
                      selected ? "ring-2 ring-[#b5f5da] ring-offset-2 ring-offset-[#30265a]" : ""
                    }`}
                  >
                    <StampDisplay stampId={choice.id} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}