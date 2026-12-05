"use client";

import { Globe, PenLine } from "lucide-react";
import { useState } from "react";
import { markPublicLetterReadAction } from "@/app/community/pen-pal/mailActions";
import { LetterComposer } from "@/components/penpal/LetterComposer";
import { StampArt } from "@/components/stamps/StampArt";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";
import type { PublicLetter } from "@/lib/penpal/publicLetterRepository";
import { STATIONERY } from "@/lib/penpal/slowMailRules";
import type { Stationery } from "@/lib/penpal/slowMailRules";
import { LetterText } from "@/components/penpal/LetterText";

interface PublicLettersSectionProps {
  readonly letters: readonly PublicLetter[];
  readonly ownedStamps: readonly string[];
}

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short" });
}

function PublicLetterCard({ letter }: { readonly letter: PublicLetter }) {
  const [open, setOpen] = useState(false);
  const paper = STATIONERY[letter.stationery];

  function toggle(): void {
    const next = !open;
    setOpen(next);
    // Opening someone else's letter counts as reading it, which feeds the Wanderer stamp.
    if (next && !letter.mine) void markPublicLetterReadAction(letter.id);
  }

  return (
    <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <span className="truncate">{letter.authorName}</span>
            {letter.mine ? (
              <span className="rounded-full bg-[#b5f5da]/15 px-2 py-0.5 text-[10px] font-normal text-[#b5f5da]">You</span>
            ) : null}
          </p>
          <p className="text-[11px] text-white/45">{formatDate(letter.createdAt)}</p>
        </div>
        <span className="h-12 w-10 shrink-0">
          <StampArt stampId={letter.stampId} />
        </span>
      </div>

      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="mt-3 w-full rounded-xl p-4 text-left font-serif text-sm leading-7 transition hover:brightness-95"
        style={{ backgroundColor: paper.paper, color: paper.ink }}
      >
        <LetterText
          raw={letter.body || ""}
          ink={paper.ink}
          className={open ? "" : "line-clamp-3"}
        />
      </button>

      {open && letter.imageData ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={letter.imageData}
          alt="Drawing in the letter"
          loading="lazy"
          className="mt-3 max-h-80 w-full rounded-xl bg-white object-contain"
        />
      ) : null}
      {!open && letter.imageData ? (
        <p className="mt-2 text-xs text-white/50">Includes a drawing. Open to see it.</p>
      ) : null}
    </li>
  );
}

/** Community-wide letters. Anyone signed in can read them, and members can write one. */
export function PublicLettersSection({ letters, ownedStamps }: PublicLettersSectionProps) {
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