import type { Metadata } from "next";
import Link from "next/link";
import { UniverseBackground } from "@/components/universe/UniverseBackground";

export const metadata: Metadata = {
  title: "Printed cards, art and posted keepsakes",
  description:
    "Printed art, cards and stationery packed by hand in Sri Lanka and posted monthly. Planned gifts need 5 days locally and 18 days internationally.",
  alternates: { canonical: "/printing" },
};

const SECTIONS = [
  {
    title: "What is in your box",
    body: "Each month a box can include printed art, Lomo cards, bookmarks, stickers, journals, notebooks, small gifts, and handwritten notes. Every item is chosen and packed by hand.",
  },
  {
    title: "How it is posted",
    body: "Boxes are packed in Sri Lanka and posted carefully to members. We keep packaging simple and protective, and we make each box feel personal when it arrives.",
  },
  {
    title: "Planning a gift or letter",
    body: "Plan a gift or letter for a special day. Allow 5 days for delivery within Sri Lanka and 18 days for international delivery. Choose the date you want it to arrive.",
  },
];

export default function PrintingPage() {
  return (
    <div className="dark relative min-h-dvh bg-canvas text-ink">
      <UniverseBackground />

      <main className="relative z-10 mx-auto max-w-3xl px-5 pb-20 pt-10 sm:pt-16">
        <Link href="/" className="text-xs text-white/55 underline-offset-4 hover:text-white hover:underline">
          ← Back to SoulNest
        </Link>

        <p className="mt-10 text-xs uppercase tracking-[0.3em] text-[#b5f5da]/80">SoulNest printing and post</p>
        <h1 className="mt-4 font-serif text-4xl text-white sm:text-5xl">Printed cards, art and posted keepsakes</h1>
        <p className="mt-5 text-base leading-relaxed text-white/70">
          SoulNest makes things slowly. Each box holds printed art and stationery packed by hand in Sri Lanka, and
          posted to members each month, so the arrival feels like a small event.
        </p>

        <div className="mt-12 space-y-10">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-serif text-2xl text-white">{section.title}</h2>
              <p className="mt-3 leading-relaxed text-white/65">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-3xl border border-white/10 bg-[#241a40]/80 p-8 text-center backdrop-blur">
          <p className="font-serif text-xl text-white">Memberships from $6 USD a month</p>
          <p className="mt-2 text-sm text-white/60">Billed monthly through Patreon. Choose the tier that suits you.</p>
          <Link
            href="/#tiers"
            className="mt-6 inline-flex rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5"
          >
            See the membership tiers
          </Link>
        </div>
      </main>
    </div>
  );
}