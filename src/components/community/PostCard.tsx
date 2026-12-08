"use client";

import { Check, Ellipsis, MessageCircle, Share2, ThumbsUp, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PenPalActionButton } from "@/components/penpal/PenPalWidgets";
import { FollowButton } from "@/components/social/FollowButton";
import type { FeedPost } from "@/lib/community/communityRepository";
import type { Relations } from "@/lib/penpal/penPalContactsRepository";
import { CommentSection, avatarGradient, commentInputId } from "./CommentSection";
import { ReportButton } from "./ReportButton";
import { BTN_SECONDARY } from "@/components/ui/buttonStyles";
import { POST_KIND_LABEL } from "@/lib/community/postKinds";

const ACTION_BUTTON = `${BTN_SECONDARY} flex-1`;

/** Posts longer than this (characters or lines) get a "Show more" toggle. */
const MAX_CHARS = 280;
const MAX_LINES = 6;

interface ExpandableTextProps {
  readonly text: string;
}

/** Long post text is clamped to a few lines with a Show more / Show less toggle. */
function ExpandableText({ text }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > MAX_CHARS || text.split("\n").length > MAX_LINES;

  return (
    <div className="mt-4">
      <p
        className={`whitespace-pre-line break-words text-sm leading-relaxed text-white/90 ${
          isLong && !expanded ? "line-clamp-6" : ""
        }`}
      >
        {text}
      </p>
      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mt-1 text-xs font-semibold text-[#b5f5da] hover:underline"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}

interface PostCardProps {
  readonly post: FeedPost;
  readonly isSignedIn: boolean;
  readonly relations: Relations;
}

export function PostCard({ post, isSignedIn, relations }: PostCardProps) {
  const router = useRouter();
  const [liked, setLiked] = useState(post.likedByMe);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Comments stay collapsed on busy posts so the feed doesn't get very tall.
  const [commentsOpen, setCommentsOpen] = useState(post.comments.length <= 1);

  useEffect(() => {
    setLiked(post.likedByMe);
    setLikeCount(post.likeCount);
  }, [post.likedByMe, post.likeCount]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const date = new Date(post.createdAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Colombo",
  });

  const hasMenu = post.canDelete || post.canReport;
  // canReport is true only for a signed-in viewer who isn't the author, so it marks "someone else's post".
  const isOthersPost = post.canReport;

  function focusReplyBox(): void {
    setCommentsOpen(true);
    // Wait a frame so the comment section is visible before focusing.
    requestAnimationFrame(() => {
      document.getElementById(commentInputId(post.id))?.focus();
    });
  }

  async function handleLike(): Promise<void> {
    if (!isSignedIn) {
      setError("Sign in to like posts.");
      return;
    }

    const previous = { liked, likeCount };
    setLiked(!liked);
    setLikeCount(liked ? likeCount - 1 : likeCount + 1);
    setError(null);

    try {
      const response = await fetch(`/api/community/posts/${post.id}/like`, { method: "POST" });
      if (!response.ok) throw new Error("Like failed");
      const data = (await response.json()) as { liked: boolean; likeCount: number };
      setLiked(data.liked);
      setLikeCount(data.likeCount);
    } catch {
      setLiked(previous.liked);
      setLikeCount(previous.likeCount);
      setError("Could not update your like.");
    }
  }

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(post.body);
      setCopied(true);
    } catch {
      setError("Copying isn't available in this browser.");
    }
  }

  async function handleDelete(): Promise<void> {
    setMenuOpen(false);
    if (!window.confirm("Delete this post? This can't be undone.")) return;

    setIsDeleting(true);
    setError(null);

    try {
      const response = await fetch(`/api/community/posts/${post.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not delete this post.");
        setIsDeleting(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not delete this post.");
      setIsDeleting(false);
    }
  }

  if (isDeleting) return null;

  return (
    <article className="flex flex-col rounded-3xl border border-white/10 bg-[#2a2050]/70 p-4 shadow-xl backdrop-blur transition duration-300 sm:p-5 md:hover:-translate-y-1 md:hover:border-white/20 md:hover:shadow-2xl">
      <header className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-semibold text-[#2a1f4a] ${avatarGradient(post.displayName)}`}
          aria-hidden="true"
        >
          {post.displayName.charAt(0).toUpperCase()}
        </span>

        <div className="min-w-0 flex-1">
          <Link
            href={`/community/people/${post.authorId}`}
            className="block truncate text-sm font-semibold leading-tight text-white hover:text-[#b5f5da]"
          >
            {post.displayName}
          </Link>
          <p className="mt-1 text-[11px] text-white/45">
            {POST_KIND_LABEL[post.kind]} · {date}
          </p>
        </div>

        {hasMenu ? (
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Post options"
              aria-expanded={menuOpen}
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <Ellipsis className="h-5 w-5" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-10 cursor-default"
                />
                <div className="absolute right-0 top-9 z-20 w-56 rounded-xl border border-white/10 bg-[#30265a] p-1.5 shadow-2xl">
                  {post.canDelete ? (
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-rose-200 hover:bg-white/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Delete post
                    </button>
                  ) : null}
                  {post.canReport ? (
                    <div className="px-2 py-2">
                      <ReportButton postId={post.id} />
                    </div>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      {isOthersPost ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <FollowButton targetId={post.authorId} relation={relations.follow} />
          <PenPalActionButton targetId={post.authorId} state={relations.pen} />
        </div>
      ) : null}

      <ExpandableText text={post.body} />

      {post.imageUrl ? (
        // Square (1:1) frame; object-contain shows the whole image without cropping.
        <div className="mx-auto mt-3 aspect-square w-full max-w-[480px] overflow-hidden rounded-2xl bg-black/25">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.imageUrl}
            alt="Image shared by a member"
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between text-xs text-white/55">
        <span className="flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#cfeaff] text-[#2a1f4a]">
            <ThumbsUp className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
          </span>
          {likeCount}
        </span>
        <button
          type="button"
          onClick={() => setCommentsOpen((open) => !open)}
          aria-expanded={commentsOpen}
          className="hover:underline"
        >
          {post.comments.length} {post.comments.length === 1 ? "message" : "messages"}
          {post.comments.length > 0 ? (commentsOpen ? " · Hide" : " · View") : ""}
        </button>
      </div>

      <div className="mt-3 flex gap-1 border-t border-white/10 pt-2">
        <button
          type="button"
          onClick={handleLike}
          aria-pressed={liked}
          className={`${ACTION_BUTTON} ${liked ? "text-[#b5f5da]" : ""}`}
        >
          <ThumbsUp className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
          Like
        </button>
        <button type="button" onClick={focusReplyBox} className={ACTION_BUTTON}>
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Comment
        </button>
        <button type="button" onClick={handleCopy} className={ACTION_BUTTON}>
          {copied ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      {error ? (
        <p role="status" className="mt-2 text-xs text-rose-300">
          {error}
        </p>
      ) : null}

      {/* Kept mounted (just hidden) so the reply box can be focused from the Comment button. */}
      <div className={commentsOpen ? "mt-4" : "hidden"}>
        <CommentSection postId={post.id} comments={post.comments} isSignedIn={isSignedIn} />
      </div>
    </article>
  );
}