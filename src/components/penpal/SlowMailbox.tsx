"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock, Feather, Mail, MailOpen, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { openLetterAction, sendLetterAction, type MailResult } from "@/app/community/pen-pal/mailActions";
import { ImagePicker } from "@/components/social/ImagePicker";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";
import {
  arrivalLabel,
  DELIVERY_DELAY_HOURS,
  MAX_LETTER_LENGTH,
  STATIONERY,
  STATIONERY_IDS,
  type Letter,
  type Stationery,
} from "@/lib/penpal/slowMailRules";

interface SlowMailboxProps {
  readonly partnerId: string;
  readonly partnerName: string;
  readonly letters: readonly Letter[];
}

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur sm:p-7";

function ruledPaper(rule: string): React.CSSProperties {
  return {
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent 31px, ${rule} 31px, ${rule} 32px)`,
  };
}

/** A letter that has arrived. It opens with a short unfold animation. */
function LetterItem({ letter, partnerName, onOpened }: { letter: Letter; partnerName: string; onOpened: (id: string) => void }) {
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
            {letter.mine ? "Your letter is on its way" : `A letter from ${partnerName} is on its way`}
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
          {isUnread ? (
            <Mail className="h-5 w-5 text-[#ffd29a]" aria-hidden="true" />
          ) : (
            <MailOpen className="h-5 w-5 text-white/50" aria-hidden="true" />
          )}
          <span className="text-sm text-white/85">
            {letter.mine ? "You wrote" : `From ${partnerName}`} · {arrivalLabel(letter.mine ? letter.sentAt : letter.deliverAt)}
          </span>
        </span>
        {isUnread ? <span className="rounded-full bg-[#ffb8d6] px-2 py-0.5 text-[10px] font-semibold text-[#2a1f4a]">New</span> : null}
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
              <motion.div
                initial={{ rotateX: -20, y: 12 }}
                animate={{ rotateX: 0, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                style={{ backgroundColor: paper.paper, color: paper.ink, ...ruledPaper(paper.rule), transformOrigin: "top" }}
                className="rounded-2xl p-6 font-serif text-base leading-8 shadow-inner sm:p-8"
              >
                {letter.imageData ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={letter.imageData} alt="Photo in the letter" loading="lazy" className="mb-4 max-h-72 rounded-xl bg-white object-contain" />
                ) : null}
                {letter.body ? <p className="whitespace-pre-line break-words">{letter.body}</p> : null}
              </motion.div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

function Composer({ partnerId, partnerName, blocked }: { partnerId: string; partnerName: string; blocked: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [stationery, setStationery] = useState<Stationery>("cream");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<MailResult | null>(null);

  const paper = STATIONERY[stationery];
  const canSend = !blocked && !sending && (body.trim().length > 0 || image !== null);

  async function send(): Promise<void> {
    setSending(true);
    setNote(null);
    const result = await sendLetterAction({ partnerId, body, imageData: image, stationery });
    setNote(result);
    if (result.status === "ok") {
      setBody("");
      setImage(null);
      router.refresh();
    }
    setSending(false);
  }

  return (
    <section className={CARD} aria-labelledby="compose-heading">
      <h2 id="compose-heading" className="font-serif text-2xl text-white">
        Write to {partnerName}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-white/55">
        Letters take {DELIVERY_DELAY_HOURS} hours to arrive. You can write again once yours has arrived.
      </p>

      {blocked ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-white/[0.05] px-4 py-3 text-sm text-[#ffe6bd]">
          <Clock className="h-4 w-4" aria-hidden="true" />
          Your last letter is still on its way.
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Choose stationery">
            {STATIONERY_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={stationery === id}
                aria-label={`${STATIONERY[id].label} paper`}
                onClick={() => setStationery(id)}
                className={`h-9 w-9 rounded-full border-2 transition hover:scale-110 ${stationery === id ? "border-white scale-110" : "border-white/20"}`}
                style={{ backgroundColor: STATIONERY[id].paper }}
              />
            ))}
          </div>

          <div className="mt-4 rounded-2xl p-5" style={{ backgroundColor: paper.paper, color: paper.ink, ...ruledPaper(paper.rule) }}>
            <label className="sr-only" htmlFor="letter-body">Your letter</label>
            <textarea
              id="letter-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={MAX_LETTER_LENGTH}
              rows={6}
              placeholder="Dear friend..."
              className="w-full resize-none bg-transparent font-serif text-base leading-8 placeholder:opacity-50 focus:outline-none"
              style={{ color: paper.ink }}
            />
            <p className="mt-2 text-right text-xs opacity-60">{MAX_LETTER_LENGTH - body.length} left</p>
          </div>

          <div className="mt-4">
            <ImagePicker value={image} onChange={setImage} compact />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <p role="status" className={`text-sm ${note?.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
              {note?.message}
            </p>
            <button type="button" onClick={send} disabled={!canSend} className={`${BTN_PRIMARY} gap-2`}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {sending ? "Sending..." : "Send letter"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** Slow letter exchange: sealed letters arrive after a delay, and one letter is on its way at a time. */
export function SlowMailbox({ partnerId, partnerName, letters: initial }: SlowMailboxProps) {
  const [letters, setLetters] = useState(initial);
  const hasOutgoingInTransit = letters.some((letter) => letter.mine && !letter.delivered);

  function markOpened(id: string): void {
    setLetters((current) =>
      current.map((letter) => (letter.id === id ? { ...letter, readAt: new Date().toISOString() } : letter)),
    );
  }

  return (
    <div className="space-y-6">
      <Composer partnerId={partnerId} partnerName={partnerName} blocked={hasOutgoingInTransit} />

      <section className={CARD} aria-labelledby="mailbox-heading">
        <h2 id="mailbox-heading" className="flex items-center gap-2 font-serif text-2xl text-white">
          <Feather className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Letters
        </h2>
        <p className="mt-1 text-sm text-white/50">Sealed letters open when you choose. Unread letters are marked New.</p>

        {letters.length === 0 ? (
          <p className="mt-6 text-sm text-white/55">No letters yet. Your first letter will arrive in {DELIVERY_DELAY_HOURS} hours.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {letters.map((letter) => (
              <LetterItem key={letter.id} letter={letter} partnerName={partnerName} onOpened={markOpened} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}