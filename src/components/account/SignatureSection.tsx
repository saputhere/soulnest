"use client";

import { PenLine, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { removeProfileSignatureAction, saveProfileSignatureAction } from "@/app/account/signatureActions";
import { SignatureEditor } from "@/components/signature/SignatureEditor";
import { SignatureView } from "@/components/signature/SignatureView";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { Signature } from "@/lib/signature/signatureRules";

interface SignatureSectionProps {
  readonly current: Signature | null;
}

/** Your saved signature. It's used on your letters unless you choose a different one for a letter. */
export function SignatureSection({ current }: SignatureSectionProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save(signature: Signature): void {
    start(async () => {
      const result = await saveProfileSignatureAction(signature);
      setMessage(result.message);
      if (result.status === "ok") {
        setEditing(false);
        router.refresh();
      }
    });
  }

  function remove(): void {
    start(async () => {
      const result = await removeProfileSignatureAction();
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex min-h-[120px] items-center justify-center rounded-2xl bg-[#fff8ef] px-6 py-5">
        {current ? (
          <div className="h-20 w-full max-w-xs" style={{ fontSize: "34px" }}>
            <SignatureView signature={current} ink="#3b1f3a" className="h-full w-full" />
          </div>
        ) : (
          <p className="text-sm text-[#3b1f3a]/55">No signature saved yet.</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setEditing((value) => !value)} className={BTN_PRIMARY}>
          <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
          {current ? "Change signature" : "Create signature"}
        </button>
        {current ? (
          <button type="button" onClick={remove} disabled={pending} className={BTN_SECONDARY}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        ) : null}
      </div>

      {editing ? (
        <SignatureEditor
          saveLabel="Save my signature"
          onSave={save}
          onCancel={() => setEditing(false)}
          busy={pending}
        />
      ) : null}

      {message ? (
        <p role="status" className="text-xs text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}