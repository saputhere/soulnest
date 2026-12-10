import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { syncPatreonMembersAction } from "./actions";
import { listPatronMembers, type AdminMember } from "@/lib/members/adminMembersRepository";
import { TIERS, type TierId } from "@/lib/membership/tiers";

type Filter = "all" | "active" | "none" | TierId;
const FILTERS: readonly Filter[] = ["all", "active", "free", "seed", "heart", "keepsake", "none"];

const CARD = "rounded-2xl border border-white/10 bg-white/[0.04] p-4";
const LABEL = "text-[11px] uppercase tracking-[0.18em] text-white/45";
const BUTTON =
  "rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-2.5 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5";
const NAV_LINK =
  "inline-flex items-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white";

type Params = Record<string, string | string[] | undefined>;

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function matches(member: AdminMember, filter: Filter): boolean {
  if (filter === "all") return true;
  if (filter === "active") return member.active;
  if (filter === "none") return member.tier === null;
  return member.tier === filter;
}

function tierName(tier: TierId | null): string {
  if (!tier) return "No active tier";
  return TIERS.find((item) => item.id === tier)?.name ?? tier;
}

function Banner({ params }: { readonly params: Params }) {
  if (params.error === "sync") {
    return (
      <p role="alert" className="rounded-2xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-200">
        The Patreon sync failed. Check that PATREON_CREATOR_ACCESS_TOKEN is set and has member read access.
      </p>
    );
  }
  if (typeof params.synced === "string") {
    return (
      <p role="status" className="rounded-2xl border border-[#b5f5da]/30 bg-[#b5f5da]/10 px-4 py-3 text-sm text-[#d9fbef]">
        Synced {params.synced} members.{" "}
        {typeof params.unmatched === "string" ? `${params.unmatched} not matched to a SoulNest account.` : ""}
      </p>
    );
  }
  return null;
}

async function MembersContent({ searchParams }: { readonly searchParams: Promise<Params> }) {
  await connection();

  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/");

  const params = await searchParams;
  const requested = typeof params.filter === "string" ? params.filter : "all";
  const filter: Filter = (FILTERS as readonly string[]).includes(requested) ? (requested as Filter) : "all";

  const members = await listPatronMembers();
  const active = members.filter((member) => member.active);
  const visible = members.filter((member) => matches(member, filter));

  return (
    <div className="space-y-8">
      <Banner params={params} />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={CARD}>
          <p className={LABEL}>Active members</p>
          <p className="mt-2 font-serif text-3xl text-white">{active.length}</p>
        </div>
        {TIERS.map((tier) => (
          <div key={tier.id} className={CARD}>
            <p className={LABEL}>
              {tier.name} · {tier.priceUsd === 0 ? "Free" : `$${tier.priceUsd}`}
            </p>
            <p className="mt-2 font-serif text-3xl text-white">
              {active.filter((member) => member.tier === tier.id).length}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filter members" className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <Link
              key={item}
              href={item === "all" ? "/admin/members" : `/admin/members?filter=${item}`}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition ${
                filter === item
                  ? "border-[#b5f5da]/60 bg-[#b5f5da]/15 text-white"
                  : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.08]"
              }`}
            >
              {item === "none" ? "No active tier" : item}
            </Link>
          ))}
        </nav>

        <form action={syncPatreonMembersAction}>
          <button type="submit" className={BUTTON}>
            Sync from Patreon
          </button>
        </form>
      </section>

      <div className="overflow-x-auto rounded-2xl border border-white/10 [scrollbar-width:thin]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-white/[0.05] text-[11px] uppercase tracking-[0.15em] text-white/50">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Patreon status</th>
              <th className="px-4 py-3 font-semibold">Pledge</th>
              <th className="px-4 py-3 font-semibold">Tier</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-white/50">
                  No members match this filter.
                </td>
              </tr>
            ) : (
              visible.map((member) => (
                <tr key={member.id} className="text-white/80">
                  <td className="px-4 py-3">{member.name}</td>
                  <td className="px-4 py-3 text-white/60">{member.email}</td>
                  <td className="px-4 py-3">{member.patronStatus ?? "Not linked"}</td>
                  <td className="px-4 py-3">{member.cents > 0 ? money(member.cents) : "-"}</td>
                  <td className="px-4 py-3">{tierName(member.tier)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-white/45">
        Patreon status and pledge are refreshed by the sync button, and also each time a member signs in with Patreon.
        Pledges are shown in USD.
      </p>
    </div>
  );
}

export default function AdminMembersPage({ searchParams }: { readonly searchParams: Promise<Params> }) {
  return (
    <div className="dark min-h-dvh bg-canvas text-ink">
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-6 sm:pt-8">
        <nav aria-label="Admin" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-[0.3em] text-white/50">Admin · Patreon members</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin" className={NAV_LINK}>
              Dashboard
            </Link>
            <Link href="/admin/access" className={NAV_LINK}>
              Access and library
            </Link>
            <Link href="/admin/packing" className={NAV_LINK}>
              Packing list
            </Link>
            <Link href="/" className={NAV_LINK}>
              Home
            </Link>
          </div>
        </nav>

        <h1 className="mt-8 font-serif text-4xl text-white">Patreon members</h1>

        <div className="mt-8">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-white/5" aria-busy="true" />}>
            <MembersContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}