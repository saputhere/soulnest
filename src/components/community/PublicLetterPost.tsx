"use client";

import { useEffect, useRef } from "react";
import { markPublicLetterReadAction } from "@/app/community/pen-pal/mailActions";
import { LetterText } from "@/components/penpal/LetterText";
import { PaperBody, paperSurfaceStyle } from "@/components/penpal/letter/PaperSurface";
import { SignatureView } from "@/components/signature/SignatureView";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import { FONT_STACK, SIZE_REM, splitLetter } from "@/lib/penpal/letterMarkup";
import type { PublicLetter } from "@/lib/penpal/publicLetterRepository";
import { STATIONERY } from "@/lib/penpal/slowMailRules";
import { avatarGradient } from "./CommentSection";

/** How much of a letter must be on screen, and for how long, before it counts as read. */
const READ_VISIBLE_RATIO = 0.6;
const READ_DWELL_MS = 1500;

interface PublicLetterPostProps {
  readonly letter: PublicLetter;
}

/** A public letter shown as a post in the community feed. The whole letter is on its paper. */
export function PublicLetterPost({ letter }: PublicLetterPostProps) {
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

  const date = new Date(letter.createdAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Colombo",
  });

  const textStyle = {
    fontFamily: FONT_STACK[style.font].css,
    fontSize: `${SIZE_REM[style.size - 1]}rem`,
  };

  return (
    <article className="flex flex-col rounded-3xl border border-white/10 bg-[#2a2050]/70 p-4 shadow-xl backdrop-blur sm:p-5">
      <header className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-semibold text-[#2a1f4a] ${avatarGradient(letter.authorName)}`}
          aria-hidden="true"
        >
          {letter.authorName.charAt(0).toUpperCase()}
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-tight text-white">
            <span className="truncate">{letter.authorName}</span>
            {letter.mine ? (
              <span className="shrink-0 rounded-full bg-[#b5f5da]/15 px-2 py-0.5 text-[10px] font-normal text-[#b5f5da]">
                You
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-[11px] text-white/45">Public letter · {date}</p>
        </div>

        <span className="h-12 w-10 shrink-0">
          <StampDisplay stampId={letter.stampId} />
        </span>
      </header>

      <div ref={paperRef} className="relative mt-4 overflow-hidden rounded-2xl p-4 sm:p-6" style={paperSurfaceStyle(paper)}>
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
    </article>
  );
}