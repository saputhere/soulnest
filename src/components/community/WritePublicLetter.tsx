"use client";

import { PenLine } from "lucide-react";
import { useState } from "react";
import { LetterComposer } from "@/components/penpal/LetterComposer";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";
import type { Stationery } from "@/lib/penpal/slowMailRules";
import type { Signature } from "@/lib/signature/signatureRules";

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-4 shadow-xl backdrop-blur sm:p-6";

interface WritePublicLetterProps {
  readonly ownedStamps: readonly string[];
  readonly customStamps: readonly { readonly id: string; readonly label: string }[];
  /** Every paper the viewer may use. Admins receive all papers. */
  readonly ownedPapers: readonly Stationery[];
  readonly profileSignature: Signature | null;
}

/** Opens the letter studio for a public letter. The finished letter appears in the feed. */
export function WritePublicLetter({ ownedStamps, customStamps, ownedPapers, profileSignature }: WritePublicLetterProps) {
  const [writing, setWriting] = useState(false);

  if (!writing) {
    return (
      <div className={`${PANEL} flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <p className="font-serif text-xl text-white">Write a public letter</p>
          <p className="mt-1 text-sm text-white/50">Share a letter on paper with the whole community.</p>
        </div>
        <button type="button" onClick={() => setWriting(true)} className={`${BTN_PRIMARY} gap-2`}>
          <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
          Write a public letter
        </button>
      </div>
    );
  }

  return (
    <section className={PANEL} aria-labelledby="write-public-heading">
      <h2 id="write-public-heading" className="font-serif text-xl text-white">
        Write a public letter
      </h2>
      <div className="mt-6">
        <LetterComposer
          mode="public"
          blocked={false}
          ownedStamps={ownedStamps}
          customStamps={customStamps}
          ownedPapers={ownedPapers}
          profileSignature={profileSignature}
          onDone={() => setWriting(false)}
          onCancel={() => setWriting(false)}
        />
      </div>
    </section>
  );
}