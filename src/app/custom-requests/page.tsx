import type { Metadata } from "next";
import Link from "next/link";
import { UniverseBackground } from "@/components/universe/UniverseBackground";
import { emailLink, whatsappLink } from "@/lib/membership/tiers";

export const metadata: Metadata = {
  title: "Custom requests: printed letters, cards and prints",
  description:
    "Order personalised printed letters, Lomo cards, Polaroid-style prints, bookmarks, birthday cards and postcards from SoulNest. Contact us on WhatsApp or email.",
  alternates: { canonical: "/custom-requests" },
};

const ITEMS = [
  {
    name: "Printed letter (hard copy)",
    price: "from $8 in Sri Lanka, from $14 abroad",
    detail: "Write your letter in the app, and we print it on the paper you choose and post it with a stamp.",
  },
  {
    name: "Lomo card set",
    price: "from $4 for 5 cards",
    detail: "Printed art cards. Choose our designs or send your own photos.",
  },
  {
    name: "Polaroid-style prints",
    price: "from $6 for a pack of 5",
    detail: "Your photos printed in a polaroid frame.",
  },
  {
    name: "Bookmark set",
    price: "from $3 for 3",
    detail: "Printed bookmarks with our designs or your own message.",
  },
  {
    name: "Birthday wish card",
    price: "from $5",
    detail: "A printed card with your message, posted with a SoulNest stamp.",
  },
  {
    name: "Greeting card",
    price: "from $4",
    detail: "A printed card for any occasion, with your message.",
  },
  {
    name: "Customised postcard",
    price: "from $3",
    detail: "A printed postcard with your photo or design, and a short message.",
  },
];

const WHATSAPP_MESSAGE =
  "Hello SoulNest, I would like to order a custom item. Please tell me the options and the price.";
const EMAIL_SUBJECT = "Custom request";
const EMAIL_BODY =
  "Hello SoulNest,\n\nI would like to order a custom item.\n\nItem:\nMessage or photos:\nRecipient name and address:\nShow my name on the item? (yes / no):\n\nThank you.";

export default function CustomRequestsPage() {
  return (
    <div className="dark relative min-h-dvh bg-canvas text-ink">
      <UniverseBackground />

      <main className="relative z-10 mx-auto max-w-3xl px-5 pb-20 pt-10 sm:pt-16">
        <Link href="/" className="text-xs text-white/55 underline-offset-4 hover:text-white hover:underline">
          ‹ Back to SoulNest
        </Link>

        <p className="mt-10 text-xs uppercase tracking-[0.3em] text-[#b5f5da]/80">SoulNest custom requests</p>
        <h1 className="mt-4 font-serif text-4xl text-white sm:text-5xl">Personalised prints and posted keepsakes</h1>
        <p className="mt-5 text-base leading-relaxed text-white/70">
          Want something made just for someone? Tell us what you have in mind, and we will send you a quote.
          Membership boxes already include standard items. Custom requests are for your own photos, words, and
          designs.
        </p>

        <section className="mt-12">
          <h2 className="font-serif text-2xl text-white">What you can order</h2>
          <ul className="mt-6 space-y-4">
            {ITEMS.map((item) => (
              <li key={item.name} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-white">{item.name}</p>
                  <p className="text-sm text-[#ffd29a]">{item.price}</p>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="font-serif text-2xl text-white">How it works</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-white/70">
            <li>Contact us on WhatsApp or email with the item, your message or photos, and the recipient&apos;s details.</li>
            <li>Tell us whether to show your name, or send it as &ldquo;From SoulNest&rdquo;.</li>
            <li>We reply with a quote and delivery time.</li>
            <li>Pay by bank transfer or PayPal. Nothing is paid through Patreon or this website.</li>
            <li>We print, pack, and post your order, and send you the tracking details if there are any.</li>
          </ol>
        </section>

        <div className="mt-14 grid gap-3 sm:grid-cols-2">
          <a
            href={whatsappLink(WHATSAPP_MESSAGE)}
            className="flex items-center justify-center rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-6 py-3.5 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5"
          >
            Message us on WhatsApp
          </a>
          <a
            href={emailLink(EMAIL_SUBJECT, EMAIL_BODY)}
            className="flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15"
          >
            Email us
          </a>
        </div>

        <p className="mt-10 text-center text-sm text-white/50">
          Looking for a monthly box instead?{" "}
          <Link href="/#tiers" className="text-[#b5f5da] underline-offset-4 hover:underline">
            See the membership tiers
          </Link>
          .
        </p>
      </main>
    </div>
  );
}