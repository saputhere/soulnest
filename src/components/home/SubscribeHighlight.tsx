import { Brush, Feather, Gift, Hourglass, Lock, Package, Puzzle, Users, type LucideIcon } from "lucide-react";
import { StaggerGroup, StaggerItem } from "@/components/motion/StaggerGroup";
import { siteContent } from "@/content/siteContent";

interface Benefit {
  readonly Icon: LucideIcon;
  readonly title: string;
  readonly text: string;
}

const BENEFITS: readonly Benefit[] = [
  {
    Icon: Package,
    title: "A box made by hand",
    text: "Printed art, Lomo cards, bookmarks, stickers, journals, notebooks, and a small gift, packed with care and posted to your door every month.",
  },
  {
    Icon: Feather,
    title: "A handwritten note inside",
    text: "Each box can include a handwritten note or a surprise letter, so every month feels a little personal.",
  },
  {
    Icon: Hourglass,
    title: "Letters to your future self",
    text: "Write what you want to read later, choose the day, and we'll post it on time.",
  },
  {
    Icon: Gift,
    title: "Gifts for life's moments",
    text: "Plan something for a graduation, a first job, or an anniversary, and we'll send it in time.",
  },
  {
    Icon: Lock,
    title: "Your details stay private",
    text: "Your address and plans are visible only to you and the SoulNest team.",
  },
  {
    Icon: Users,
    title: "A kind community",
    text: "Share your thoughts, follow friends, and write to a pen pal who writes back.",
  },
  {
    Icon: Puzzle,
    title: "Calm games to play",
    text: "Relaxing puzzles and team rounds, just for fun, at your own pace.",
  },
  {
    Icon: Brush,
    title: "Draw and send",
    text: "Sketch something by hand and share it with the community or a friend in private.",
  },
];

/** Explains membership in plain language, so visitors see what they actually get before they subscribe. */
export function SubscribeHighlight() {
  return (
    <section aria-labelledby="subscribe-heading" className="mx-auto mt-16 w-full max-w-5xl">
      <div className="overflow-hidden rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-[#2d2254]/90 via-[#241a40]/90 to-[#1d1636]/90 p-7 text-left shadow-2xl backdrop-blur sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-[#ffd29a]">Membership</p>
            <h2 id="subscribe-heading" className="mt-3 font-serif text-3xl text-white sm:text-4xl">
              Become a SoulNest member
            </h2>
            <p className="mt-3 leading-relaxed text-white/70">
              Hi, we&apos;re glad you&apos;re here. SoulNest is a small, handmade membership from Sri Lanka. We make
              things slowly, post them carefully, and try to make your mailbox feel like a warm welcome. Here&apos;s
              what you get when you join.
            </p>
          </div>

          <div className="shrink-0 rounded-3xl border border-[#ffd29a]/25 bg-[#ffd29a]/10 p-6 text-center">
            <p className="font-serif text-2xl text-white">{siteContent.plan.priceLabel}</p>
            <p className="mt-1 text-xs text-white/55">Cancel anytime on Patreon</p>
            <a
              href={siteContent.subscribeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-7 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
            >
              Subscribe on Patreon
            </a>
          </div>
        </div>

        <StaggerGroup as="ul" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(({ Icon, title, text }) => (
            <StaggerItem key={title} as="li" className="h-full">
              <div className="group h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#ffd29a]/35 hover:bg-white/[0.07]">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffd29a] to-[#ff9e8a] text-[#3b1f3a] shadow">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}