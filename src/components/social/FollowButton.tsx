"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { followAction, unfollowAction } from "@/app/community/social/actions";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_STATUS } from "@/components/ui/buttonStyles";
import type { Relation } from "@/lib/social/socialRepository";

export function FollowButton({ targetId, relation }: { readonly targetId: string; readonly relation: Relation }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (relation === "self") return null;

  if (relation === "incoming") {
    return (
      <Link href="/community" className={BTN_PRIMARY}>
        Respond
      </Link>
    );
  }

  if (relation === "requested") {
    return (
      <button
        type="button"
        onClick={() =>
          start(async () => {
            const result = await unfollowAction(targetId);
            setError(result.status === "error" ? result.message : null);
            router.refresh();
          })
        }
        disabled={pending}
        className={BTN_STATUS}
      >
        {pending ? "Saving..." : "Requested"}
      </button>
    );
  }

  const isFollowing = relation === "following";

  function toggle(): void {
    start(async () => {
      const result = isFollowing ? await unfollowAction(targetId) : await followAction(targetId);
      setError(result.status === "error" ? result.message : null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" onClick={toggle} disabled={pending} className={isFollowing ? BTN_SECONDARY : BTN_PRIMARY}>
        {pending ? "Saving..." : isFollowing ? "Following" : "Follow"}
      </button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}