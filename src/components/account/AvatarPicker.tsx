"use client";

import { useState, useTransition } from "react";
import { setAvatarFromLibraryAction } from "@/app/account/avatarLibraryActions";

interface AvatarPickerProps {
  readonly avatars: readonly { readonly id: string; readonly label: string; readonly imageData: string }[];
  readonly current: string | null;
}

/** Lets a member choose one of the library pictures as their profile picture. */
export function AvatarPicker({ avatars, current }: AvatarPickerProps) {
  const [selected, setSelected] = useState<string | null>(current);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (avatars.length === 0) {
    return <p className="text-sm text-white/50">No pictures are available yet.</p>;
  }

  function choose(avatar: { id: string; imageData: string }): void {
    setMessage(null);
    start(async () => {
      const result = await setAvatarFromLibraryAction(avatar.id);
      if (result.status === "ok") setSelected(avatar.imageData);
      setMessage(result.message);
    });
  }

  return (
    <div>
      <ul role="radiogroup" aria-label="Choose a profile picture" className="grid grid-cols-4 gap-3 sm:grid-cols-6">
        {avatars.map((avatar) => {
          const on = selected === avatar.imageData;
          return (
            <li key={avatar.id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={avatar.label}
                disabled={pending}
                onClick={() => choose(avatar)}
                className={`aspect-square w-full overflow-hidden rounded-full border-2 transition hover:scale-105 disabled:opacity-60 ${
                  on ? "border-[#b5f5da] ring-2 ring-[#b5f5da]/40" : "border-white/15"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={avatar.imageData} alt="" className="h-full w-full object-cover" />
              </button>
            </li>
          );
        })}
      </ul>
      {message ? (
        <p role="status" className="mt-3 text-sm text-[#b5f5da]">
          {message}
        </p>
      ) : null}
    </div>
  );
}