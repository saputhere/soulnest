"use client";

import { Mail, MessageCircle, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  respondToRequestAction,
  setEmailNotificationsAction,
  setPrivacyAction,
  type SocialResult,
} from "@/app/community/social/actions";
import type { IncomingRequest, SocialSettings } from "@/lib/social/socialRepository";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";

interface CommunitySettingsProps {
  readonly settings: SocialSettings;
  readonly requests: readonly IncomingRequest[];
}

function Toggle({
  label,
  description,
  checked,
  onToggle,
  disabled,
}: {
  readonly label: string;
  readonly description: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
  readonly disabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="text-xs leading-relaxed text-white/50">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50 ${
          checked ? "bg-[#b5f5da]" : "bg-white/15"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export function CommunitySettings({ settings, requests }: CommunitySettingsProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function run(action: () => Promise<SocialResult>): void {
    start(async () => {
      const result = await action();
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-[#241a40]/75 p-6 shadow-xl backdrop-blur">
      <h2 className="flex items-center gap-2 font-serif text-xl text-white">
        <Sparkles className="h-5 w-5 text-[#ffd1e5]" aria-hidden="true" />
        Your community space
      </h2>

      <div className="mt-5 space-y-5">
        <Toggle
          label="Private account"
          description="Only people you approve can see your posts and message you."
          checked={settings.isPrivate}
          disabled={pending}
          onToggle={() => run(() => setPrivacyAction(!settings.isPrivate))}
        />
        <Toggle
          label="Email me when people I follow post"
          description="A short notice with a link. The post text is never included."
          checked={settings.emailNotifications}
          disabled={pending}
          onToggle={() => run(() => setEmailNotificationsAction(!settings.emailNotifications))}
        />
      </div>

      {requests.length > 0 ? (
        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="text-sm font-semibold text-white">Follow requests</p>
          <ul className="mt-3 space-y-2">
            {requests.map((request) => (
              <li
                key={request.followerId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 py-3"
              >
                <span className="text-sm text-white/85">{request.name} wants to follow you</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => respondToRequestAction(request.followerId, true))}
                    className="rounded-full bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] px-4 py-1.5 text-xs font-semibold text-[#2a1f4a] disabled:opacity-50"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => respondToRequestAction(request.followerId, false))}
                    className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-white/75 hover:bg-white/10 disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
        <Link
          href="/community/people"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          Find people
        </Link>
        <Link
          href="/community/messages"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Messages
        </Link>
        <Link
          href="/community/pen-pal"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          Pen pal
        </Link>
      </div>

      {message ? (
        <p role="status" className="mt-4 text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </section>
  );
}