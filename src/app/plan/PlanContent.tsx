import Link from "next/link";
import { connection } from "next/server";
import { Lock, MapPin, Package } from "lucide-react";
import { cancelDeliveryAction } from "@/app/account/actions";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { PlanDeliveryForm } from "@/components/account/PlanDeliveryForm";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import { siteContent } from "@/content/siteContent";
import { getAddress, listDeliveries } from "@/lib/account/accountRepository";
import { earliestSendDate, leadDaysFor, todayInColombo } from "@/lib/account/deliveryRules";
import { getViewer } from "@/lib/community/viewer";
import { getMembership } from "@/lib/members/membershipRepository";

const CARD = "rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur sm:p-8";

const STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  packed: "Packed",
  posted: "Posted",
  delivered: "Delivered",
  delayed: "Delayed in post",
  cancelled: "Cancelled",
};

function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export async function PlanContent() {
  await connection();

  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className={`${CARD} mt-10 text-center`}>
        <p className="font-serif text-2xl text-white">Sign in to plan a letter or gift.</p>
        <p className="mt-2 text-sm text-white/55">Use Patreon or a SoulNest account.</p>
        <div className="mt-6 flex justify-center">
          <AuthDialog redirectTo="/plan" />
        </div>
      </div>
    );
  }

  const [address, membership, deliveries] = await Promise.all([
    getAddress(viewer.id),
    getMembership(viewer.id),
    listDeliveries(viewer.id),
  ]);

  const today = todayInColombo();
  const isActive = viewer.isAdmin || membership.status === "active";
  const isDomestic = address?.isDomestic ?? false;
  const minDate = earliestSendDate(isDomestic, today);
  const leadDays = leadDaysFor(isDomestic);

  let blockedReason: string | null = null;
  if (!address) blockedReason = "Save your shipping address in My account first. We need it to post your parcel.";

  return (
    <div className="mt-10 space-y-8">
      {isActive ? (
        <section className={CARD}>
          <PlanDeliveryForm canSchedule={address !== null} minDate={minDate} leadDays={leadDays} blockedReason={blockedReason} />
          {!address ? (
            <Link href="/account" className={`${BTN_SECONDARY} mt-5`}>
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Add my address
            </Link>
          ) : null}
        </section>
      ) : (
        <section className={`${CARD} text-center`}>
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#ffd29a]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-white">Planning is for members</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/60">
            Subscribe on Patreon to plan letters and gifts. If you already subscribed, refresh your status from the
            community page.
          </p>
          <a href={siteContent.subscribeUrl} target="_blank" rel="noopener noreferrer" className={`${BTN_PRIMARY} mt-6`}>
            Subscribe on Patreon
          </a>
        </section>
      )}

      <section className={CARD}>
        <h2 className="flex items-center gap-2 font-serif text-2xl text-white">
          <Package className="h-5 w-5 text-[#b5f5da]" aria-hidden="true" />
          Your planned deliveries
        </h2>

        {deliveries.length === 0 ? (
          <p className="mt-4 text-sm text-white/55">Nothing planned yet.</p>
        ) : (
          <ul className="mt-6 divide-y divide-white/10">
            {deliveries.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">
                    {item.kind === "letter" ? "Letter" : "Gift"}
                    {item.occasion ? <span className="font-normal text-white/60"> · {item.occasion}</span> : null}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-white/65">{item.details}</p>
                  <p className="mt-1 text-xs text-white/45">
                    Post on {formatDate(item.sendOn)} · {STATUS_LABEL[item.status] ?? item.status}
                  </p>
                </div>

                {item.status === "scheduled" ? (
                  <form action={cancelDeliveryAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className={BTN_SECONDARY}>
                      Cancel
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}