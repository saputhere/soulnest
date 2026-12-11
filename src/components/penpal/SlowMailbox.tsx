"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock, Feather, Mail, MailOpen, Reply, X } from "lucide-react";
import { useEffect, useState } from "react";
import { openLetterAction } from "@/app/community/pen-pal/mailActions";
import { LetterComposer } from "@/components/penpal/LetterComposer";
import { LetterReader } from "@/components/penpal/letter/LetterReader";
import { StampPreview } from "@/components/stamps/StampPreview";
import { BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { TransitQuote } from "@/lib/penpal/deliveryZones";
import { splitLetter } from "@/lib/penpal/letterMarkup";
import { arrivalLabel, MAX_LETTERS_IN_TRANSIT, type Letter, type Stationery } from "@/lib/penpal/slowMailRules";
import type { Signature } from "@/lib/signature/signatureRules";

interface SlowMailboxProps {
  readonly partnerId: string;
  readonly partnerName: string;
  /** Received and sent letters together, newest first. */
  readonly letters: readonly Letter[];
  readonly ownedStamps: readonly string[];
  /** Uploaded stamps this viewer may use. */
  readonly customStamps?: readonly { readonly id: string; readonly label: string }[];
  readonly ownedPapers: readonly Stationery[];
  readonly transit: TransitQuote;
  readonly profileSignature: Signature | null;
  readonly isAdmin: boolean;
}

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur";

/** A short plain-text preview of a letter, with the formatting markup removed. */
function previewOf(letter: Letter): string {
  if (!letter.body) return "";
  const text = splitLetter(letter.body)
    .text.replace(/\{a:[lcr]\}/g, "")
    .replace(/\{\/?[a-z](?::[^{}]*)?\}/g, "")
    .replace(/\\([\\{])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 90 ? `${text.slice(0, 90)}...` : text;
}

function scrollToComposer(): void {
  requestAnimationFrame(() => {
    document.getElementById("compose")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function LetterRow({
  letter,
  partnerName,
  onOpen,
  onReply,
}: {
  readonly letter: Letter;
  readonly partnerName: string;
  readonly onOpen: (letter: Letter) => void;
  readonly onReply: (letter: Letter) => void;
}) {
  const onTheWay = letter.mine && !letter.delivered;
  const isUnread = !letter.mine && letter.readAt === null;
  const label = letter.mine ? `You wrote to ${partnerName}` : `From ${partnerName}`;
  const when = arrivalLabel(letter.mine ? letter.sentAt : letter.deliverAt);

  const icon = onTheWay ? (
    <Clock className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
  ) : isUnread ? (
    <Mail className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
  ) : (
    <MailOpen className="h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
  );

  const badge = onTheWay ? (
    <span className="shrink-0 rounded-full bg-[#ffd29a]/20 px-2 py-0.5 text-[10px] font-semibold text-[#ffe6bd]">
      On its way
    </span>
  ) : isUnread ? (
    <span className="shrink-0 rounded-full bg-[#ffb8d6] px-2 py-0.5 text-[10px] font-semibold text-[#2a1f4a]">
      New
    </span>
  ) : null;

  return (
    <li className="rounded-2xl border border-white/10 bg-white/[0.03]">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="block h-11 w-9 shrink-0">
          <StampPreview stampId={letter.stampId} className="rounded" />
        </span>

        <button
          type="button"
          onClick={() => onOpen(letter)}
          disabled={onTheWay}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg text-left transition hover:opacity-90 disabled:cursor-default disabled:hover:opacity-100"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {icon}
            <span className="min-w-0">
              <span className="block truncate text-sm text-white/90">{label}</span>
              <span className="block text-[11px] text-white/45">{onTheWay ? `Arrives ${when}` : when}</span>
            </span>
          </span>
          {badge}
        </button>
      </div>

      {!letter.mine ? (
        <div className="flex justify-end border-t border-white/5 px-3 py-1.5">
          <button
            type="button"
            onClick={() => onReply(letter)}
            className="inline-flex items-center gap-1.5 text-xs text-[#b5f5da] hover:underline"
          >
            <Reply className="h-3 w-3" aria-hidden="true" />
            Reply
          </button>
        </div>
      ) : null}
    </li>
  );
}

/** The letter studio, with a letter reader and a list of letters in the side panel. */
export function SlowMailbox({
  partnerId,
  partnerName,
  letters: initial,
  ownedStamps,
  customStamps = [],
  ownedPapers,
  transit,
  profileSignature,
  isAdmin,
}: SlowMailboxProps) {
  const [letters, setLetters] = useState(initial);
  const [reader, setReader] = useState<Letter | null>(null);
  const [replyTarget, setReplyTarget] = useState<Letter | null>(null);
  const [sentNotice, setSentNotice] = useState(false);

  // Keep the list in step with the server after a refresh, such as once a reply has been sent.
  useEffect(() => {
    setLetters(initial);
  }, [initial]);

  // A link such as ?reply=<id> opens the writing window ready to reply to that letter.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("reply");
    if (!id) return;
    const target = initial.find((letter) => letter.id === id && !letter.mine && letter.delivered);
    if (!target) return;
    setReplyTarget(target);
    scrollToComposer();
    // Runs once when the page opens. Later changes come from the buttons below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function markOpened(id: string): void {
    setLetters((current) =>
      current.map((letter) => (letter.id === id ? { ...letter, readAt: new Date().toISOString() } : letter)),
    );
  }

  function openReader(letter: Letter): void {
    setReader(letter);
    if (!letter.mine && letter.readAt === null) {
      void openLetterAction(letter.id);
      markOpened(letter.id);
    }
  }

  function startReply(letter: Letter): void {
    setReader(null);
    setSentNotice(false);
    setReplyTarget(letter);
    window.history.replaceState(null, "", `${window.location.pathname}?reply=${letter.id}`);
    scrollToComposer();
  }

  function cancelReply(): void {
    setReplyTarget(null);
    window.history.replaceState(null, "", window.location.pathname);
  }

  function handleSent(): void {
    setReplyTarget(null);
    window.history.replaceState(null, "", window.location.pathname);
    setSentNotice(true);
  }

  const inTransit = letters.filter((letter) => letter.mine && !letter.delivered);
  const nextArrival = [...inTransit].sort((a, b) => a.deliverAt.localeCompare(b.deliverAt))[0];
  const replyPreview = replyTarget ? previewOf(replyTarget) : "";

  const history = (
    <aside className={`${PANEL} xl:max-h-[calc(100dvh-8rem)] xl:overflow-hidden`} aria-labelledby="mailbox-heading">
      <h2 id="mailbox-heading" className="flex items-center gap-2 font-serif text-xl text-white">
        <Feather className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
        Letters
      </h2>

      {inTransit.length > 0 && nextArrival ? (
        <p role="status" className="mt-3 rounded-2xl bg-[#ffd29a]/10 px-3 py-2 text-xs text-[#ffe6bd]">
          {inTransit.length} on the way. Next arrives {arrivalLabel(nextArrival.deliverAt)}.
        </p>
      ) : null}

      {letters.length === 0 ? (
        <p className="mt-4 text-sm text-white/55">No letters yet.</p>
      ) : (
        <ul className="mt-4 space-y-2.5 xl:max-h-[calc(100dvh-16rem)] xl:overflow-y-auto xl:pr-1 [scrollbar-width:thin]">
          {letters.map((letter) => (
            <LetterRow
              key={letter.id}
              letter={letter}
              partnerName={partnerName}
              onOpen={openReader}
              onReply={startReply}
            />
          ))}
        </ul>
      )}
    </aside>
  );

  return (
    <>
      <div className="space-y-5">
        <AnimatePresence>
          {sentNotice ? (
            <motion.div
              key="sent-notice"
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-start justify-between gap-3 rounded-2xl border border-[#b5f5da]/30 bg-[#b5f5da]/10 px-4 py-3 text-sm text-[#d9fbef]"
            >
              <span>Reply sent. It&apos;s on its way, and it will show under Letters with its arrival time.</span>
              <button
                type="button"
                onClick={() => setSentNotice(false)}
                aria-label="Dismiss"
                className="shrink-0 rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div id="compose" className="scroll-mt-6">
          {replyTarget ? (
            <div
              role="status"
              className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-[#b5f5da]/30 bg-[#b5f5da]/10 p-4"
            >
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#b5f5da]/80">Replying to {partnerName}</p>
                {replyPreview ? (
                  <p className="mt-1 font-serif text-sm italic text-white/75">&ldquo;{replyPreview}&rdquo;</p>
                ) : null}
              </div>
              <button type="button" onClick={cancelReply} className={BTN_SECONDARY}>
                Cancel reply
              </button>
            </div>
          ) : null}

          <LetterComposer
            mode="private"
            partnerId={partnerId}
            partnerName={partnerName}
            blocked={!isAdmin && inTransit.length >= MAX_LETTERS_IN_TRANSIT}
            ownedStamps={ownedStamps}
            customStamps={customStamps}
            ownedPapers={ownedPapers}
            history={history}
            transit={transit}
            profileSignature={profileSignature}
            onDone={handleSent}
            isAdmin={isAdmin}
          />
        </div>
      </div>

      <LetterReader
        letter={reader}
        partnerName={partnerName}
        onClose={() => setReader(null)}
        onReply={reader ? () => startReply(reader) : undefined}
      />
    </>
  );
}