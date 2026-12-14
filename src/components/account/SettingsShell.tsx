"use client";

import {
  ChevronDown,
  Handshake,
  MapPin,
  MessageCircle,
  PenLine,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

/** Icon names are plain strings, so the server can pass them to this client component. */
export type SettingsIconKey = "profile" | "photo" | "messages" | "pen-pals" | "membership" | "shipping";

const ICONS: Record<SettingsIconKey, LucideIcon> = {
  profile: UserRound,
  photo: PenLine,
  messages: MessageCircle,
  "pen-pals": Handshake,
  membership: Sparkles,
  shipping: MapPin,
};

/** A settings category. Everything here must be plain data or JSX, so it can cross from server to client. */
export interface SettingsCategory {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly icon: SettingsIconKey;
  readonly content: ReactNode;
}

interface SettingsShellProps {
  readonly categories: readonly SettingsCategory[];
}

/**
 * Wide-screen breakpoint. Below this width the settings show as an accordion.
 * Change 1024px to move the switch point. 1024px matches Tailwind's `lg`.
 */
const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeToDesktop(onChange: () => void): () => void {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function isDesktopNow(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

/** True on wide screens. The server renders the accordion, then the browser switches if the screen is wide. */
function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribeToDesktop, isDesktopNow, () => false);
}

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur sm:p-6";

/** Settings grouped into categories. A side list with tabs on wide screens, collapsible sections on smaller ones. */
export function SettingsShell({ categories }: SettingsShellProps) {
  const isDesktop = useIsDesktop();
  const uid = useId();
  const [activeId, setActiveId] = useState<string | null>(categories[0]?.id ?? null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  if (categories.length === 0) return null;

  // On wide screens one category always shows, so fall back to the first one if none is selected.
  const desktopActive = categories.find((category) => category.id === activeId) ?? categories[0];

  function selectTab(id: string): void {
    setActiveId(id);
    tabRefs.current[id]?.focus();
  }

  // Arrow keys, Home, and End move between tabs, as they do in a standard tab list.
  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const last = categories.length - 1;
    let next: number | null = null;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = index === last ? 0 : index + 1;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = index === 0 ? last : index - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;

    if (next !== null) {
      event.preventDefault();
      selectTab(categories[next].id);
    }
  }

  // Tapping the open section closes it. Tapping another section opens that one.
  function toggleSection(id: string): void {
    setActiveId((current) => (current === id ? null : id));
  }

  if (isDesktop) {
    return (
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <div
          role="tablist"
          aria-label="Settings categories"
          aria-orientation="vertical"
          className="flex flex-col gap-2"
        >
          {categories.map((category, index) => {
            const on = category.id === desktopActive.id;
            const Icon = ICONS[category.icon];
            return (
              <button
                key={category.id}
                ref={(node) => {
                  tabRefs.current[category.id] = node;
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${category.id}`}
                aria-selected={on}
                aria-controls={`${uid}-panel-${category.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActiveId(category.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                  on
                    ? "border-[#b5f5da]/60 bg-[#b5f5da]/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
                <span className="text-sm font-semibold">{category.label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`${uid}-panel-${desktopActive.id}`}
          aria-labelledby={`${uid}-tab-${desktopActive.id}`}
          className={`min-w-0 ${PANEL}`}
        >
          <header className="mb-6 border-b border-white/10 pb-4">
            <h2 className="font-serif text-2xl text-white">{desktopActive.label}</h2>
            <p className="mt-1 text-sm text-white/55">{desktopActive.description}</p>
          </header>
          {desktopActive.content}
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      {categories.map((category) => {
        const open = category.id === activeId;
        const Icon = ICONS[category.icon];
        const buttonId = `${uid}-button-${category.id}`;
        const regionId = `${uid}-region-${category.id}`;

        return (
          <div
            key={category.id}
            className={`min-w-0 overflow-hidden rounded-2xl border bg-white/[0.03] ${
              open ? "border-[#b5f5da]/50" : "border-white/10"
            }`}
          >
            <button
              id={buttonId}
              type="button"
              aria-expanded={open}
              aria-controls={regionId}
              onClick={() => toggleSection(category.id)}
              className="flex w-full min-w-0 items-center gap-3 px-4 py-4 text-left transition hover:bg-white/[0.04]"
            >
              <Icon className="h-4 w-4 shrink-0 text-[#b5f5da]" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{category.label}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {open ? (
              <div
                id={regionId}
                role="region"
                aria-labelledby={buttonId}
                className="min-w-0 border-t border-white/10 px-4 py-5"
              >
                <p className="mb-5 text-sm leading-relaxed text-white/55">{category.description}</p>
                <div className="min-w-0">{category.content}</div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
