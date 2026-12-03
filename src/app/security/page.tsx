import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  FileImage,
  KeyRound,
  Lock,
  Mail,
  ServerCog,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

const IN_PLACE: readonly { readonly Icon: LucideIcon; readonly title: string; readonly text: string }[] = [
  {
    Icon: KeyRound,
    title: "Passwords are never stored as plain text",
    text: "Each password is hashed with a unique salt using scrypt, a slow hashing method designed to resist guessing.",
  },
  {
    Icon: Mail,
    title: "Email accounts must be verified",
    text: "A new email account can't sign in until the owner of that address confirms it. Reset links expire after one hour and can be used once.",
  },
  {
    Icon: ShieldCheck,
    title: "Repeated sign-in attempts are limited",
    text: "Sign-in, sign-up, and password reset slow down after repeated attempts, which blocks automated password guessing.",
  },
  {
    Icon: Lock,
    title: "Every action is checked on the server",
    text: "Hiding a button isn't protection. Every write, every planning action, and every admin page checks who you are before it does anything.",
  },
  {
    Icon: Database,
    title: "Safe database queries",
    text: "All inputs are validated before they reach the database, and every query uses parameters, which blocks SQL injection.",
  },
  {
    Icon: FileImage,
    title: "Photos are checked by their contents",
    text: "An uploaded file must really be a JPG, PNG, or WebP image, not just a file with that name. Sizes are limited, and photos are redrawn in the browser to remove hidden data.",
  },
  {
    Icon: ServerCog,
    title: "Hardened web headers",
    text: "The site blocks embedding in other sites, stops browsers guessing file types, forces secure connections, and restricts which scripts can run.",
  },
  {
    Icon: ShieldCheck,
    title: "Payments stay with Patreon",
    text: "Card details are entered and stored on Patreon. SoulNest never receives or stores them.",
  },
  {
    Icon: Lock,
    title: "Private details stay private",
    text: "Shipping addresses and planned letters are visible only to you and the SoulNest team. Sharing a phone number or address with a pen pal is off until you switch it on.",
  },
  {
    Icon: KeyRound,
    title: "Secrets are kept out of the code",
    text: "Keys and database passwords live in the hosting platform's protected settings, never in the source code.",
  },
];

const IN_PROGRESS: readonly string[] = [
  "Database row-level security, so the database itself refuses access to other members' private records",
  "Two-step sign-in for members",
  "An independent security review (penetration test) of the whole site",
];

const NOT_CLAIMED = [
  "We don't hold ISO 27001 or SOC 2 certification.",
  "No system is free of all risk. We fix problems as they're found, and we review them regularly.",
];

export default function SecurityPage() {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-4xl px-5 pb-20 pt-6 sm:pt-8">
        <nav aria-label="Security" className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
        </nav>

        <header className="mt-12">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#b5f5da] to-[#cfeaff] text-[#2a1f4a] shadow-lg">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs uppercase tracking-[0.3em] text-white/50">Trust and safety</p>
          <h1 className="mt-2 font-serif text-4xl text-white sm:text-5xl">How we protect your details</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-white/70">
            Your address, your plans, and your messages are personal. This page lists what we do today, what we&apos;re
            still building, and what we don&apos;t claim. We&apos;d rather be clear than promise more than we can
            deliver.
          </p>
        </header>

        <section aria-labelledby="in-place" className="mt-14">
          <h2 id="in-place" className="flex items-center gap-2 font-serif text-2xl text-white">
            <CheckCircle2 className="h-6 w-6 text-[#b5f5da]" aria-hidden="true" />
            In place today
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {IN_PLACE.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-2xl border border-white/10 bg-[#241a40]/75 p-5 shadow-lg">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b5f5da]/15 text-[#b5f5da]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="in-progress" className="mt-14">
          <h2 id="in-progress" className="flex items-center gap-2 font-serif text-2xl text-white">
            <Clock className="h-6 w-6 text-[#ffd29a]" aria-hidden="true" />
            Being built
          </h2>
          <ul className="mt-6 space-y-3">
            {IN_PROGRESS.map((item) => (
              <li key={item} className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-sm text-white/75">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="honesty" className="mt-14 rounded-3xl border border-white/10 bg-[#241a40]/60 p-6">
          <h2 id="honesty" className="font-serif text-xl text-white">
            What we don&apos;t claim
          </h2>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-white/65">
            {NOT_CLAIMED.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="report" className="mt-14 rounded-3xl border border-[#b5f5da]/25 bg-[#b5f5da]/5 p-6">
          <h2 id="report" className="font-serif text-xl text-white">
            Found a security issue?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Please tell us privately and we&apos;ll respond as quickly as we can. Email{" "}
            <a href="mailto:sapu.there@gmail.com" className="font-semibold text-[#b5f5da] underline-offset-4 hover:underline">
              hello@soulnestlife.com
            </a>
            . Replace this address with your real security contact before launch.
          </p>
        </section>
      </div>
    </div>
  );
}