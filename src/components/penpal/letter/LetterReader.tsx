"use client";

import { motion } from "framer-motion";
import { Reply, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { LetterText } from "@/components/penpal/LetterText";
import { SignatureView } from "@/components/signature/SignatureView";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import { FONT_STACK, SIZE_REM, splitLetter } from "@/lib/penpal/letterMarkup";
import { arrivalLabel, STATIONERY, type Letter } from "@/lib/penpal/slowMailRules";
import { PaperLines, paperSurfaceStyle } from "./PaperSurface";

interface LetterReaderProps {
  readonly letter: Letter | null;
  readonly partnerName: string;
  readonly onClose: () => void;
  /** Shown only for letters from someone else. */
  readonly onReply?: () => void;
}

/** Full reading view for one letter. Opens over the page, closes on Escape, and locks page scroll while open. */
export function LetterReader({ letter, partnerName, onClose, onReply }: LetterReaderProps) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!letter) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") closeRef.current();
    }
    window.addEventListener("keydown", handleKey);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [letter]);

  if (!letter || typeof document === "undefined") return null;

  const paper = STATIONERY[letter.stationery];
  const header = letter.body ? splitLetter(letter.body).style : null;
  const greeting = header?.greeting || (letter.mine ? `Dear ${partnerName},` : "Dear friend,");
  const closing = header?.closing || "With love,";

  // Larger than the paper size so the letter is comfortable to read on a screen.
  const textStyle = {
    color: paper.ink,
    fontFamily: header ? FONT_STACK[header.font].css : undefined,
    fontSize: `${(header ? SIZE_REM[header.size - 1] : SIZE_REM[2]) * 1.2}rem`,
    lineHeight: 1.9,
  };

  return createPortal(
    <div className="dark fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6" role="presentation">
      <button
        type="button"
        aria-label="Close letter"
        onClick={onClose}
        tabIndex={-1}
        className="absolute inset-0 bg-[#140f2a]/80 backdrop-blur-sm"
      />

      <motion.article
        role="dialog"
        aria-modal="true"
        aria-labelledby="letter-reader-title"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#241a40] shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-6 py-5 sm:px-8">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">
              {letter.mine ? "You wrote" : "Letter from"}
            </p>
            <h2 id="letter-reader-title" className="mt-1 truncate font-serif text-2xl text-white">
              {partnerName}
            </h2>
            <p className="mt-1 text-xs text-white/50">
              {arrivalLabel(letter.mine ? letter.sentAt : letter.deliverAt)}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#1b1433] p-4 [scrollbar-width:thin] sm:p-8">
          <div
            className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl p-6 shadow-inner sm:p-12"
            style={paperSurfaceStyle(paper)}
          >
            <PaperLines paper={paper} rowCss="2.25rem" />

            <div className="relative">
              {letter.imageData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={letter.imageData}
                  alt="Drawing in the letter"
                  className="mb-6 max-h-96 w-full rounded-lg bg-white object-contain"
                />
              ) : null}

              {letter.body ? (
                <div style={textStyle}>
                  <p className="mb-4">{greeting}</p>
                  <LetterText raw={letter.body} ink={paper.ink} />
                  <p className="mt-6 text-right">{closing}</p>
                </div>
              ) : (
                <p className="text-center italic" style={{ color: paper.ink, opacity: 0.6 }}>
                  This letter has no text.
                </p>
              )}

              {letter.signature ? (
                <div className="mt-8 flex h-16 items-end justify-end" style={{ fontSize: "30px" }}>
                  <SignatureView signature={letter.signature} ink={paper.ink} className="h-full max-w-[60%]" />
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-white/10 px-6 py-4 sm:px-8">
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Close
          </button>
          {onReply && !letter.mine ? (
            <button type="button" onClick={onReply} className={`${BTN_PRIMARY} gap-2`}>
              <Reply className="h-3.5 w-3.5" aria-hidden="true" />
              Send reply
            </button>
          ) : null}
        </footer>
      </motion.article>
    </div>,
    document.body,
  );
}