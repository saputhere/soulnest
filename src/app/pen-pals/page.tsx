import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Slow letters and pen pals",
  description:
    "Write slow letters to pen pals on paper you choose, with stamps, handwriting, and an arrival time based on distance. Members in Sri Lanka and abroad.",
  alternates: { canonical: "/pen-pals" },
};

const SECTIONS = [
  {
    title: "Write on paper you choose",
    body: "Pick from cream, kraft, linen, parchment, dotted, and graph papers. Add a stamp, choose a handwriting-style or typed font, highlight a line, and sign with your own handwritten signature.",
  },
  {
    title: "See when it arrives",
    body: "Each letter shows an estimated arrival time based on the distance it travels. You can also choose a day and time in Sri Lanka time, so a letter arrives when you mean it to.",
  },
  {
    title: "A private place for two",
    body: "Letters are shared only between you and your pen pal. Open them in a large reading view, and reply in a few clicks. Letters you are waiting on sit in your letter box until they arrive.",
  },
];

export default function PenPalsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-20 pt-16 sm:pt-24">
      <p className="text-xs uppercase tracking-[0.3em] text-[#b5f5da]/80">SoulNest pen pals</p>
      <h1 className="mt-4 font-serif text-4xl text-white sm:text-5xl">Slow letters to someone you care about</h1>
      <p className="mt-5 text-base leading-relaxed text-white/70">
        A pen pal letter takes a little time to travel, and that is part of what makes it special. SoulNest brings
        that feeling online: write on beautiful paper, send it to a pen pal you have chosen, and wait for a reply
        that is worth the wait.
      </p>

      <div className="mt-12 space-y-10">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="font-serif text-2xl text-white">{section.title}</h2>
            <p className="mt-3 leading-relaxed text-white/65">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-14 rounded-3xl border border-white/10 bg-[#241a40]/80 p-8 text-center">
        <p className="font-serif text-xl text-white">Ready to write your first letter?</p>
        <p className="mt-2 text-sm text-white/60">Pen pal letters are part of a SoulNest membership from $19 USD a month.</p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5"
        >
          Join SoulNest
        </Link>
      </div>
    </main>
  );
}