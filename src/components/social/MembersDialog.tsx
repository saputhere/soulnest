"use client";

import { Users, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { MemberDirectory } from "@/components/social/MemberDirectory";

type DirectoryProps = ComponentProps<typeof MemberDirectory>;

/** A card that opens the member directory in a popup, so the community page stays uncluttered. */
export function MembersDialog(props: DirectoryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [isOpen]);

  const count = props.people.length;

  const dialog = isOpen ? (
    <div className="dark fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6" role="presentation">
      <button
        type="button"
        aria-label="Close members"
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
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Community</p>
            <h2 id={titleId} className="mt-1 font-serif text-2xl text-white">
              Members
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 [scrollbar-width:thin]">
          <MemberDirectory {...props} />
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <section className="rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#cfeaff]/15 text-[#cfeaff]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-serif text-lg text-white">Members</p>
              <p className="text-xs text-white/50">
                {count} {count === 1 ? "person" : "people"}
              </p>
            </div>
          </div>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setIsOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            className="shrink-0 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
          >
            Browse
          </button>
        </div>
      </section>

      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  );
}