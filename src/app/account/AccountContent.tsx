import { connection } from "next/server";
import { IdCard, MapPin, PenLine, UserRound } from "lucide-react";
import { AddressForm } from "@/components/account/AddressForm";
import { AvatarPicker } from "@/components/account/AvatarPicker";
import { AvatarUploader } from "@/components/account/AvatarUploader";
import { ProfileForm } from "@/components/account/ProfileForm";
import { SignatureSection } from "@/components/account/SignatureSection";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { PenPalProfileButton } from "@/components/penpal/PenPalProfileButton";
import { getAddress } from "@/lib/account/accountRepository";
import { getAccountEmail } from "@/lib/account/emailChange";
import { getAccountNames } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
import { listAvatars } from "@/lib/library/libraryRepository";
import { getProfileSignature } from "@/lib/signature/signatureRepository";

const SECTION = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur sm:p-8";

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

  const [names, address, account, signature, avatars] = await Promise.all([
    getAccountNames(viewer.id),
    getAddress(viewer.id),
    getAccountEmail(viewer.id),
    getProfileSignature(viewer.id),
    listAvatars(),
  ]);
  const label = names.displayName ?? names.fullName?.trim() ?? "Member";

  return (
    <div className="mt-10 space-y-8">
      <section className={SECTION}>
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white">
          <UserRound className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Your photo
        </h2>
        <p className="mt-1 text-sm text-white/55">Shown on your account and beside your name in the community.</p>
        <div className="mt-6">
          <AvatarUploader current={names.avatarData} name={label} />
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="font-serif text-2xl font-semibold text-white">Choose a profile picture</h2>
        <p className="mt-1 text-sm text-white/55">Pick one of the SoulNest pictures, or upload your own above.</p>
        <div className="mt-6">
          <AvatarPicker avatars={avatars} current={names.avatarData} />
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="font-serif text-2xl font-semibold text-white">Profile</h2>
        <p className="mt-1 text-sm text-white/55">
          Your display name is how others see you. A change to your email is confirmed by a link sent to the new address.
        </p>
        <div className="mt-6">
          <ProfileForm displayName={names.displayName ?? ""} email={account.email} isLocal={account.isLocal} />
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white">
          <PenLine className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Your signature
        </h2>
        <p className="mt-1 text-sm text-white/55">
          Draw it, type it, or upload an image. It appears under &quot;With love,&quot; on your letters.
        </p>
        <div className="mt-6">
          <SignatureSection current={signature} />
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white">
          <IdCard className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Pen pal profile
        </h2>
        <p className="mt-1 text-sm text-white/55">
          Your postal code sets how long your letters take. You can update it any time.
        </p>
        <div className="mt-6">
          <PenPalProfileButton />
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-white">
          <MapPin className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Shipping address
        </h2>
        <p className="mt-1 text-sm text-white/55">
          Only you and the SoulNest team can see this. Sri Lanka orders are posted 5 days ahead; international orders 18
          days ahead.
        </p>
        <div className="mt-6">
          <AddressForm address={address} />
        </div>
      </section>
    </div>
  );
}