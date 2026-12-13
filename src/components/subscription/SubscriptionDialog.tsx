"use client";

import { ArrowUpRight, Sparkles, X } from "lucide-react";
import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { TIERS, type TierId } from "@/lib/membership/tiers";

/** Where members join or change a membership. Payments and tiers are managed on Patreon. */
export const PATREON_MEMBERSHIP_URL = "https://www.patreon.com/cw/soulnest";

const PAID_TIERS = TIERS.filter((tier) => tier.id !== "free");

interface SubscriptionDialogProps {
  /** The tier this item needs. That tier is highlighted in the list. */
  readonly requiredTier?: TierId;
  /** A short line under the title, such as "Unlock this stamp with a membership." */
  readonly note?: string;
  /** When false, only the note is shown. Used for items that are not sold through a plan. */
  readonly showPlans?: boolean;
  readonly onClose: () => void;
}

/** Pop-up listing all three paid membership tiers. Closes with the X, Escape, or a click outside. */
export function SubscriptionDialog({ requiredTier, note, showPlans = true, onClose }: SubscriptionDialogProps) {
  const titleId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const requiredName = requiredTier ? TIERS.find((tier) => tier.id === requiredTier)?.name : null;
  const title = showPlans ? "Membership plans" : "Not available on a plan";

  return createPortal(
    <div className="dark fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6" role="presentation">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-[#140f2a]/80 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#241a40] shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">SoulNest membership</p>
            <h2 id={titleId} className="mt-1 font-serif text-2xl text-white">
              {title}
            </h2>
            {note ? <p className="mt-2 text-sm text-white/65">{note}</p> : null}
            {requiredName ? (
              <p className="mt-2 text-sm text-[#b5f5da]">This needs the {requiredName} plan or higher.</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {showPlans ? (
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-3 sm:p-6 [scrollbar-width:thin]">
            {PAID_TIERS.map((tier) => {
              const needed = tier.id === requiredTier;
              return (
                <article
                  key={tier.id}
                  className={`flex flex-col rounded-2xl border p-5 ${
                    needed ? "border-[#b5f5da]/60 bg-[#b5f5da]/10" : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-xl text-white">{tier.name}</h3>
                    {needed ? (
                      <span className="rounded-full bg-[#b5f5da]/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#b5f5da]">
                        Needed
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 font-serif text-3xl text-white">
                    ${tier.priceUsd}
                    <span className="ml-1 text-sm text-white/50">/ month</span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">{tier.summary}</p>
                  <ul className="mt-4 flex-1 space-y-2 text-sm text-white/80">
                    {tier.includes.slice(0, 4).map((item) => (
                      <li key={item} className="flex gap-2">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffd29a]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href={PATREON_MEMBERSHIP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-5 inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 ${
                      needed
                        ? "bg-gradient-to-r from-[#b5f5da] to-[#cfeaff] text-[#2a1f4a] shadow-lg"
                        : "border border-white/20 bg-white/10 text-white hover:bg-white/15"
                    }`}
                  >
                    Join {tier.name}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}