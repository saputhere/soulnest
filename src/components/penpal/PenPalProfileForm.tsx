"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { savePenPalProfileAction } from "@/app/account/pen-pal/profileActions";
import { BTN_PRIMARY } from "@/components/ui/buttonStyles";
import { COUNTRIES, type PenProfileInput } from "@/lib/penpal/penProfileRules";
import type { OwnPenProfile } from "@/lib/penpal/penPalProfileRepository";

interface PenPalProfileFormProps {
  readonly initial: OwnPenProfile | null;
}

const INPUT =
  "w-full min-w-0 rounded-xl border border-white/15 bg-[#1e1638]/80 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:border-[#b5f5da]/60 focus:outline-none [color-scheme:dark]";
const LABEL = "flex flex-col gap-1.5 text-xs text-white/60";

function Switch({ on, onToggle, label, hint }: { on: boolean; onToggle: () => void; label: string; hint: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.08]"
    >
      <span className="min-w-0">
        <span className="block text-sm text-white">{label}</span>
        <span className="block text-xs text-white/45">{hint}</span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-[#b5f5da]/70" : "bg-white/15"}`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#2a1f4a] transition-all ${on ? "left-[22px]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

export function PenPalProfileForm({ initial }: PenPalProfileFormProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [values, setValues] = useState<PenProfileInput>({
    country: initial?.country ?? "LK",
    postalCode: initial?.postalCode ?? "",
    city: initial?.city ?? "",
    line1: initial?.line1 ?? "",
    line2: initial?.line2 ?? "",
    phone: initial?.phone ?? "",
    showAddress: initial?.showAddress ?? false,
    showPhone: initial?.showPhone ?? false,
  });

  const country = COUNTRIES.find((item) => item.code === values.country) ?? COUNTRIES[0];

  function set<K extends keyof PenProfileInput>(key: K, value: PenProfileInput[K]): void {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setMessage(null);
    start(async () => {
      const result = await savePenPalProfileAction(values);
      setMessage({ tone: result.status === "ok" ? "ok" : "error", text: result.message });
      if (result.status === "ok") router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={LABEL}>
          Country
          <select
            value={values.country}
            onChange={(event) => set("country", event.target.value as PenProfileInput["country"])}
            className={INPUT}
          >
            {COUNTRIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className={LABEL}>
          Postal or ZIP code (required)
          <input
            value={values.postalCode}
            onChange={(event) => set("postalCode", event.target.value)}
            placeholder={country.hint}
            maxLength={12}
            required
            className={INPUT}
          />
          <span className="text-[11px] text-white/40">Used only to calculate delivery times.</span>
        </label>

        <label className={LABEL}>
          City or town (required)
          <input value={values.city} onChange={(event) => set("city", event.target.value)} maxLength={80} required className={INPUT} />
        </label>

        <label className={LABEL}>
          Phone (optional)
          <input
            value={values.phone}
            onChange={(event) => set("phone", event.target.value)}
            placeholder="+61 400 000 000"
            maxLength={25}
            className={INPUT}
          />
        </label>

        <label className={`${LABEL} sm:col-span-2`}>
          Home address, line 1 (required)
          <input value={values.line1} onChange={(event) => set("line1", event.target.value)} maxLength={120} required className={INPUT} />
        </label>

        <label className={`${LABEL} sm:col-span-2`}>
          Home address, line 2 (optional)
          <input value={values.line2} onChange={(event) => set("line2", event.target.value)} maxLength={120} className={INPUT} />
        </label>
      </div>

      <div className="space-y-3">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">Share with connected pen pals</p>
        <Switch
          on={values.showAddress}
          onToggle={() => set("showAddress", !values.showAddress)}
          label="Home address"
          hint="Off by default. Only accepted pen pals can see it."
        />
        <Switch
          on={values.showPhone}
          onToggle={() => set("showPhone", !values.showPhone)}
          label="Phone number"
          hint="Off by default. Only accepted pen pals can see it."
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p role="status" className={`text-sm ${message?.tone === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
          {message?.text}
        </p>
        <button type="submit" disabled={pending} className={BTN_PRIMARY}>
          {pending ? "Saving..." : initial ? "Save profile" : "Create pen pal account"}
        </button>
      </div>
    </form>
  );
}