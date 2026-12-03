"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  requestEmailChangeAction,
  updateDisplayNameAction,
  type ProfileResult,
} from "@/app/account/profileActions";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";
import { INPUT_BASE } from "@/components/ui/FormFields";

interface ProfileFormProps {
  readonly displayName: string;
  readonly email: string | null;
  readonly isLocal: boolean;
}

function Note({ result }: { readonly result: ProfileResult | null }) {
  if (!result) return null;
  return (
    <p role="status" className={`text-xs ${result.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
      {result.message}
    </p>
  );
}

export function ProfileForm({ displayName, email, isLocal }: ProfileFormProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState(displayName);
  const [newEmail, setNewEmail] = useState("");
  const [nameNote, setNameNote] = useState<ProfileResult | null>(null);
  const [emailNote, setEmailNote] = useState<ProfileResult | null>(null);

  function saveName(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    start(async () => {
      const result = await updateDisplayNameAction(name);
      setNameNote(result);
      if (result.status === "ok") router.refresh();
    });
  }

  function requestEmail(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    start(async () => {
      const result = await requestEmailChangeAction(newEmail);
      setEmailNote(result);
      if (result.status === "ok") setNewEmail("");
    });
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <form onSubmit={saveName} className="space-y-3">
        <label htmlFor="display-name" className="block text-xs font-medium text-white/85">
          Display name
        </label>
        <input
          id="display-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={24}
          className={INPUT_BASE}
        />
        <p className="text-xs text-white/45">Shown on your posts, comments, and messages. Must be unique.</p>
        <button
          type="submit"
          disabled={pending || name.trim().length < 2 || name.trim() === displayName}
          className={BTN_PRIMARY}
        >
          Save display name
        </button>
        <Note result={nameNote} />
      </form>

      {isLocal ? (
        <form onSubmit={requestEmail} className="space-y-3">
          <p className="text-xs font-medium text-white/85">
            Current email: <span className="font-normal text-white/60">{email ?? "not set"}</span>
          </p>
          <label htmlFor="new-email" className="block text-xs font-medium text-white/85">
            New email
          </label>
          <input
            id="new-email"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            maxLength={254}
            placeholder="you@example.com"
            className={INPUT_BASE}
          />
          <p className="text-xs text-white/45">
            We&apos;ll send a confirmation link to the new address. Your email only changes after you open it.
          </p>
          <button type="submit" disabled={pending || newEmail.trim().length < 5} className={BTN_PRIMARY}>
            Send confirmation
          </button>
          <Note result={emailNote} />
        </form>
      ) : (
        <p className="text-sm text-white/55">
          Your email comes from Patreon, so it&apos;s changed there. Your display name can still be changed here.
        </p>
      )}
    </div>
  );
}