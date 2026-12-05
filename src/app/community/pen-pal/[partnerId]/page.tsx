import Link from "next/link";
import { Home, Mail, Puzzle, UserRound, Users } from "lucide-react";
import { Suspense } from "react";
import { PartnerMailContent } from "./PartnerMailContent";

interface PageProps {
  readonly params: Promise<{ partnerId: string }>;
}

const MENU = [
  { label: "Home", href: "/", Icon: Home },
  { label: "Pen pals", href: "/community/pen-pal", Icon: Mail },
  { label: "Community", href: "/community", Icon: Users },
  { label: "Play", href: "/play", Icon: Puzzle },
  { label: "My account", href: "/account", Icon: UserRound },
] as const;

export default function PartnerMailPage({ params }: PageProps) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
        <nav aria-label="Site menu" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {MENU.map(({ label, href, Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />}>
            <PartnerMailContent params={params} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}