"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock, Feather, Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { openLetterAction } from "@/app/community/pen-pal/mailActions";
import { LetterComposer } from "@/components/penpal/LetterComposer";
import { StampArt } from "@/components/stamps/StampArt";
import { arrivalLabel, STATIONERY, type Letter } from "@/lib/penpal/slowMailRules";

interface SlowMailboxProps {
  readonly partnerId: string;
  readonly partnerName: string;
  readonly letters: readonly Letter[];
  readonly ownedStamps: readonly string[];
}

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur sm:p-7";

function ruledPaper(rule: string): React.CSSProperties {
  return {
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent 31px, ${rule} 31px, ${rule} 32px)`,
  };
}

function LetterItem({
  letter,
  partnerName,
  onOpened,
}: {
  readonly letter: Letter;
  readonly partnerName: string;
  readonly onOpened: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const paper = STATIONERY[letter.stationery];
  const isUnread = !letter.mine && letter.readAt === null;

  function toggle(): void {
    const next = !open;
    setOpen(next);
    if (next && isUnread) {
      void openLetterAction(letter.id);
      onOpened(letter.id);
    }
  }

  if (!letter.delivered) {
    return (
      <li className="flex items-center gap-4 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#ffd29a]">
          <Clock className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-white">
            {letter.mine ? "Your letter is scheduled" : `A letter from ${partnerName} is on its way`}
          </p>
          <p className="text-xs text-white/50">Arrives {arrivalLabel(letter.deliverAt)} (Sri Lanka time)</p>
        </div>
      </li>
    );
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-white/10">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.08]"
      >
        <span className="flex items-center gap-3">
          <span className="h-8 w-8 shrink-0">
            <StampArt stampId={letter.stampId} />
          </span>
          {isUnread ? (
            <Mail className="h-5 w-5 text-[#ffd29a]" aria-hidden="true" />
          ) : (
            <MailOpen className="h-5 w-5 text-white/50" aria-hidden="true" />
          )}
          <span className="text-sm text-white/85">
            {letter.mine ? "You wrote" : `From ${partnerName}`} ·{" "}
            {arrivalLabel(letter.mine ? letter.sentAt : letter.deliverAt)}
          </span>
        </span>
        {isUnread ? (
          <span className="rounded-full bg-[#ffb8d6] px-2 py-0.5 text-[10px] font-semibold text-[#2a1f4a]">New</span>
        ) : null}
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="paper"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="p-4">
              <div
                className="rounded-2xl p-6 font-serif text-base leading-8 shadow-inner sm:p-8"
                style={{ backgroundColor: paper.paper, color: paper.ink, ...ruledPaper(paper.rule) }}
              >
                {letter.imageData ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={letter.imageData}
                    alt="Drawing in the letter"
                    loading="lazy"
                    className="mb-4 max-h-72 rounded-xl bg-white object-contain"
                  />
                ) : null}
                {letter.body ? <p className="whitespace-pre-line break-words">{letter.body}</p> : null}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

/** Slow letters: the composer on the left, and the Letters card on the right. */
export function SlowMailbox({ partnerId, partnerName, letters: initial, ownedStamps }: SlowMailboxProps) {
  const [letters, setLetters] = useState(initial);
  const hasOutgoingInTransit = letters.some((letter) => letter.mine && !letter.delivered);

  function markOpened(id: string): void {
    setLetters((current) =>
      current.map((letter) => (letter.id === id ? { ...letter, readAt: new Date().toISOString() } : letter)),
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="min-w-0">
        <LetterComposer
          mode="private"
          partnerId={partnerId}
          partnerName={partnerName}
          blocked={hasOutgoingInTransit}
          ownedStamps={ownedStamps}
        />
      </div>

      <aside className={`${CARD} lg:sticky lg:top-6`} aria-labelledby="mailbox-heading">
        <h2 id="mailbox-heading" className="flex items-center gap-2 font-serif text-2xl text-white">
          <Feather className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Letters
        </h2>
        {letters.length === 0 ? (
          <p className="mt-6 text-sm text-white/55">No letters yet.</p>
        ) : (
          <ul className="mt-5 max-h-[70dvh] space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
            {letters.map((letter) => (
              <LetterItem key={letter.id} letter={letter} partnerName={partnerName} onOpened={markOpened} />
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}