import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LEGAL_UPDATED, PRIVACY_SECTIONS } from "@/content/legalContent";
import { LegalPage } from "@/components/legal/LegalPage";

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Your privacy"
      title="Privacy policy"
      updated={LEGAL_UPDATED}
      sections={PRIVACY_SECTIONS}
      back={
        <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Home
        </Link>
      }
    />
  );
}