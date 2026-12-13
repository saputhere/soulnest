"use client";

import { Lock, X } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { setAvatarFromLibraryAction } from "@/app/account/avatarLibraryActions";
import { SubscriptionDialog } from "@/components/subscription/SubscriptionDialog";
import { BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { TierId } from "@/lib/membership/tiers";

export interface AvatarOption {
  readonly id: string;
  readonly label: string;
  readonly imageData: string;
  readonly locked: boolean;
  /** "free", "seed", "heart", "keepsake", or "admin". */
  readonly requiredRule: string;
}

interface AvatarPickerProps {
  /** Every library picture. Locked ones are shown with a lock. */
  readonly avatars: readonly AvatarOption[];
  readonly current: string | null;
}

function isPaidTier(rule: string): rule is TierId {
  return rule === "seed" || rule === "heart" || rule === "keepsake";
}

/** A button that opens a pop-up with every profile picture. Locked pictures open the membership plans. */
export function AvatarPicker({ avatars, current }: AvatarPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState<string | null>(current);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<{ tier?: TierId; note?: string } | null>(null);
  const [pending, start] = useTransition();
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  function handleClick(avatar: AvatarOption): void {
    if (avatar.locked) {
      setPlan(
        isPaidTier(avatar.requiredRule)
          ? { tier: avatar.requiredRule }
          : { note: "This picture is reserved for the SoulNest team." },
      );
      return;
    }

    setError(null);
    start(async () => {
      const result = await setAvatarFromLibraryAction(avatar.id);
      if (result.status === "ok") {
        setSelected(avatar.imageData);
        setIsOpen(false);
      } else {
        setError(result.message);
      }
    });
  }

  const dialog = isOpen ? (
    <div className="dark fixed inset-0 z-[100] flex items-center justify-center p-4" role="presentation">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={() => setIsOpen(false)}
        className="absolute inset-0 bg-[#140f2a]/75 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#241a40] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Profile</p>
            <h2 id={titleId} className="mt-1 font-serif text-2xl text-white">
              Choose an avatar
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-6 [scrollbar-width:thin]">
          {avatars.length === 0 ? (
            <p className="text-sm text-white/55">No pictures are available yet.</p>
          ) : (
            <ul role="list" className="grid grid-cols-3 gap-4 sm:grid-cols-4">
              {avatars.map((avatar) => {
                const on = !avatar.locked && selected === avatar.imageData;
                return (
                  <li key={avatar.id} className="min-w-0">
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={avatar.locked ? `${avatar.label}, locked. View membership plans.` : avatar.label}
                      disabled={pending}
                      onClick={() => handleClick(avatar)}
                      className={`relative aspect-square w-full overflow-hidden rounded-full border-2 transition hover:scale-105 disabled:opacity-60 ${
                        on ? "border-[#b5f5da] ring-2 ring-[#b5f5da]/40" : "border-white/15"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={avatar.imageData}
                        alt=""
                        className={`h-full w-full object-cover ${avatar.locked ? "opacity-45 grayscale" : ""}`}
                      />
                      {avatar.locked ? (
                        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                          <span className="rounded-full bg-[#241a40]/85 p-2 text-white shadow-lg">
                            <Lock className="h-4 w-4" />
                          </span>
                        </span>
                      ) : null}
                    </button>
                    <p className="mt-2 truncate text-center text-xs text-white/60">{avatar.label}</p>
                  </li>
                );
              })}
            </ul>
          )}

          {error ? (
            <p role="alert" className="mt-4 text-sm text-rose-300">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={BTN_SECONDARY}
      >
        Choose avatar
      </button>

      {mounted && dialog ? createPortal(dialog, document.body) : null}

      {plan ? (
        <SubscriptionDialog
          requiredTier={plan.tier}
          note={plan.note}
          showPlans={plan.tier !== undefined}
          onClose={() => setPlan(null)}
        />
      ) : null}
    </>
  );
}