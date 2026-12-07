import { connection } from "next/server";
import { PenPalProfileDialog } from "@/components/penpal/PenPalProfileDialog";
import { PenPalProfileForm } from "@/components/penpal/PenPalProfileForm";
import { getViewer } from "@/lib/community/viewer";
import { emailLink, whatsappLink } from "@/lib/membership/tiers";
import { COUNTRIES } from "@/lib/penpal/penProfileRules";
import { getOwnPenProfile, type OwnPenProfile } from "@/lib/penpal/penPalProfileRepository";

const LOCK_NOTE =
  "Your pen pal profile is saved and can't be edited here. If something needs correcting, message us and we'll update it for you.";

function countryName(code: OwnPenProfile["country"]): string {
  return COUNTRIES.find((item) => item.code === code)?.name ?? code;
}

function Row({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-white/5 py-2.5 last:border-0 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-xs uppercase tracking-[0.15em] text-white/45">{label}</dt>
      <dd className="text-sm text-white/85 sm:text-right">{value}</dd>
    </div>
  );
}

/** Read-only view of a saved pen pal profile. Nothing here can be changed from the pop-up. */
function SavedProfile({ profile }: { readonly profile: OwnPenProfile }) {
  const address = [profile.line1, profile.line2].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      <p className="rounded-2xl border border-[#ffd29a]/25 bg-[#ffd29a]/10 p-4 text-sm leading-relaxed text-[#ffe6bd]">
        {LOCK_NOTE}
      </p>

      <dl className="rounded-2xl border border-white/10 bg-white/[0.03] px-4">
        <Row label="Country" value={countryName(profile.country)} />
        <Row label="Postal code" value={profile.postalCode} />
        <Row label="City" value={profile.city} />
        <Row label="Address" value={address || "Not added"} />
        <Row label="Phone" value={profile.phone || "Not added"} />
      </dl>

      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">Shared with connected pen pals</p>
        <ul className="mt-3 space-y-2 text-sm text-white/75">
          <li>Home address: {profile.showAddress ? "On" : "Off"}</li>
          <li>Phone number: {profile.showPhone ? "On" : "Off"}</li>
        </ul>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={whatsappLink("Hello SoulNest, I would like to change my pen pal profile.")}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-3 text-sm font-semibold text-[#3b1f3a] shadow-lg"
        >
          Message on WhatsApp
        </a>
        <a
          href={emailLink(
            "Pen pal profile change",
            "Hello SoulNest,\n\nI would like to change my pen pal profile.\n\nThank you.",
          )}
          className="flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white"
        >
          Email us
        </a>
      </div>
    </div>
  );
}

/** The account button for the pen pal profile. Creates it once, then shows the saved details read-only. */
export async function PenPalProfileButton() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return null;

  const profile = await getOwnPenProfile(viewer.id);

  if (!profile) {
    return (
      <PenPalProfileDialog label="Create pen pal profile" title="Create your pen pal profile">
        <p className="mb-5 text-sm leading-relaxed text-white/60">
          You can set this up once. Your postal code sets the delivery times for your letters.
        </p>
        <PenPalProfileForm initial={null} />
      </PenPalProfileDialog>
    );
  }

  return (
    <PenPalProfileDialog label="View pen pal profile" title="Your pen pal profile">
      <SavedProfile profile={profile} />
    </PenPalProfileDialog>
  );
}