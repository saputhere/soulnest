"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { followAction, unfollowAction } from "@/app/community/social/actions";
import type { Relation } from "@/lib/social/socialRepository";

const BASE = "rounded-full px-5 py-2 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 disabled:opacity-50";

export function FollowButton({ targetId, relation }: { readonly targetId: string; readonly relation: Relation }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (relation === "self") return null;

  if (relation === "incoming") {
    return (
      <Link href="/community" className={`${BASE} border border-white/15 text-white/80 hover:bg-white/10`}>
        Respond in your settings
      </Link>
    );
  }

  const isFollowing = relation === "following" || relation === "requested";
  const label = relation === "following" ? "Following" : relation === "requested" ? "Requested" : "Follow";

  function toggle(): void {
    start(async () => {
      const result = isFollowing ? await unfollowAction(targetId) : await followAction(targetId);
      setError(result.status === "error" ? result.message : null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={`${BASE} ${isFollowing ? "border border-white/15 text-white/80 hover:bg-white/10" : "bg-gradient-to-r from-[#c9f7e3] to-[#cfeaff] text-[#2a1f4a] shadow-lg"}`}
      >
        {pending ? "Saving..." : label}
      </button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}