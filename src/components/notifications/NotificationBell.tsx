"use client";

import { Bell, Check, Mail, MessageCircle, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { markNotificationsSeenAction } from "@/app/community/notifications/actions";
import { respondPenPalRequestAction } from "@/app/community/penpal/actions";
import { respondToRequestAction } from "@/app/community/social/actions";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import type { NotificationSummary } from "@/lib/social/notificationRepository";

const OK = BTN_PRIMARY;
const NO = BTN_SECONDARY;
/** Below this width the panel is a full-width sheet. Above it, the panel is anchored to the bell. */
const SHEET_MAX_WIDTH = 639;
const PANEL_WIDTH = 352;
const EDGE_GAP = 12;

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
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [messagesSeen, setMessagesSeen] = useState(false);
  const [layout, setLayout] = useState<{ top: number; right: number; maxHeight: number; sheet: boolean } | null>(null);
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  // Measures the bell on every open, resize, and scroll, so the panel follows the bell on any device.
  useLayoutEffect(() => {
    if (!open) return;
    function measure(): void {
      const el = anchorRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const sheet = window.innerWidth <= SHEET_MAX_WIDTH;
      const top = rect.bottom + 8;
      setLayout({
        top,
        // Keeps the panel inside the screen even when the bell is near the right edge.
        right: Math.min(Math.max(EDGE_GAP, window.innerWidth - rect.right), window.innerWidth - PANEL_WIDTH - EDGE_GAP),
        maxHeight: Math.max(200, window.innerHeight - top - EDGE_GAP),
        sheet,
      });
    }
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent): void {
      if (event.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, messagesSeen]);

  // Messages clear when the bell is opened. Letters clear only when the letter itself is opened.
  const messageUnread = summary.unread
    .filter((thread) => thread.kind === "message")
    .reduce((sum, thread) => sum + thread.count, 0);
  const letterUnread = summary.unread
    .filter((thread) => thread.kind === "letter")
    .reduce((sum, thread) => sum + thread.count, 0);
  const unreadTotal = (messagesSeen ? 0 : messageUnread) + letterUnread;
  const badge = summary.followRequests.length + summary.penRequests.length + unreadTotal;

  const isEmpty =
    summary.followRequests.length === 0 && summary.penRequests.length === 0 && summary.unread.length === 0;

  function close(): void {
    setOpen(false);
    if (messagesSeen) router.refresh();
  }

  function toggle(): void {
    if (open) {
      close();
      return;
    }
    setOpen(true);
    if (!messagesSeen && messageUnread > 0) {
      setMessagesSeen(true);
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

  // Sheet on small screens: full width under the header. Anchored panel on larger screens, under the bell.
  const panelStyle: CSSProperties | undefined = layout
    ? layout.sheet
      ? { top: layout.top, left: EDGE_GAP, right: EDGE_GAP, bottom: EDGE_GAP, maxHeight: "none" }
      : { top: layout.top, right: layout.right, left: "auto", bottom: "auto", width: PANEL_WIDTH, maxHeight: layout.maxHeight }
    : undefined;

  const panel = (
    <>
      <button type="button" aria-label="Close notifications" onClick={close} className="fixed inset-0 z-[60] cursor-default bg-black/30" />
      <div
        role="dialog"
        aria-label="Notifications"
        style={panelStyle}
        className="fixed z-[70] space-y-5 overflow-y-auto rounded-2xl border border-white/10 bg-[#241a40] p-4 shadow-2xl [scrollbar-width:thin]"
      >
        <div className="flex items-center justify-between">
          <p className="font-serif text-lg text-white">Notifications</p>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {letterUnread > 0 ? (
          <p className="rounded-xl bg-[#ffd29a]/10 px-3 py-2 text-sm text-[#ffe6bd]">
            You have {letterUnread} {letterUnread === 1 ? "letter" : "letters"} in your letter box.
          </p>
        ) : null}

        {summary.followRequests.length > 0 ? (
          <Section title="Follow requests">
            {summary.followRequests.map((request) => (
              <div
                key={request.followerId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5"
              >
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
              <div
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5"
              >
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
          <Section title="New">
            {summary.unread.map((thread) => (
              <Link
                key={`${thread.kind}-${thread.partnerId}`}
                href={
                  thread.kind === "letter"
                    ? `/community/pen-pal/${thread.partnerId}`
                    : `/community/messages/${thread.partnerId}`
                }
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 transition hover:bg-white/[0.08]"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm text-white/85">
                  {thread.kind === "letter" ? (
                    <Mail className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
                  ) : (
                    <MessageCircle className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {thread.kind === "letter"
                      ? `You have ${thread.count} ${thread.count === 1 ? "letter" : "letters"} from ${thread.name}`
                      : `New message from ${thread.name}`}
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

        {note ? (
          <p role="status" className="text-xs text-[#b5f5da]">
            {note}
          </p>
        ) : null}
      </div>
    </>
  );

  return (
    <div className="relative">
      <button
        ref={anchorRef}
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

      {open && mounted ? createPortal(panel, document.body) : null}
    </div>
  );
}