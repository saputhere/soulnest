"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { markPublicLetterReadAction } from "@/app/community/pen-pal/mailActions";
import { deletePublicLetterAction } from "@/app/community/public-letter/adminLetterActions";
import { AdminLetterEditor, type StampOption } from "@/components/community/AdminLetterEditor";
import { LetterText } from "@/components/penpal/LetterText";
import { PaperBody, paperSurfaceStyle } from "@/components/penpal/letter/PaperSurface";
import { SignatureView } from "@/components/signature/SignatureView";
import { StampPreview } from "@/components/stamps/StampPreview";
import { Avatar } from "@/components/ui/Avatar";
import { FONT_STACK, SIZE_REM, splitLetter } from "@/lib/penpal/letterMarkup";
import type { PublicLetter } from "@/lib/penpal/publicLetterRepository";
import { STATIONERY, type Stationery } from "@/lib/penpal/slowMailRules";
import { avatarGradient } from "./CommentSection";

/** How much of a letter must be on screen, and for how long, before it counts as read. */
const READ_VISIBLE_RATIO = 0.6;
const READ_DWELL_MS = 1500;

const SMALL_BUTTON =
  "inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-40";

function formatStamp(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Colombo",
  });
}

interface PublicLetterPostProps {
  readonly letter: PublicLetter;
  /** The viewer is an admin. Admins can delete letters and don't see edited times. */
  readonly isAdmin?: boolean;
  /** The viewer may edit this letter's text, paper, and signature. The server checks this again on save. */
  readonly canEdit?: boolean;
  readonly paperOptions?: readonly Stationery[];
  /** Stamps for the admin's stamp picker in the editor. */
  readonly stampOptions?: readonly StampOption[];
}

/** A public letter shown as a post in the community feed. The whole letter is on its paper. */
export function PublicLetterPost({
  letter,
  isAdmin = false,
  canEdit = false,
  paperOptions = [],
  stampOptions = [],
}: PublicLetterPostProps) {
  const router = useRouter();
  const paper = STATIONERY[letter.stationery];
  const { style, text } = splitLetter(letter.body);
  const paperRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef(false);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleting, start] = useTransition();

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

  function remove(): void {
    if (!window.confirm("Delete this public letter? This can't be undone.")) return;
    setNotice(null);
    start(async () => {
      const result = await deletePublicLetterAction(letter.id);
      if (result.status === "ok") {
        router.refresh();
      } else {
        setNotice(result.message);
      }
    });
  }

  const showEdited = letter.editedAt !== null && !isAdmin;
  const textStyle = {
    fontFamily: FONT_STACK[style.font].css,
    fontSize: `${SIZE_REM[style.size - 1]}rem`,
  };

  return (
    <article className="flex flex-col rounded-3xl border border-white/10 bg-[#2a2050]/70 p-4 shadow-xl backdrop-blur sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar
          name={letter.authorName}
          imageData={letter.authorAvatar}
          gradient={avatarGradient(letter.authorName)}
        />

        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-tight text-white">
            <span className="truncate">{letter.authorName}</span>
            {letter.mine ? (
              <span className="shrink-0 rounded-full bg-[#b5f5da]/15 px-2 py-0.5 text-[10px] font-normal text-[#b5f5da]">
                You
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-[11px] text-white/45">
            Public letter · {formatStamp(letter.createdAt)}
            {showEdited ? ` · edited ${formatStamp(letter.editedAt ?? letter.createdAt)}` : ""}
          </p>
        </div>
      </header>

      <div ref={paperRef} className="relative mt-4 overflow-hidden rounded-2xl p-4 sm:p-6" style={paperSurfaceStyle(paper)}>
        {/* The stamp sits inside the paper's top-right corner. The letter text keeps clear of it. */}
        <div className="absolute right-3 top-3 z-10 h-16 w-12 sm:right-4 sm:top-4 sm:h-20 sm:w-14">
          <StampPreview stampId={letter.stampId} className="rounded-md" />
        </div>

        <PaperBody paper={paper}>
          <div className="pr-14 sm:pr-16">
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
          </div>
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

      {canEdit || isAdmin ? (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
          {canEdit ? (
            <button type="button" onClick={() => setEditing(true)} disabled={deleting} className={SMALL_BUTTON}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
          ) : null}
          {isAdmin ? (
            <button type="button" onClick={remove} disabled={deleting} className={SMALL_BUTTON}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {deleting ? "Deleting..." : "Delete"}
            </button>
          ) : null}
        </div>
      ) : null}

      {notice ? (
        <p role="status" className="mt-2 text-xs text-rose-300">
          {notice}
        </p>
      ) : null}

      {editing ? (
        <AdminLetterEditor
          letter={letter}
          paperOptions={paperOptions}
          stampOptions={stampOptions}
          isAdmin={isAdmin}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </article>
  );
}