"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { updatePublicLetterAction } from "@/app/community/public-letter/adminLetterActions";
import { SignatureEditor } from "@/components/signature/SignatureEditor";
import { SignatureView } from "@/components/signature/SignatureView";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { PublicLetter } from "@/lib/penpal/publicLetterRepository";
import { MAX_LETTER_LENGTH, STATIONERY, type Stationery } from "@/lib/penpal/slowMailRules";
import type { Signature } from "@/lib/signature/signatureRules";

export interface StampOption {
  readonly id: string;
  readonly label: string;
}

interface AdminLetterEditorProps {
  readonly letter: PublicLetter;
  /** Papers the editor may use. */
  readonly paperOptions: readonly Stationery[];
  /** Stamps to choose from. Only used when the viewer is an admin. */
  readonly stampOptions: readonly StampOption[];
  /** Only admins can change the stamp. Members see the stamp as it is. */
  readonly isAdmin: boolean;
  readonly onClose: () => void;
}

const INPUT =
  "w-full min-w-0 rounded-xl border border-white/15 bg-[#1e1638]/80 px-3 py-2 text-sm text-white focus:border-[#b5f5da]/60 focus:outline-none [color-scheme:dark]";
const LABEL = "text-[11px] uppercase tracking-[0.2em] text-white/50";

/** Popup for changing a posted public letter. Formatting codes stay in the text, so edit the words around them. */
export function AdminLetterEditor({
  letter,
  paperOptions,
  stampOptions,
  isAdmin,
  onClose,
}: AdminLetterEditorProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [body, setBody] = useState(letter.body);
  const [stationery, setStationery] = useState<Stationery>(letter.stationery);
  const [stampId, setStampId] = useState(letter.stampId);
  const [signature, setSignature] = useState<Signature | null>(letter.signature);
  const [editingSignature, setEditingSignature] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(event: KeyboardEvent): void {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  // Keep the letter's current paper selectable, even if the editor's list doesn't include it.
  const papers = paperOptions.includes(letter.stationery) ? paperOptions : [letter.stationery, ...paperOptions];

  // Stamps are admin-only. The current stamp is always listed so the admin can see what is set.
  const stamps = !isAdmin
    ? []
    : stampOptions.some((option) => option.id === letter.stampId)
      ? stampOptions
      : [{ id: letter.stampId, label: "Current stamp" }, ...stampOptions];

  const tooLong = body.length > MAX_LETTER_LENGTH;
  const empty = body.trim().length === 0;
  const canSave = !pending && !tooLong && !empty;

  function save(): void {
    setMessage(null);
    start(async () => {
      const result = await updatePublicLetterAction({
        letterId: letter.id,
        body,
        stationery,
        stamp: stampId,
        signature,
      });

      if (result.status === "ok") {
        router.refresh();
        onClose();
      } else {
        setMessage({ tone: "error", text: result.message });
      }
    });
  }

  if (!mounted) return null;

  return createPortal(
    <div className="dark fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6" role="presentation">
      <button
        type="button"
        aria-label="Close editor"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-[#140f2a]/75 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="letter-editor-title"
        className="relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#241a40] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Public letter</p>
            <h2 id="letter-editor-title" className="mt-1 font-serif text-2xl text-white">
              {letter.mine ? "Edit your letter" : `Edit letter by ${letter.authorName}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 [scrollbar-width:thin]">
          <div>
            <label htmlFor="letter-editor-body" className={LABEL}>
              Letter text
            </label>
            <textarea
              id="letter-editor-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={10}
              className={`${INPUT} mt-2 resize-y font-mono text-xs leading-relaxed`}
            />
            <p className={`mt-2 text-[11px] ${tooLong ? "text-rose-300" : "text-white/40"}`}>
              {body.length} of {MAX_LETTER_LENGTH} characters, including formatting codes. Codes such as [[style:...]]
              and {"{b}"} must stay in place for the letter to display correctly.
            </p>
          </div>

          <div className={`grid gap-4 ${isAdmin ? "sm:grid-cols-2" : ""}`}>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>Paper</span>
              <select
                value={stationery}
                onChange={(event) => setStationery(event.target.value as Stationery)}
                className={INPUT}
              >
                {papers.map((id) => (
                  <option key={id} value={id}>
                    {STATIONERY[id].label}
                  </option>
                ))}
              </select>
            </label>

            {isAdmin ? (
              <label className="flex flex-col gap-1.5">
                <span className={LABEL}>Stamp (admin only)</span>
                <select value={stampId} onChange={(event) => setStampId(event.target.value)} className={INPUT}>
                  {stamps.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <div>
            <p className={LABEL}>Signature</p>
            <div className="mt-2 flex h-16 items-center justify-center overflow-hidden rounded-xl bg-[#fff8ef] px-4">
              {signature ? (
                <div className="flex h-12 w-full items-center justify-center" style={{ fontSize: "26px" }}>
                  <SignatureView signature={signature} ink="#3b1f3a" className="h-full max-w-full" />
                </div>
              ) : (
                <span className="text-xs text-[#3b1f3a]/55">No signature on this letter</span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setEditingSignature((value) => !value)} className={BTN_SECONDARY}>
                {editingSignature ? "Hide signature editor" : "Change signature"}
              </button>
              {signature ? (
                <button type="button" onClick={() => setSignature(null)} className={BTN_SECONDARY}>
                  Remove signature
                </button>
              ) : null}
            </div>
            {editingSignature ? (
              <div className="mt-4">
                <SignatureEditor
                  saveLabel="Use this signature"
                  onSave={(next) => {
                    setSignature(next);
                    setEditingSignature(false);
                  }}
                  onCancel={() => setEditingSignature(false)}
                />
              </div>
            ) : null}
          </div>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-4">
          <p role="status" className={`text-sm ${message?.tone === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
            {message?.text ?? ""}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="button" onClick={save} disabled={!canSave} className={BTN_PRIMARY}>
              {pending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}