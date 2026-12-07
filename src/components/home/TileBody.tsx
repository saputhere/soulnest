import { ArrowRight, type LucideIcon } from "lucide-react";

/** Shared look for the home page tiles. Used by normal links and by the Community tile. */
export const TILE =
  "group relative flex h-full min-h-60 flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#241a40]/80 p-5 text-left shadow-xl backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-white/25 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-white";

export interface TileTone {
  readonly icon: string;
  readonly glow: string;
}

interface TileBodyProps {
  readonly title: string;
  readonly description: string;
  readonly Icon: LucideIcon;
  readonly status: "Open" | "Members";
  readonly tone: TileTone;
}

/** The visual content of a tile: icon, status, title, description, and the Open line. */
export function TileBody({ title, description, Icon, status, tone }: TileBodyProps) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-50 blur-3xl transition duration-500 group-hover:scale-125 group-hover:opacity-90 ${tone.glow}`}
      />

      <div className="relative flex items-start justify-between gap-2">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone.icon} text-[#2a1f4a] shadow-lg transition duration-300 group-hover:scale-110`}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${
            status === "Open" ? "bg-[#b5f5da]/15 text-[#b5f5da]" : "bg-white/10 text-white/65"
          }`}
        >
          {status}
        </span>
      </div>

      <h3 className="relative mt-5 font-serif text-xl text-white">{title}</h3>
      <p className="relative mt-2 flex-1 text-sm leading-relaxed text-white/65">{description}</p>

      <span className="relative mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white/90 transition-all duration-300 group-hover:gap-3">
        Open
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </>
  );
}