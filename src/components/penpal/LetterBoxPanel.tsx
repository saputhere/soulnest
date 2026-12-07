"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock, Mail, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { openLetterAction } from "@/app/community/pen-pal/mailActions";
import { LetterReader } from "@/components/penpal/letter/LetterReader";
import type { InboxLetter, OutgoingLetter } from "@/lib/penpal/inboxRepository";
import { arrivalLabel } from "@/lib/penpal/slowMailRules";

interface LetterBoxPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly signedIn: boolean;
  readonly received: readonly InboxLetter[];
  readonly outgoing: readonly OutgoingLetter[];
}

export function LetterBoxPanel({ open, onClose, signedIn, received, outgoing }: LetterBoxPanelProps) {
  const router = useRouter();
  const [active, setActive] = useState<InboxLetter | null>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set<string>());

  const isUnread = (letter: InboxLetter): boolean => !letter.mine && letter.readAt === null && !opened.has(letter.id);
  const unreadCount = received.filter(isUnread).length;

  const headline = !signedIn
    ? "Sign in to receive letters"
    : unreadCount > 0
      ? `You have ${unreadCount} new ${unreadCount === 1 ? "letter" : "letters"}`
      : "No new letters right now";

  function openLetter(letter: InboxLetter): void {
    setActive(letter);
    if (isUnread(letter)) {
      setOpened((current) => new Set(current).add(letter.id));
      void openLetterAction(letter.id);
    }
  }

  function replyTo(letter: InboxLetter): void {
    setActive(null);
    onClose();
    router.push(`/community/pen-pal/${letter.partnerId}?reply=${letter.id}`);
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="letter-box"
            role="dialog"
            aria-label="Letter box"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="absolute left-6 top-28 z-10 flex max-h-[calc(100dvh-9rem)] w-[min(24rem,calc(100vw-3rem))] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/95 shadow-2xl backdrop-blur"
          >
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Letter box</p>
                <p className="mt-1 font-serif text-lg text-white">{headline}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close letter box"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 [scrollbar-width:thin]">
              {signedIn ? (
                <>
                  <section aria-labelledby="inbox-heading">
                    <p id="inbox-heading" className="mb-2 text-[11px] uppercase tracking-[0.18em] text-white/45">
                      Letters
                    </p>
                    {received.length === 0 ? (
                      <p className="text-sm text-white/55">No letters yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {received.map((letter) => {
                          const unread = isUnread(letter);
                          return (
                            <li key={letter.id}>
                              <button
                                type="button"
                                onClick={() => openLetter(letter)}
                                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left transition hover:border-[#b5f5da]/40 hover:bg-white/[0.07]"
                              >
                                <span className="flex min-w-0 items-center gap-2.5">
                                  <Mail className={`h-4 w-4 shrink-0 ${unread ? "text-[#ffd29a]" : "text-white/40"}`} aria-hidden="true" />
                                  <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold text-white">From {letter.partnerName}</span>
                                    <span className="block text-[11px] text-white/45">{arrivalLabel(letter.deliverAt)}</span>
                                  </span>
                                </span>
                                {unread ? (
                                  <span className="shrink-0 rounded-full bg-[#ffb8d6] px-2 py-0.5 text-[10px] font-semibold text-[#2a1f4a]">New</span>
                                ) : null}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>

                  {outgoing.length > 0 ? (
                    <section aria-labelledby="outgoing-heading">
                      <p id="outgoing-heading" className="mb-2 text-[11px] uppercase tracking-[0.18em] text-white/45">
                        Letters on the way
                      </p>
                      <ul className="space-y-2">
                        {outgoing.map((letter) => (
                          <li
                            key={letter.id}
                            className="flex items-center gap-3 rounded-2xl border border-[#ffd29a]/20 bg-[#ffd29a]/5 px-3 py-2.5"
                          >
                            <Clock className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
                            <span className="min-w-0">
                              <span className="block truncate text-sm text-[#ffe6bd]">Your letter to {letter.partnerName}</span>
                              <span className="block text-[11px] text-[#ffe6bd]/70">Arrives {arrivalLabel(letter.deliverAt)}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <LetterReader
        letter={active}
        partnerName={active?.partnerName ?? ""}
        onClose={() => setActive(null)}
        onReply={active ? () => replyTo(active) : undefined}
      />
    </>
  );
}