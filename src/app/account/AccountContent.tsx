import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CalendarDays, MapPin, PenLine, UserRound } from "lucide-react";
import { AddressForm } from "@/components/account/AddressForm";
import { AvatarUploader } from "@/components/account/AvatarUploader";
import { ProfileForm } from "@/components/account/ProfileForm";
import { SignatureSection } from "@/components/account/SignatureSection";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { getAddress } from "@/lib/account/accountRepository";
import { getAccountEmail } from "@/lib/account/emailChange";
import { getAccountNames } from "@/lib/community/communityRepository";
import { getViewer } from "@/lib/community/viewer";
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

  const [names, address, account, signature] = await Promise.all([
    getAccountNames(viewer.id),
    getAddress(viewer.id),
    getAccountEmail(viewer.id),
    getProfileSignature(viewer.id),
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

      <Link
        href="/plan"
        className={`${SECTION} group flex items-center justify-between gap-4 transition duration-300 hover:-translate-y-1 hover:border-white/25`}
      >
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ffd29a] to-[#ffb36b] text-[#3b1f3a]">
            <CalendarDays className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl text-white">Plan a letter or gift</p>
            <p className="mt-1 text-sm text-white/55">Choose the day we post it, and see what&apos;s already planned.</p>
          </div>
        </div>
        <ArrowRight
          className="h-5 w-5 shrink-0 text-white/60 transition group-hover:translate-x-1 group-hover:text-white"
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}