import { Leaf, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Relation } from "@/lib/social/socialRepository";
import { FollowButton } from "./FollowButton";

interface PersonCardProps {
  readonly id: string;
  readonly name: string;
  readonly isPrivate: boolean;
  readonly relation: Relation;
  readonly footer?: ReactNode;
}

/** One member in a directory grid: avatar, name, privacy, and a follow button. */
export function PersonCard({ id, name, isPrivate, relation, footer }: PersonCardProps) {
  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#241a40]/75 p-5 shadow-xl backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-white/20">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] font-serif text-lg font-semibold text-[#2a1f4a]">
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <Link href={`/community/people/${id}`} className="block truncate font-semibold text-white hover:text-[#b5f5da]">
            {name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/45">
            {isPrivate ? <Lock className="h-3 w-3" aria-hidden="true" /> : <Leaf className="h-3 w-3" aria-hidden="true" />}
            {isPrivate ? "Private account" : "Public account"}
          </p>
        </div>
      </div>

      {footer}

      <div className="mt-auto">
        <FollowButton targetId={id} relation={relation} />
      </div>
    </article>
  );
}