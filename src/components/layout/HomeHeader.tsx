"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { PlanetNav } from "@/components/planets/PlanetNav";

const DESKTOP_QUERY = "(min-width: 1024px)";

const PAGE_LINKS = [
  { label: "Play", href: "/play" },
  { label: "Pen pals", href: "/community/pen-pal" },
  { label: "Plan a letter or gift", href: "/plan" },
  { label: "My account", href: "/account" },
  { label: "Security and privacy", href: "/security" },
] as const;

const MENU_LINK =
  "block rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white";

interface HomeHeaderProps {
  readonly logo: ReactNode;
  readonly account: ReactNode;
  /**
   * The Community entry, passed from the server page. Use CommunityLink so signed-in members go to the
   * Community and everyone else gets the create-account popup.
   */
  readonly communityLink?: ReactNode;
}

/**
 * Desktop: logo and account on one row, with the planet row below.
 * Tablet and phone: logo and a menu button. The menu holds the account controls, the planet
 * sections, and page links. The music player is mounted at page level, so it is not part of the menu.
 */
export function HomeHeader({ logo, account, communityLink }: HomeHeaderProps) {
  const [isDesktop, setIsDesktop] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const sync = () => {
      setIsDesktop(query.matches);
      if (query.matches) setOpen(false);
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent): void {
      // A planet popup handles Escape itself, so only close the menu when no popup is open.
      const popupOpen = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (event.key === "Escape" && !popupOpen) setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-7">
        {logo}

        {isDesktop ? (
          <div className="flex items-center gap-3">{account}</div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white backdrop-blur transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        )}
      </header>

      {isDesktop ? (
        <div className="px-5 pt-6 sm:pt-8">
          <PlanetNav />
        </div>
      ) : null}

      {!isDesktop && open ? (
        <div
          id="site-menu"
          className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-[#1e1638]/95 px-5 pb-10 pt-5"
        >
          <div className="flex items-center justify-between">
            {logo}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Site menu" className="mt-8 space-y-10">
            <section aria-labelledby="menu-account">
              <h2 id="menu-account" className="mb-3 text-xs uppercase tracking-[0.25em] text-white/45">
                Account
              </h2>
              <div className="flex flex-wrap items-center gap-3">{account}</div>
            </section>

            <section aria-labelledby="menu-sections">
              <h2 id="menu-sections" className="mb-3 text-xs uppercase tracking-[0.25em] text-white/45">
                Explore
              </h2>
              <div className="flex justify-center">
                <PlanetNav />
              </div>
            </section>

            <section aria-labelledby="menu-pages">
              <h2 id="menu-pages" className="mb-3 text-xs uppercase tracking-[0.25em] text-white/45">
                Pages
              </h2>
              <ul className="space-y-2">
                <li>
                  {communityLink ?? (
                    <Link href="/community" onClick={() => setOpen(false)} className={MENU_LINK}>
                      Community
                    </Link>
                  )}
                </li>
                {PAGE_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} onClick={() => setOpen(false)} className={MENU_LINK}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </nav>
        </div>
      ) : null}
    </>
  );
}