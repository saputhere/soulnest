"use client";

import { ChevronDown, Lock } from "lucide-react";
import { useId, useState } from "react";
import { StampDisplay } from "@/components/stamps/StampDisplay";
import { StampPreview } from "@/components/stamps/StampPreview";
import { SubscriptionDialog } from "@/components/subscription/SubscriptionDialog";
import { hasTier, TIERS, type TierId } from "@/lib/membership/tiers";

export interface AlbumStamp {
  readonly id: string;
  readonly label: string;
}

export interface PremiumAlbumStamp extends AlbumStamp {
  /** The lowest paid tier that unlocks this stamp. */
  readonly requiredTier: TierId;
}

interface StampAlbumProps {
  /** Stamps the viewer has collected or can use. */
  readonly collected: readonly AlbumStamp[];
  /** Paid-tier stamps the viewer doesn't have yet. */
  readonly premium: readonly PremiumAlbumStamp[];
  readonly viewerTier: TierId;
}

const PANEL = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 shadow-xl backdrop-blur";
const TILE = "relative aspect-[4/5] w-full";
const CAPTION = "mt-1.5 truncate text-center text-[11px] text-white/60";

function tierName(tier: TierId): string {
  return TIERS.find((item) => item.id === tier)?.name ?? tier;
}

function Collapsible({
  title,
  count,
  defaultOpen = false,
  children,
}: {
  readonly title: string;
  readonly count: number;
  readonly defaultOpen?: boolean;
  readonly children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="font-serif text-lg text-white">
          {title} <span className="ml-1 text-xs text-white/50">({count})</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-white/60 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div id={panelId} className="px-4 pb-4">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function StampAlbum({ collected, premium, viewerTier }: StampAlbumProps) {
  const [plan, setPlan] = useState<TierId | null>(null);

  return (
    <section className={PANEL} aria-labelledby="stamp-album-heading">
      <h2 id="stamp-album-heading" className="font-serif text-xl text-white">
        Stamp album
      </h2>

      <div className="mt-4 space-y-3">
        <Collapsible title="Collected Stamps" count={collected.length} defaultOpen>
          {collected.length === 0 ? (
            <p className="text-sm text-white/55">No stamps collected yet. Write letters to earn them.</p>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {collected.map((stamp) => (
                <li key={stamp.id} className="min-w-0">
                  <div className={TILE}>
                    <StampPreview stampId={stamp.id} fallbackLabel={stamp.label} />
                  </div>
                  <p className={CAPTION}>{stamp.label}</p>
                </li>
              ))}
            </ul>
          )}
        </Collapsible>

        <Collapsible title="Premium Uncollected" count={premium.length}>
          {premium.length === 0 ? (
            <p className="text-sm text-white/55">No premium stamps waiting for you right now.</p>
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {premium.map((stamp) => {
                const locked = !hasTier(viewerTier, stamp.requiredTier);
                return (
                  <li key={stamp.id} className="min-w-0">
                    <div className={TILE}>
                      {locked ? (
                        <button
                          type="button"
                          onClick={() => setPlan(stamp.requiredTier)}
                          aria-label={`${stamp.label}, locked. View membership plans.`}
                          className="block h-full w-full rounded-md transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-white"
                        >
                          <StampDisplay stampId={stamp.id} locked />
                          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                            <span className="rounded-full bg-[#241a40]/85 p-2 text-white shadow-lg">
                              <Lock className="h-4 w-4" />
                            </span>
                          </span>
                        </button>
                      ) : (
                        <StampPreview stampId={stamp.id} fallbackLabel={stamp.label} />
                      )}
                    </div>
                    <p className={CAPTION}>{stamp.label}</p>
                    {locked ? (
                      <p className="text-center text-[10px] text-[#ffe6bd]/80">{tierName(stamp.requiredTier)} plan</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Collapsible>
      </div>

      {plan ? <SubscriptionDialog requiredTier={plan} onClose={() => setPlan(null)} /> : null}
    </section>
  );
}