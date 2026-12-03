import { MessageCircle } from "lucide-react";
import Link from "next/link";

interface MessageActionProps {
  readonly partnerId: string;
  readonly name: string;
  readonly approved: boolean;
}

/** A member's name with a message icon. Opens a chat only for approved members. Otherwise it's disabled. */
export function MessageAction({ partnerId, name, approved }: MessageActionProps) {
  if (!approved) {
    return (
      <span
        className="inline-flex min-w-0 items-center gap-1.5 text-white/60"
        title="Messaging opens once you're approved: follow each other or become pen pals."
      >
        <span className="truncate">{name}</span>
        <span aria-label="Messaging unavailable until approved" className="shrink-0 text-white/25">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
    );
  }

  return (
    <Link
      href={`/community/messages/${partnerId}`}
      aria-label={`Message ${name}`}
      className="inline-flex min-w-0 items-center gap-1.5 text-white hover:text-[#b5f5da]"
    >
      <span className="truncate">{name}</span>
      <MessageCircle className="h-4 w-4 shrink-0 text-[#ffd29a]" aria-hidden="true" />
    </Link>
  );
}