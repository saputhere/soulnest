import { Leaf, Lock, MessageCircle } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { FollowButton } from "@/components/social/FollowButton";
import { getViewer } from "@/lib/community/viewer";
import { getProfile, isConnected, listAuthorPosts } from "@/lib/social/socialRepository";

interface PersonContentProps {
  readonly params: Promise<{ userId: string }>;
}

const CARD = "mt-8 rounded-3xl border border-white/10 bg-[#241a40]/75 p-6 shadow-xl backdrop-blur sm:p-7";

export async function PersonContent({ params }: PersonContentProps) {
  await connection();

  const { userId } = await params;
  if (!z.uuid().safeParse(userId).success) notFound();

  const viewer = await getViewer();
  const profile = await getProfile(viewer?.id ?? null, userId);
  if (!profile) notFound();

  const connected = viewer && viewer.id !== profile.id ? await isConnected(viewer.id, profile.id) : false;
  const posts = profile.canSeePosts ? await listAuthorPosts(profile.id) : [];

  return (
    <>
      <header className={`${CARD} mt-6 flex flex-wrap items-center gap-5`}>
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] font-serif text-2xl font-semibold text-[#2a1f4a]">
          {profile.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-3xl text-white">{profile.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-white/45">
            {profile.isPrivate ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {profile.isPrivate ? "Private account" : "Public account"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {connected ? (
            <Link
              href={`/community/messages/${profile.id}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2 text-sm text-white/85 transition hover:bg-white/10"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Message
            </Link>
          ) : null}
          <FollowButton targetId={profile.id} relation={profile.relation} />
        </div>
      </header>

      {!viewer ? (
        <div className={`${CARD} text-center`}>
          <p className="font-serif text-xl text-white">Sign in to follow {profile.name}.</p>
          <div className="mt-5 flex justify-center">
            <AuthDialog redirectTo={`/community/people/${profile.id}`} />
          </div>
        </div>
      ) : null}

      {!profile.canSeePosts ? (
        <div className={`${CARD} text-center`}>
          <p className="font-serif text-xl text-white/85">This account is private.</p>
          <p className="mt-2 text-sm text-white/55">
            Follow {profile.name} and wait for them to accept to see their posts.
          </p>
        </div>
      ) : posts.length === 0 ? (
        <div className={`${CARD} text-center`}>
          <p className="text-sm text-white/55">{profile.name} hasn&apos;t shared anything yet.</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {posts.map((post) => (
            <li key={post.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#241a40]/70 shadow-lg">
              {post.imageData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.imageData} alt="Shared photo" loading="lazy" className="h-44 w-full object-cover" />
              ) : null}
              <div className="p-5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/45">
                  {post.kind} · {new Date(post.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </p>
                <p className="mt-2 line-clamp-6 whitespace-pre-line break-words text-sm leading-relaxed text-white/85">
                  {post.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}