import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChatThread } from "@/components/social/ChatThread";
import { getViewer } from "@/lib/community/viewer";
import { isApprovedPartner } from "@/lib/social/connectionRepository";
import { getProfile, listMessages } from "@/lib/social/socialRepository";

interface ThreadContentProps {
  readonly params: Promise<{ userId: string }>;
}

export async function ThreadContent({ params }: ThreadContentProps) {
  await connection();

  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) notFound();

  const viewer = await getViewer();
  if (!viewer) return <p className="mt-8 text-white/70">Please sign in to read messages.</p>;

  if (!(await isApprovedPartner(viewer.id, userId))) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#241a40]/75 p-8 text-center">
        <p className="font-serif text-xl text-white">You can chat once you&apos;re approved.</p>
        <p className="mt-2 text-sm text-white/55">
          Follow each other, or become pen pals, to start a conversation.
        </p>
      </div>
    );
  }

  const [profile, messages] = await Promise.all([getProfile(viewer.id, userId), listMessages(viewer.id, userId)]);

  return (
    <ChatThread
      endpoint={`/api/social/messages/${userId}`}
      initial={messages}
      title={profile?.name ?? "Member"}
      titleAvatar={profile?.avatarData ?? null}
      emptyText="No messages yet. Say something kind."
    />
  );
}