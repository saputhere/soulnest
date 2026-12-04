import { Lock } from "lucide-react";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { siteContent } from "@/content/siteContent";

const SAMPLES = [
  { kind: "Thought", body: "Some days are slow, and that's allowed. A warm drink and a good letter helped today." },
  { kind: "Idea", body: "What if every box included one question to answer and send back to the sender?" },
  { kind: "Reflection", body: "I finally wrote to my future self. Reading it later will be the surprise." },
  { kind: "Thought", body: "Thank you to everyone who replied to my post. This place feels like a small, kind neighbourhood." },
  { kind: "Idea", body: "A monthly theme for the community: slow mornings, a new hobby, or one brave thing." },
] as const;

/** Blurred sample posts for visitors who aren't signed in. These are examples, not real member posts. */
export function GuestPreview() {
  return (
    <div className="relative">
      <div aria-hidden="true" className="pointer-events-none select-none space-y-5 blur-[6px]">
        {SAMPLES.map((sample, index) => (
          <article key={index} className="rounded-3xl border border-white/10 bg-[#2a2050]/70 p-5 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-full bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff]" />
              <div>
                <p className="text-sm font-semibold text-white">Sample member</p>
                <p className="text-[11px] text-white/45">{sample.kind} · Today</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/90">{sample.body}</p>
            <div className="mt-4 h-8 rounded-full bg-white/5" />
          </article>
        ))}
      </div>

      <div className="absolute inset-0 flex items-start justify-center bg-gradient-to-b from-transparent via-[#1e1638]/60 to-[#1e1638]/90 pt-16">
        <div className="mx-4 w-full max-w-sm rounded-3xl border border-white/10 bg-[#241a40]/95 p-7 text-center shadow-2xl backdrop-blur">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#ffd29a]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-white">See what members share</p>
          <p className="mt-2 text-sm leading-relaxed text-white/60">
            Create a free account to read public posts, follow members, and join the conversation. These are sample
            posts shown for preview.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <AuthDialog redirectTo="/community" label="Sign up free" />
            <a
              href={siteContent.subscribeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center rounded-full border border-white/20 px-6 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              Subscribe on Patreon
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}