"use client";

import { Handshake, MapPin, MessageCircle, PenLine, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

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

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur sm:p-6";

/** Settings grouped into categories. A side list on wide screens, a scrolling row of tabs on phones. */
export function SettingsShell({ categories }: SettingsShellProps) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const active = categories.find((category) => category.id === activeId) ?? categories[0];

  function select(id: string): void {
    setActiveId(id);
    tabRefs.current[id]?.focus();
  }

  // Arrow keys, Home, and End move between categories, as they do in a standard tab list.
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    const last = categories.length - 1;
    let next: number | null = null;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = index === last ? 0 : index + 1;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = index === 0 ? last : index - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = last;

    if (next !== null) {
      event.preventDefault();
      select(categories[next].id);
    }
  }

  if (!active) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
      <div
        role="tablist"
        aria-label="Settings categories"
        aria-orientation="vertical"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {categories.map((category, index) => {
          const on = category.id === active.id;
          const Icon = ICONS[category.icon];
          return (
            <button
              key={category.id}
              ref={(node) => {
                tabRefs.current[category.id] = node;
              }}
              type="button"
              role="tab"
              id={`settings-tab-${category.id}`}
              aria-selected={on}
              aria-controls={`settings-panel-${category.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActiveId(category.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`flex shrink-0 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition lg:w-full ${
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
        id={`settings-panel-${active.id}`}
        aria-labelledby={`settings-tab-${active.id}`}
        className={PANEL}
      >
        <header className="mb-6 border-b border-white/10 pb-4">
          <h2 className="font-serif text-2xl text-white">{active.label}</h2>
          <p className="mt-1 text-sm text-white/55">{active.description}</p>
        </header>
        {active.content}
      </div>
    </div>
  );
}