"use client";

import { Globe, PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { markPublicLetterReadAction } from "@/app/community/pen-pal/mailActions";
import { LetterComposer } from "@/components/penpal/LetterComposer";
import { LetterText } from "@/components/penpal/LetterText";
import { PaperBody, paperSurfaceStyle } from "@/components/penpal/letter/PaperSurface";
import { StampArt } from "@/components/stamps/StampArt";
import { SignatureView } from "@/components/signature/SignatureView";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";
import type { PublicLetter } from "@/lib/penpal/publicLetterRepository";
import { FONT_STACK, SIZE_REM, splitLetter } from "@/lib/penpal/letterMarkup";
import { STATIONERY } from "@/lib/penpal/slowMailRules";
import type { Signature } from "@/lib/signature/signatureRules";

interface PublicLettersSectionProps {
  readonly letters: readonly PublicLetter[];
  readonly ownedStamps: readonly string[];
  /** The member's saved signature, offered when writing a public letter. */
  readonly profileSignature?: Signature | null;
}

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-4 shadow-xl backdrop-blur sm:p-6";

/** How much of a letter must be on screen, and for how long, before it counts as read. */
const READ_VISIBLE_RATIO = 0.6;
const READ_DWELL_MS = 1500;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short" });
}

function PublicLetterCard({ letter }: { readonly letter: PublicLetter }) {
  const paper = STATIONERY[letter.stationery];
  const { style, text } = splitLetter(letter.body);
  const paperRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef(false);

  // Someone else's letter counts as read once most of it has been on screen for a moment.
  useEffect(() => {
    const node = paperRef.current;
    if (!node || letter.mine || markedRef.current) return;

    let timer: ReturnType<typeof setTimeout> | undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= READ_VISIBLE_RATIO) {
          if (timer === undefined) {
            timer = setTimeout(() => {
              if (markedRef.current) return;
              markedRef.current = true;
              void markPublicLetterReadAction(letter.id);
              observer.disconnect();
            }, READ_DWELL_MS);
          }
        } else if (timer !== undefined) {
          clearTimeout(timer);
          timer = undefined;
        }
      },
      { threshold: [0.2, READ_VISIBLE_RATIO, 1] },
    );

    observer.observe(node);

    return () => {
      if (timer !== undefined) clearTimeout(timer);
      observer.disconnect();
    };
  }, [letter.id, letter.mine]);

  const textStyle = {
    fontFamily: FONT_STACK[style.font].css,
    fontSize: `${SIZE_REM[style.size - 1]}rem`,
  };

  return (
    <li className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <span className="truncate">{letter.authorName}</span>
            {letter.mine ? (
              <span className="shrink-0 rounded-full bg-[#b5f5da]/15 px-2 py-0.5 text-[10px] font-normal text-[#b5f5da]">
                You
              </span>
            ) : null}
          </p>
          <p className="text-[11px] text-white/45">{formatDate(letter.createdAt)}</p>
        </div>
        <span className="h-12 w-10 shrink-0">
          <StampArt stampId={letter.stampId} />
        </span>
      </div>

      {/* The whole letter, on its paper, with the same ruled lines as the writing view. */}
      <div ref={paperRef} className="relative mt-3 overflow-hidden rounded-xl p-4 sm:p-6" style={paperSurfaceStyle(paper)}>
        <PaperBody paper={paper}>
          {style.greeting ? <div>{style.greeting}</div> : null}
          <div style={textStyle}>
            <LetterText raw={text} ink={paper.ink} />
          </div>
          {style.closing ? <div className="text-right">{style.closing}</div> : null}

          {letter.signature ? (
            <div className="flex h-16 items-end justify-end" style={{ fontSize: "28px" }}>
              <SignatureView signature={letter.signature} ink={paper.ink} className="h-full max-w-[60%]" />
            </div>
          ) : null}
        </PaperBody>
      </div>

      {letter.imageData ? (
        // Full image, never cropped. Shown at its natural proportions, up to the card width.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={letter.imageData}
          alt="Drawing in the letter"
          loading="lazy"
          className="mt-3 w-full rounded-xl bg-white object-contain"
        />
      ) : null}
    </li>
  );
}

/** Community-wide letters. Anyone signed in can read them, and members can write one with a signature. */
export function PublicLettersSection({ letters, ownedStamps, profileSignature = null }: PublicLettersSectionProps) {
  const [writing, setWriting] = useState(false);

  return (
    <section className={CARD} aria-labelledby="public-letters-heading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="public-letters-heading" className="flex items-center gap-2 font-serif text-2xl text-white">
            <Globe className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
            Public letters
          </h2>
          <p className="mt-1 text-sm text-white/50">Letters shared with everyone in the community.</p>
        </div>
        {!writing ? (
          <button type="button" onClick={() => setWriting(true)} className={`${BTN_PRIMARY} gap-2`}>
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Write a public letter
          </button>
        ) : null}
      </div>

      {writing ? (
        <div className="mt-6">
          <LetterComposer
            mode="public"
            blocked={false}
            ownedStamps={ownedStamps}
            profileSignature={profileSignature}
            onDone={() => setWriting(false)}
            onCancel={() => setWriting(false)}
          />
        </div>
      ) : null}

      {letters.length === 0 ? (
        <p className="mt-6 text-sm text-white/55">No public letters yet. Be the first to write one.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {letters.map((letter) => (
            <PublicLetterCard key={letter.id} letter={letter} />
          ))}
        </ul>
      )}
    </section>
  );
}