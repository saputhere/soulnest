"use client";

import { Brush, ImagePlus, Send } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { DrawingPad } from "@/components/draw/DrawingPad";
import { Avatar } from "@/components/ui/Avatar";
import { ImagePicker } from "./ImagePicker";
import type { ChatItem } from "@/lib/social/socialRepository";

const POLL_MS = 5000;

interface ChatThreadProps {
  readonly endpoint: string;
  readonly initial: readonly ChatItem[];
  readonly title: string;
  /** The other member's profile picture as a data URL, or null to show their initial. */
  readonly titleAvatar?: string | null;
  readonly emptyText: string;
}

export function ChatThread({ endpoint, initial, title, titleAvatar = null, emptyText }: ChatThreadProps) {
  const [items, setItems] = useState<readonly ChatItem[]>(initial);
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [showPhoto, setShowPhoto] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { messages: ChatItem[] };
        if (active) setItems(data.messages);
      } catch {
        // Keep the last items on screen if a refresh fails.
      }
    }

    const timer = window.setInterval(load, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [endpoint]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [items.length]);

  async function send(): Promise<void> {
    if (sending || (!draft.trim() && !image)) return;
    setSending(true);
    setError(null);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim(), imageData: image }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Couldn't send. Try again.");
        return;
      }

      setDraft("");
      setImage(null);
      setShowPhoto(false);
      const refreshed = await fetch(endpoint, { cache: "no-store" });
      if (refreshed.ok) setItems(((await refreshed.json()) as { messages: ChatItem[] }).messages);
    } catch {
      setError("Couldn't send. Try again.");
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  const iconButton =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white";

  return (
    <>
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/80 shadow-2xl backdrop-blur">
        <header className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Avatar name={title} imageData={titleAvatar} gradient="from-[#ffd1e5] to-[#cfeaff]" className="h-11 w-11 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/45">Private conversation</p>
            <h2 className="truncate font-serif text-xl text-white">{title}</h2>
          </div>
        </header>

        <div ref={listRef} className="max-h-[28rem] min-h-72 space-y-3 overflow-y-auto px-4 py-5">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-white/45">{emptyText}</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className={`flex ${item.mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] space-y-2 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    item.mine ? "rounded-br-sm bg-[#ffd29a] text-[#3b1f3a]" : "rounded-tl-sm bg-white/10 text-white/90"
                  }`}
                >
                  {item.imageData ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageData}
                      alt="Shared drawing or photo"
                      loading="lazy"
                      className="max-h-64 rounded-xl bg-white object-contain"
                    />
                  ) : null}
                  {item.body ? <p className="whitespace-pre-line break-words">{item.body}</p> : null}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-3 border-t border-white/10 bg-white/5 p-4">
          {showPhoto ? <ImagePicker value={image} onChange={setImage} compact /> : null}

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setShowPhoto((open) => !open)}
              aria-label="Add a photo"
              className={iconButton}
            >
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setDrawing(true)} aria-label="Draw a picture" className={iconButton}>
              <Brush className="h-5 w-5" aria-hidden="true" />
            </button>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={1000}
              rows={1}
              placeholder="Write a message..."
              aria-label="Write a message"
              className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus-visible:outline-2 focus-visible:outline-white"
            />
            <button
              type="button"
              onClick={send}
              disabled={sending || (!draft.trim() && !image)}
              aria-label="Send"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] text-[#3b1f3a] shadow-md transition hover:scale-105 disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {error ? <p className="text-xs text-rose-300">{error}</p> : null}
        </div>
      </div>

      {drawing ? (
        <DrawingPad
          onClose={() => setDrawing(false)}
          onDone={(dataUrl) => {
            setImage(dataUrl);
            setShowPhoto(true);
            setDrawing(false);
          }}
        />
      ) : null}
    </>
  );
}