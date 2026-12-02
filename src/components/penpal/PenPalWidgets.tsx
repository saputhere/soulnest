"use client";

import { Check, Clock, Mail, MapPin, Phone, UserMinus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  removePenPalAction,
  respondPenPalRequestAction,
  sendPenPalRequestAction,
  setPenPalSharingAction,
  type PenPalResult,
} from "@/app/community/penpal/actions";
import type { PenState } from "@/lib/penpal/penPalContactsRepository";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<PenPalResult | null>(null);

  function run(action: () => Promise<PenPalResult>): void {
    start(async () => {
      setResult(await action());
      router.refresh();
    });
  }

  return { pending, result, run };
}

function Feedback({ result }: { readonly result: PenPalResult | null }) {
  if (!result) return null;
  return (
    <p role="status" className={`text-xs ${result.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
      {result.message}
    </p>
  );
}

const PRIMARY =
  "inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] px-3.5 py-1.5 text-xs font-semibold text-[#2a1f4a] shadow transition hover:-translate-y-0.5 disabled:opacity-50";
const GHOST =
  "inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white/80 transition hover:bg-white/10 disabled:opacity-50";

/** Add as pen pal, pending, respond, or connected. Changes to the right label after each action. */
export function PenPalActionButton({ targetId, state }: { readonly targetId: string; readonly state: PenState }) {
  const { pending, result, run } = useRun();

  if (state === "connected") {
    return (
      <Link href="/community/pen-pal" className={GHOST}>
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Pen pal
      </Link>
    );
  }

  if (state === "incoming") {
    return (
      <Link href="/community/pen-pal" className={PRIMARY}>
        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
        Respond to request
      </Link>
    );
  }

  if (state === "requested") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3.5 py-1.5 text-xs text-white/60">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Pen pal requested
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button type="button" disabled={pending} onClick={() => run(() => sendPenPalRequestAction(targetId))} className={PRIMARY}>
        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
        {pending ? "Sending..." : "Add as pen pal"}
      </button>
      <Feedback result={result} />
    </div>
  );
}

export function RequestResponse({ requestId }: { readonly requestId: string }) {
  const { pending, result, run } = useRun();

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => respondPenPalRequestAction(requestId, true))}
          className={PRIMARY}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Accept
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => respondPenPalRequestAction(requestId, false))}
          className={GHOST}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Decline
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}

function SharePill({
  label,
  icon: Icon,
  on,
  disabled,
  onToggle,
}: {
  readonly label: string;
  readonly icon: typeof Phone;
  readonly on: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onToggle}
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition disabled:opacity-50 ${
        on ? "border-[#b5f5da]/50 bg-[#b5f5da]/10 text-white" : "border-white/15 text-white/60 hover:bg-white/10"
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
      <span className={`h-2 w-2 rounded-full ${on ? "bg-[#b5f5da]" : "bg-white/25"}`} aria-hidden="true" />
    </button>
  );
}

export function ContactSharing({
  friendId,
  sharePhone,
  shareAddress,
}: {
  readonly friendId: string;
  readonly sharePhone: boolean;
  readonly shareAddress: boolean;
}) {
  const { pending, result, run } = useRun();

  return (
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-[0.18em] text-white/45">What you share with them</p>
      <div className="flex flex-wrap gap-2">
        <SharePill
          label="Phone"
          icon={Phone}
          on={sharePhone}
          disabled={pending}
          onToggle={() => run(() => setPenPalSharingAction(friendId, !sharePhone, shareAddress))}
        />
        <SharePill
          label="Address"
          icon={MapPin}
          on={shareAddress}
          disabled={pending}
          onToggle={() => run(() => setPenPalSharingAction(friendId, sharePhone, !shareAddress))}
        />
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Remove this pen pal? You'll both need to send a new request to reconnect.")) {
              run(() => removePenPalAction(friendId));
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-white/50 transition hover:text-rose-300 disabled:opacity-50"
        >
          <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
          Remove
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}