"use client";

import { Bell, Check, Mail, MessageCircle, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { markNotificationsSeenAction } from "@/app/community/notifications/actions";
import { respondPenPalRequestAction } from "@/app/community/penpal/actions";
import { respondToRequestAction } from "@/app/community/social/actions";
import type { NotificationSummary } from "@/lib/social/notificationRepository";

const OK =
  "inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] px-3 py-1 text-xs font-semibold text-[#2a1f4a] disabled:opacity-50";
const NO =
  "inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs text-white/75 hover:bg-white/10 disabled:opacity-50";

function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">{title}</p>
      {children}
    </div>
  );
}

export function NotificationBell({ summary }: { readonly summary: NotificationSummary }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);

  const unreadTotal = seen ? 0 : summary.unread.reduce((sum, thread) => sum + thread.count, 0);
  const badge = summary.followRequests.length + summary.penRequests.length + unreadTotal;
  const isEmpty =
    summary.followRequests.length === 0 && summary.penRequests.length === 0 && summary.unread.length === 0;

  function toggle(): void {
    if (open) {
      setOpen(false);
      // Refresh on close so the server-side unread state catches up.
      if (seen) router.refresh();
      return;
    }
    setOpen(true);
    if (!seen) {
      setSeen(true);
      void markNotificationsSeenAction();
    }
  }

  function answerFollow(followerId: string, accept: boolean): void {
    start(async () => {
      const result = await respondToRequestAction(followerId, accept);
      setNote(result.message);
      router.refresh();
    });
  }

  function answerPenPal(requestId: string, accept: boolean): void {
    start(async () => {
      const result = await respondPenPalRequestAction(requestId, accept);
      setNote(result.message);
      router.refresh();
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={badge > 0 ? `Notifications, ${badge} new` : "Notifications"}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/85 transition hover:bg-white/10"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {badge > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffb8d6] px-1 text-[10px] font-semibold text-[#2a1f4a]">
            {badge > 99 ? "99+" : badge}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={toggle}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            role="dialog"
            aria-label="Notifications"
            className="absolute right-0 top-12 z-50 max-h-[70dvh] w-[min(22rem,calc(100vw-2.5rem))] space-y-5 overflow-y-auto rounded-2xl border border-white/10 bg-[#241a40] p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <p className="font-serif text-lg text-white">Notifications</p>
              <button
                type="button"
                onClick={toggle}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {summary.followRequests.length > 0 ? (
              <Section title="Follow requests">
                {summary.followRequests.map((request) => (
                  <div key={request.followerId} className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5">
                    <p className="flex min-w-0 items-center gap-2 text-sm text-white/85">
                      <UserPlus className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
                      <span className="truncate">{request.name}</span>
                    </p>
                    <div className="flex shrink-0 gap-1.5">
                      <button type="button" disabled={pending} onClick={() => answerFollow(request.followerId, true)} className={OK}>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Accept
                      </button>
                      <button type="button" disabled={pending} onClick={() => answerFollow(request.followerId, false)} className={NO}>
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </Section>
            ) : null}

            {summary.penRequests.length > 0 ? (
              <Section title="Pen pal requests">
                {summary.penRequests.map((request) => (
                  <div key={request.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5">
                    <p className="flex min-w-0 items-center gap-2 text-sm text-white/85">
                      <Mail className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
                      <span className="truncate">{request.name}</span>
                    </p>
                    <div className="flex shrink-0 gap-1.5">
                      <button type="button" disabled={pending} onClick={() => answerPenPal(request.id, true)} className={OK}>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Accept
                      </button>
                      <button type="button" disabled={pending} onClick={() => answerPenPal(request.id, false)} className={NO}>
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </Section>
            ) : null}

            {summary.unread.length > 0 ? (
              <Section title="New messages">
                {summary.unread.map((thread) => (
                  <Link
                    key={`${thread.kind}-${thread.partnerId}`}
                    href={thread.kind === "letter" ? "/community/pen-pal" : `/community/messages/${thread.partnerId}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 transition hover:bg-white/[0.08]"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-sm text-white/85">
                      {thread.kind === "letter" ? (
                        <Mail className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
                      ) : (
                        <MessageCircle className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {thread.kind === "letter" ? "New letter from" : "New message from"} {thread.name}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[#ffb8d6] px-2 py-0.5 text-[10px] font-semibold text-[#2a1f4a]">
                      {thread.count}
                    </span>
                  </Link>
                ))}
              </Section>
            ) : null}

            {isEmpty ? <p className="py-4 text-center text-sm text-white/50">You&apos;re all caught up.</p> : null}

            {note ? <p role="status" className="text-xs text-[#b5f5da]">{note}</p> : null}
          </div>
        </>
      ) : null}
    </div>
  );
}