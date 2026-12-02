"use client";

import { Check, Mail, MapPin, Phone, UserMinus, X } from "lucide-react";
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
import { BTN_PRIMARY, BTN_SECONDARY, BTN_STATUS } from "@/components/ui/buttonStyles";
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

/** One button for every pen pal state: Pen pal, Pending, Respond, or Connected. */
export function PenPalActionButton({ targetId, state }: { readonly targetId: string; readonly state: PenState }) {
  const { pending, result, run } = useRun();

  if (state === "connected") {
    return (
      <Link href="/community/pen-pal" className={BTN_STATUS}>
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Connected
      </Link>
    );
  }

  if (state === "incoming") {
    return (
      <Link href="/community/pen-pal" className={BTN_PRIMARY}>
        Respond
      </Link>
    );
  }

  if (state === "requested") {
    return <span className={BTN_STATUS}>Pending</span>;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" disabled={pending} onClick={() => run(() => sendPenPalRequestAction(targetId))} className={BTN_PRIMARY}>
        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
        {pending ? "Sending..." : "Pen pal"}
      </button>
      <Feedback result={result} />
    </div>
  );
}

/** Accept and Decline, both at the standard height. */
export function RequestResponse({ requestId }: { readonly requestId: string }) {
  const { pending, result, run } = useRun();

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => respondPenPalRequestAction(requestId, true))}
          className={BTN_PRIMARY}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Accept
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => respondPenPalRequestAction(requestId, false))}
          className={BTN_SECONDARY}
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
      className={`${on ? BTN_PRIMARY : BTN_SECONDARY}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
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
          className={BTN_SECONDARY}
        >
          <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
          Remove
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}