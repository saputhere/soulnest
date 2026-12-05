"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Feather, Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { openLetterAction } from "@/app/community/pen-pal/mailActions";
import { LetterComposer } from "@/components/penpal/LetterComposer";
import { LetterText } from "@/components/penpal/LetterText";
import { PaperLines, paperSurfaceStyle } from "@/components/penpal/letter/PaperSurface";
import { SignatureView } from "@/components/signature/SignatureView";
import { StampArt } from "@/components/stamps/StampArt";
import type { TransitQuote } from "@/lib/penpal/deliveryZones";
import { FONT_STACK, SIZE_REM, splitLetter } from "@/lib/penpal/letterMarkup";
import {
  arrivalLabel,
  MAX_LETTERS_IN_TRANSIT,
  STATIONERY,
  type Letter,
  type Stationery,
} from "@/lib/penpal/slowMailRules";
import type { Signature } from "@/lib/signature/signatureRules";

interface SlowMailboxProps {
  readonly partnerId: string;
  readonly partnerName: string;
  readonly letters: readonly Letter[];
  readonly ownedStamps: readonly string[];
  readonly ownedPapers: readonly Stationery[];
  readonly transit: TransitQuote;
  readonly profileSignature: Signature | null;
}

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur";

/** One delivered letter. Opening an unread letter marks it as read. */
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

  const header = letter.body ? splitLetter(letter.body).style : null;
  // Letters you wrote go to the partner. Letters you received are addressed to you,
  // and this component doesn't know your name, so use a neutral greeting.
  const fallbackGreeting = letter.mine ? `Dear ${partnerName},` : "Dear friend,";
  const textStyle = header
    ? {
        color: paper.ink,
        fontFamily: FONT_STACK[header.font].css,
        fontSize: `${SIZE_REM[header.size - 1]}rem`,
        lineHeight: 1.7,
      }
    : undefined;

  function toggle(): void {
    const next = !open;
    setOpen(next);
    if (next && isUnread) {
      void openLetterAction(letter.id);
      onOpened(letter.id);
    }
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-white/10">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 bg-white/[0.04] px-3 py-2.5 text-left transition hover:bg-white/[0.08]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="block h-11 w-9 shrink-0">
            <StampArt stampId={letter.stampId} />
          </span>
          {isUnread ? (
            <Mail className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
          ) : (
            <MailOpen className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm text-white/85">
              {letter.mine ? "You wrote" : `From ${partnerName}`}
            </span>
            <span className="block text-[11px] text-white/45">
              {arrivalLabel(letter.mine ? letter.sentAt : letter.deliverAt)}
            </span>
          </span>
        </span>
        {isUnread ? (
          <span className="shrink-0 rounded-full bg-[#ffb8d6] px-2 py-0.5 text-[10px] font-semibold text-[#2a1f4a]">
            New
          </span>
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
            <div className="p-3">
              <div
                className="relative overflow-hidden rounded-xl p-4 font-serif text-sm leading-7 shadow-inner"
                style={paperSurfaceStyle(paper)}
              >
                <PaperLines paper={paper} rowCss="32px" />
                <div className="relative">
                  {letter.imageData ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={letter.imageData}
                      alt="Drawing in the letter"
                      loading="lazy"
                      className="mb-3 max-h-64 w-full rounded-lg bg-white object-contain"
                    />
                  ) : null}
                  {letter.body && header ? (
                    <>
                      <p className="mb-2" style={textStyle}>
                        {header.greeting || fallbackGreeting}
                      </p>
                      <LetterText raw={letter.body} ink={paper.ink} />
                      <p className="mt-3 text-right" style={textStyle}>
                        {header.closing || "With love,"}
                      </p>
                    </>
                  ) : null}
                  {letter.signature ? (
                    <div className="mt-4 flex h-14 items-end justify-end" style={{ fontSize: "26px" }}>
                      <SignatureView signature={letter.signature} ink={paper.ink} className="h-full max-w-[60%]" />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

/** The letter studio, with delivered letters passed in as the side panel. */
export function SlowMailbox({
  partnerId,
  partnerName,
  letters: initial,
  ownedStamps,
  ownedPapers,
  transit,
  profileSignature,
}: SlowMailboxProps) {
  const [letters, setLetters] = useState(initial);
  const inTransit = letters.filter((letter) => letter.mine && !letter.delivered).length;
  const delivered = letters.filter((letter) => letter.delivered);

  function markOpened(id: string): void {
    setLetters((current) =>
      current.map((letter) => (letter.id === id ? { ...letter, readAt: new Date().toISOString() } : letter)),
    );
  }

  const history = (
    <aside className={`${PANEL} xl:max-h-[calc(100dvh-8rem)] xl:overflow-hidden`} aria-labelledby="mailbox-heading">
      <h2 id="mailbox-heading" className="flex items-center gap-2 font-serif text-xl text-white">
        <Feather className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
        Letters
      </h2>
      {delivered.length === 0 ? (
        <p className="mt-4 text-sm text-white/55">No letters yet.</p>
      ) : (
        <ul className="mt-4 space-y-2.5 xl:max-h-[calc(100dvh-14rem)] xl:overflow-y-auto xl:pr-1 [scrollbar-width:thin]">
          {delivered.map((letter) => (
            <LetterItem key={letter.id} letter={letter} partnerName={partnerName} onOpened={markOpened} />
          ))}
        </ul>
      )}
    </aside>
  );

  return (
    <LetterComposer
      mode="private"
      partnerId={partnerId}
      partnerName={partnerName}
      blocked={inTransit >= MAX_LETTERS_IN_TRANSIT}
      ownedStamps={ownedStamps}
      ownedPapers={ownedPapers}
      history={history}
      transit={transit}
      profileSignature={profileSignature}
    />
  );
}