import { connection } from "next/server";
import { Handshake, MapPin, MessageCircle, PenLine, Sparkles, UserRound } from "lucide-react";
import { AddressForm } from "@/components/account/AddressForm";
import { AvatarPicker } from "@/components/account/AvatarPicker";
import { AvatarUploader } from "@/components/account/AvatarUploader";
import { MessageSendPreference } from "@/components/account/MessageSendPreference";
import { ProfileForm } from "@/components/account/ProfileForm";
import { SettingsShell, type SettingsCategory } from "@/components/account/SettingsShell";
import { SignatureSection } from "@/components/account/SignatureSection";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { PenPalProfileButton } from "@/components/penpal/PenPalProfileButton";
import { Avatar } from "@/components/ui/Avatar";
import { getAddress } from "@/lib/account/accountRepository";
import { getAccountEmail } from "@/lib/account/emailChange";
import { getAccountNames } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { avatarLibraryFor } from "@/lib/library/avatarAccess";
import { TIERS } from "@/lib/membership/tiers";
import { accessFor } from "@/lib/penpal/paperRepository";
import { getProfileSignature } from "@/lib/signature/signatureRepository";

const SECTION = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur sm:p-8";
const PATREON_URL = "https://www.patreon.com/cw/soulnest";

export async function AccountContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className={`${SECTION} mt-10 text-center`}>
        <p className="font-serif text-2xl text-white">Sign in to manage your SoulNest.</p>
        <p className="mt-2 text-sm text-white/55">Use Patreon or a SoulNest account.</p>
        <div className="mt-6 flex justify-center">
          <AuthDialog redirectTo="/account" />
        </div>
      </div>
    );
  }

  const [names, address, account, signature, avatars, access] = await Promise.all([
    getAccountNames(viewer.id),
    getAddress(viewer.id),
    getAccountEmail(viewer.id),
    getProfileSignature(viewer.id),
    avatarLibraryFor(viewer.id),
    accessFor(viewer.id),
  ]);

  const label = names.displayName ?? names.fullName?.trim() ?? "Member";
  const plan = TIERS.find((tier) => tier.id === access.tier);
  const planName = access.isAdmin ? "Admin" : (plan?.name ?? "Free");

  const categories: SettingsCategory[] = [
    {
      id: "profile",
      label: "Profile",
      description: "Your display name is how others see you. A change to your email is confirmed by a link sent to the new address.",
      Icon: UserRound,
      content: <ProfileForm displayName={names.displayName ?? ""} email={account.email} isLocal={account.isLocal} />,
    },
    {
      id: "photo",
      label: "Photo & signature",
      description: "Your picture appears beside your name across SoulNest. Your signature appears under \u201CWith love,\u201D on your letters.",
      Icon: PenLine,
      content: (
        <div className="space-y-10">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Profile picture</h3>
            <AvatarUploader current={names.avatarData} name={label} />
            <div>
              <AvatarPicker avatars={avatars} current={names.avatarData} />
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Signature</h3>
            <SignatureSection current={signature} />
          </div>
        </div>
      ),
    },
    {
      id: "messages",
      label: "Messages",
      description: "Choose which key sends a message. Your choice applies to comments and messages on this device.",
      Icon: MessageCircle,
      content: <MessageSendPreference />,
    },
    {
      id: "pen-pals",
      label: "Pen pals",
      description: "Your postal code sets how long your letters take. Your home address and phone stay private unless you share them with connected pen pals.",
      Icon: Handshake,
      content: <PenPalProfileButton />,
    },
    {
      id: "membership",
      label: "Membership",
      description: "Your plan decides which papers, stamps, and pictures you can use.",
      Icon: Sparkles,
      content: (
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-xs uppercase tracking-[0.18em] text-white/45">Current plan</p>
            <p className="mt-1 font-serif text-2xl text-white">{planName}</p>
            {plan && !access.isAdmin ? (
              <p className="mt-1 text-sm text-white/60">
                {plan.priceUsd === 0 ? "Free, no payment" : `$${plan.priceUsd} per month through Patreon`}
              </p>
            ) : null}
            {plan ? <p className="mt-3 text-sm leading-relaxed text-white/70">{plan.summary}</p> : null}
          </div>

          {plan ? (
            <ul className="space-y-2 text-sm text-white/75">
              {plan.includes.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b5f5da]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <a
              href={PATREON_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Manage on Patreon
            </a>
            <p className="text-xs text-white/45">Changes are made on Patreon. Your access updates when you next sign in.</p>
          </div>
        </div>
      ),
    },
    {
      id: "shipping",
      label: "Shipping address",
      description: "Only you and the SoulNest team can see this. Sri Lanka orders are posted 5 days ahead, and international orders 18 days ahead.",
      Icon: MapPin,
      content: <AddressForm address={address} />,
    },
  ];

  return (
    <div className="mt-10 space-y-8">
      <section className={`${SECTION} flex flex-col gap-5 sm:flex-row sm:items-center`}>
        <Avatar name={label} imageData={names.avatarData} className="h-20 w-20 text-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-2xl text-white">{label}</p>
          <p className="mt-1 truncate text-sm text-white/55">{account.email ?? ""}</p>
        </div>
        <span className="self-start rounded-full bg-[#b5f5da]/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#b5f5da] sm:self-center">
          {planName}
        </span>
      </section>

      <section aria-labelledby="settings-heading">
        <h2 id="settings-heading" className="mb-4 font-serif text-2xl text-white">
          Settings
        </h2>
        <SettingsShell categories={categories} />
      </section>
    </div>
  );
}