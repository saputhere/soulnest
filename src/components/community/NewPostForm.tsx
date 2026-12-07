"use client";

import { Brush, Globe, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DrawingPad } from "@/components/draw/DrawingPad";
import { ImagePicker } from "@/components/social/ImagePicker";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import { POST_KINDS, POST_KIND_HINT, POST_KIND_LABEL, type PostKind } from "@/lib/community/postKinds";
import { MAX_POST_LENGTH } from "@/lib/community/postSchema";

type Visibility = "public" | "private";

/** Used when the member doesn't choose a type or visibility. Nothing is shown as selected. */
const FALLBACK_KIND: PostKind = "thought";
const FALLBACK_VISIBILITY: Visibility = "public";

const VISIBILITY_OPTIONS: readonly {
  readonly value: Visibility;
  readonly label: string;
  readonly hint: string;
  readonly Icon: typeof Globe;
}[] = [
  { value: "public", label: "Public", hint: "Every member can see this.", Icon: Globe },
  { value: "private", label: "Private", hint: "Only you and your followers.", Icon: Lock },
];

interface NewPostFormProps {
  readonly displayName: string;
}

export function NewPostForm({ displayName }: NewPostFormProps) {
  const router = useRouter();
  // Both start unselected. Choosing is optional, and the fallback is used when nothing is picked.
  const [kind, setKind] = useState<PostKind | null>(null);
  const [visibility, setVisibility] = useState<Visibility | null>(null);
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasContent = body.trim().length > 0 || image !== null;
  const canShare = hasContent && !isSubmitting;

  const effectiveKind: PostKind = kind ?? FALLBACK_KIND;
  const effectiveVisibility: Visibility = visibility ?? FALLBACK_VISIBILITY;
  const visibilityHint = VISIBILITY_OPTIONS.find((option) => option.value === effectiveVisibility)?.hint ?? "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!hasContent) return;

    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: effectiveKind,
          body,
          imageData: image,
          visibility: effectiveVisibility,
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setMessage({ tone: "error", text: data.error ?? "Something went wrong. Please try again." });
        return;
      }

      const wasPrivate = effectiveVisibility === "private";
      setBody("");
      setImage(null);
      setKind(null);
      setVisibility(null);
      setMessage({
        tone: "ok",
        text: wasPrivate ? "Shared privately with your followers." : "Shared. Thank you for opening your heart here.",
      });
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Something went wrong. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  }

  const remaining = MAX_POST_LENGTH - body.length;

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[2rem] border border-white/10 bg-[#241a40]/80 p-6 shadow-2xl backdrop-blur sm:p-7"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-white/60">
            Posting as <span className="font-semibold text-white">{displayName}</span>
          </p>
          <span className="text-xs text-white/40">{remaining} left</span>
        </div>

        <label className="block">
          <span className="sr-only">What&apos;s on your heart?</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_POST_LENGTH}
            rows={4}
            placeholder="What's on your heart today?"
            className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-base leading-relaxed text-white placeholder:text-white/35 focus-visible:outline-2 focus-visible:outline-white"
          />
        </label>

        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <ImagePicker value={image} onChange={setImage} />
          </div>
          <button type="button" onClick={() => setDrawing(true)} className={`${BTN_SECONDARY} shrink-0`}>
            <Brush className="h-3.5 w-3.5" aria-hidden="true" />
            Draw
          </button>
        </div>

        <details className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm text-white/75">
            <span>
              Post type and visibility <span className="text-white/40">(optional)</span>
            </span>
            <span className="text-xs text-white/45 group-open:hidden">
              {POST_KIND_LABEL[effectiveKind]} · {effectiveVisibility === "public" ? "Public" : "Private"}
            </span>
          </summary>

          <div className="mt-4 space-y-5">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-[11px] uppercase tracking-[0.18em] text-white/45">Post type</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Post type">
                {POST_KINDS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={kind === option}
                    onClick={() => setKind(kind === option ? null : option)}
                    className={`h-9 rounded-full px-4 text-xs font-semibold transition ${
                      kind === option
                        ? "bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] text-[#3b1f3a]"
                        : "border border-white/20 text-white/75 hover:bg-white/10"
                    }`}
                  >
                    {POST_KIND_LABEL[option]}
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/45">
                {kind ? POST_KIND_HINT[kind] : `Not chosen: it will post as ${POST_KIND_LABEL[FALLBACK_KIND]}.`}
              </p>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="mb-2 text-[11px] uppercase tracking-[0.18em] text-white/45">Who can see this</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Who can see this">
                {VISIBILITY_OPTIONS.map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={visibility === value}
                    onClick={() => setVisibility(visibility === value ? null : value)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
                      visibility === value
                        ? "bg-[#b5f5da]/20 text-[#b5f5da] ring-1 ring-[#b5f5da]/50"
                        : "border border-white/20 text-white/75 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/45">
                {visibility ? visibilityHint : "Not chosen: it will be public."}
              </p>
            </fieldset>
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p
            role="status"
            aria-live="polite"
            className={`text-sm ${message?.tone === "error" ? "text-rose-300" : "text-white/70"}`}
          >
            {message?.text}
          </p>
          <button type="submit" disabled={!canShare} className={BTN_PRIMARY}>
            {isSubmitting ? "Sharing..." : "Share"}
          </button>
        </div>
      </form>

      {drawing ? (
        <DrawingPad
          onClose={() => setDrawing(false)}
          onDone={(dataUrl) => {
            setImage(dataUrl);
            setDrawing(false);
          }}
        />
      ) : null}
    </>
  );
}