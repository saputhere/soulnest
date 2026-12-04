import { STAMPS, type Rarity } from "@/lib/stamps/stampCatalog";
import { StampArt } from "./StampArt";

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/75 p-6 shadow-xl backdrop-blur";

const RARITY_LABEL: Record<Rarity, string> = {
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

const RARITY_TEXT: Record<Rarity, string> = {
  common: "text-white/55",
  rare: "text-[#c5b3ff]",
  epic: "text-[#ffb27a]",
  legendary: "text-[#ffd98a]",
};

/** Every stamp in the collection. Collected stamps are in colour, and locked ones show how to earn them. */
export function StampAlbum({ owned }: { readonly owned: readonly string[] }) {
  const ownedSet = new Set(owned);
  const locked = STAMPS.filter((stamp) => !ownedSet.has(stamp.id));

  return (
    <section className={CARD} aria-labelledby="album-heading">
      <h2 id="album-heading" className="font-serif text-xl text-white">
        Stamp album
      </h2>
      <p className="mt-1 text-xs text-white/50">
        {ownedSet.size} of {STAMPS.length} collected
      </p>

      <ul className="mt-4 grid grid-cols-4 gap-3">
        {STAMPS.map((stamp) => {
          const have = ownedSet.has(stamp.id);
          return (
            <li
              key={stamp.id}
              className="flex flex-col items-center gap-1"
              title={have ? `${stamp.label} (${RARITY_LABEL[stamp.rarity]})` : stamp.earn.hint}
            >
              <div className="h-14 w-11">
                <StampArt stampId={stamp.id} locked={!have} />
              </div>
              <span className="text-center text-[10px] leading-tight text-white/65">
                {have ? stamp.label : "Locked"}
              </span>
              <span className={`text-[9px] uppercase tracking-wide ${RARITY_TEXT[stamp.rarity]}`}>
                {RARITY_LABEL[stamp.rarity]}
              </span>
            </li>
          );
        })}
      </ul>

      {locked.length > 0 ? (
        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">How to earn</p>
          <ul className="mt-2 space-y-1 text-xs text-white/60">
            {locked.map((stamp) => (
              <li key={stamp.id}>
                {stamp.label}: {stamp.earn.hint}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}