"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import {
  deleteAvatarAction,
  deleteCustomStampAction,
  setRuleAction,
  toggleCustomStampAction,
  uploadAvatarAction,
  uploadStampAction,
} from "@/app/admin/access/actions";
import type { AdminResult } from "@/lib/access/accessRules";
import { setCoinPriceAction } from "@/app/admin/access/coinPriceActions";

export interface AvatarItem {
  readonly id: string;
  readonly label: string;
  readonly imageData: string;
}

export interface StampAdminItem {
  readonly id: string;
  readonly label: string;
  readonly active: boolean;
  readonly imageData: string;
}

export interface RuleItem {
  readonly key: string;
  readonly label: string;
  readonly note: string;
  readonly rule: string | null;
  /** A small preview image, shown beside the label. */
  readonly thumb?: string;
  /** The coin price, when the item is set to Coins. */
  readonly coinPrice?: number | null;
}

interface AccessPanelProps {
  readonly avatars: readonly AvatarItem[];
  readonly customStamps: readonly StampAdminItem[];
  readonly papers: readonly RuleItem[];
  readonly stamps: readonly RuleItem[];
  readonly avatarRules: readonly RuleItem[];
  readonly features: readonly RuleItem[];
}

const INPUT =
  "w-full min-w-0 rounded-xl border border-white/15 bg-[#1e1638]/80 px-3 py-2 text-sm text-white focus:border-[#b5f5da]/60 focus:outline-none";
const BUTTON =
  "rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-2.5 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-40";
const SMALL_BUTTON =
  "rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-40";

/** Columns of the permissions grid. "Default" keeps the built-in rule for that item. */
const COLUMNS = [
  { value: "default", label: "Default" },
  { value: "free", label: "Everyone" },
  { value: "seed", label: "Seed+" },
  { value: "heart", label: "Heart+" },
  { value: "keepsake", label: "Keepsake+" },
  { value: "admin", label: "Admins only" },
  { value: "coins", label: "Coins" },  
] as const;

const TYPE_NAMES: Record<string, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPEG",
  "image/svg+xml": "SVG",
};

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file couldn't be read."));
    reader.readAsDataURL(file);
  });
}

/** Shrinks a PNG or JPEG onto a canvas and returns it as a base64 data URL. */
async function resizeRaster(file: File, maxSide: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("That picture couldn't be read."));
      element.src = url;
    });

    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't process pictures.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    return file.type === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.9);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Checks the file type, then returns it as a data URL. SVG is kept as it is, and rasters are resized. */
async function prepareImage(file: File, allowed: readonly string[], maxSide: number): Promise<string> {
  if (!allowed.includes(file.type)) {
    throw new Error(`Choose a ${allowed.map((type) => TYPE_NAMES[type] ?? type).join(" or ")} file.`);
  }
  if (file.type === "image/svg+xml") return readAsDataUrl(file);
  return resizeRaster(file, maxSide);
}

/** A readable name from a file name: "rose_pink-01.png" becomes "rose pink 01". */
function nameFromFile(file: File, fallback: string): string {
  const stem = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return (stem || fallback).slice(0, 40);
}

function Section({ title, hint, children }: { readonly title: string; readonly hint: string; readonly children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-[#241a40]/80 p-6 shadow-xl backdrop-blur">
      <h2 className="font-serif text-2xl text-white">{title}</h2>
      <p className="mt-1 text-sm text-white/55">{hint}</p>
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  );
}

interface UploaderProps {
  readonly title: string;
  readonly hint: string;
  readonly fileLabel: string;
  readonly buttonLabel: string;
  readonly accept: readonly string[];
  readonly maxSide: number;
  readonly fallbackName: string;
  readonly upload: (formData: FormData) => Promise<AdminResult>;
}

/** Uploads one file or many. Files are saved one at a time, so one bad file never stops the others. */
function Uploader({ title, hint, fileLabel, buttonLabel, accept, maxSide, fallbackName, upload }: UploaderProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState<AdminResult | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = formRef.current;
    if (!form) return;

    const prefix = (form.elements.namedItem("label") as HTMLInputElement).value.trim();
    const files = Array.from((form.elements.namedItem("files") as HTMLInputElement).files ?? []);
    if (files.length === 0) {
      setMessage({ status: "error", message: "Choose at least one file." });
      return;
    }

    start(async () => {
      setMessage(null);
      const failures: string[] = [];
      let added = 0;

      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        setProgress(`Uploading ${index + 1} of ${files.length}...`);

        try {
          const imageData = await prepareImage(file, accept, maxSide);
          const label = prefix
            ? `${prefix} ${files.length > 1 ? index + 1 : ""}`.trim().slice(0, 40)
            : nameFromFile(file, fallbackName);

          const formData = new FormData();
          formData.set("label", label);
          formData.set("imageData", imageData);

          const result = await upload(formData);
          if (result.status === "ok") {
            added += 1;
          } else {
            failures.push(`${file.name}: ${result.message}`);
          }
        } catch (error) {
          failures.push(`${file.name}: ${error instanceof Error ? error.message : "Upload failed."}`);
        }
      }

      setProgress(null);
      if (failures.length === 0) {
        setMessage({
          status: "ok",
          message: files.length === 1 ? "Added." : `Added ${added} of ${files.length}.`,
        });
        form.reset();
      } else {
        setMessage({
          status: "error",
          message: `Added ${added} of ${files.length}. Not added: ${failures.join(" | ")}`,
        });
      }
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div>
        <p className="font-semibold text-white">{title}</p>
        <p className="text-xs text-white/50">{hint}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs text-white/60">
          Name prefix (optional)
          <input name="label" maxLength={30} placeholder="Leave empty to use file names" className={INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/60">
          {fileLabel}
          <input
            name="files"
            type="file"
            multiple
            accept={accept.join(",")}
            required
            className="text-xs text-white/70 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? (progress ?? "Uploading...") : buttonLabel}
        </button>
        {message ? (
          <p role="status" className={`max-w-xl text-xs ${message.status === "ok" ? "text-[#b5f5da]" : "text-rose-300"}`}>
            {message.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

function AvatarManager({ avatars }: { readonly avatars: readonly AvatarItem[] }) {
  const [pending, start] = useTransition();

  function remove(id: string): void {
    if (!window.confirm("Remove this picture from the library? Members who already chose it keep it.")) return;
    start(async () => {
      const formData = new FormData();
      formData.set("id", id);
      await deleteAvatarAction(formData);
    });
  }

  if (avatars.length === 0) return <p className="text-sm text-white/50">No pictures in the library yet.</p>;

  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {avatars.map((avatar) => (
        <li key={avatar.id} className="space-y-2 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={avatar.imageData} alt={avatar.label} className="mx-auto aspect-square w-full rounded-full object-cover" />
          <p className="truncate text-xs text-white/70">{avatar.label}</p>
          <button type="button" disabled={pending} onClick={() => remove(avatar.id)} className={SMALL_BUTTON}>
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}

function StampManager({ stamps }: { readonly stamps: readonly StampAdminItem[] }) {
  const [pending, start] = useTransition();

  function toggle(stamp: StampAdminItem): void {
    start(async () => {
      const formData = new FormData();
      formData.set("id", stamp.id);
      formData.set("active", String(!stamp.active));
      await toggleCustomStampAction(formData);
    });
  }

  function remove(stamp: StampAdminItem): void {
    if (!window.confirm(`Delete the stamp "${stamp.label}"? Letters already sent with it keep showing a blank stamp.`)) return;
    start(async () => {
      const formData = new FormData();
      formData.set("id", stamp.id);
      await deleteCustomStampAction(formData);
    });
  }

  if (stamps.length === 0) return <p className="text-sm text-white/50">No uploaded stamps yet.</p>;

  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {stamps.map((stamp) => (
        <li key={stamp.id} className="space-y-2 text-center">
          <div className={`mx-auto aspect-[4/5] w-full overflow-hidden rounded-md ${stamp.active ? "" : "opacity-40 grayscale"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stamp.imageData} alt={stamp.label} className="h-full w-full object-contain" />
          </div>
          <p className="truncate text-xs text-white/70">{stamp.label}</p>
          <div className="flex justify-center gap-2">
            <button type="button" disabled={pending} onClick={() => toggle(stamp)} className={SMALL_BUTTON}>
              {stamp.active ? "Hide" : "Show"}
            </button>
            <button type="button" disabled={pending} onClick={() => remove(stamp)} className={SMALL_BUTTON}>
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A grid: one row per item, one column per tier. Choosing Coins shows a price box for that item. */
function RuleGrid({ items }: { readonly items: readonly RuleItem[] }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((item) => [item.key, item.rule ?? "default"])),
  );
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((item) => [item.key, item.coinPrice != null ? String(item.coinPrice) : ""])),
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function choose(key: string, value: string): void {
    const previous = values[key] ?? "default";
    setValues((current) => ({ ...current, [key]: value }));
    setError(null);
    setNotice(null);

    start(async () => {
      const formData = new FormData();
      formData.set("key", key);
      formData.set("rule", value);
      const result = await setRuleAction(formData);
      if (result.status !== "ok") {
        setValues((current) => ({ ...current, [key]: previous }));
        setError(result.message);
      } else if (value === "coins") {
        setNotice("Set a coin price on the item. Until then, it stays locked for everyone.");
      }
    });
  }

  function savePrice(key: string): void {
    setError(null);
    setNotice(null);
    start(async () => {
      const result = await setCoinPriceAction({ key, price: Number(prices[key] ?? "") });
      if (result.status === "ok") setNotice(result.message);
      else setError(result.message);
    });
  }

  if (items.length === 0) return <p className="text-sm text-white/50">Nothing here yet.</p>;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-2xl border border-white/10 [scrollbar-width:thin]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-white/[0.05] text-[11px] uppercase tracking-[0.12em] text-white/50">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Item
              </th>
              {COLUMNS.map((column) => (
                <th key={column.value} scope="col" className="px-2 py-3 text-center font-semibold">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {items.map((item) => {
              const current = values[item.key] ?? "default";
              return (
                <tr key={item.key} className="text-white/80">
                  <th scope="row" className="px-4 py-3 text-left font-normal">
                    <span className="flex items-center gap-3">
                      {item.thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.thumb} alt="" className="h-8 w-8 shrink-0 rounded-md object-contain" />
                      ) : null}
                      <span className="min-w-0">
                        <span className="block text-sm text-white">{item.label}</span>
                        <span className="block text-[11px] text-white/45">{item.note}</span>
                        {current === "coins" ? (
                          <span className="mt-2 flex flex-wrap items-center gap-2">
                            <input
                              aria-label={`Coin price for ${item.label}`}
                              inputMode="numeric"
                              value={prices[item.key] ?? ""}
                              placeholder="Coins"
                              onChange={(event) =>
                                setPrices((previous) => ({
                                  ...previous,
                                  [item.key]: event.target.value.replace(/[^0-9]/g, ""),
                                }))
                              }
                              className="w-24 rounded-lg border border-white/15 bg-[#1e1638]/80 px-2 py-1 text-xs text-white"
                            />
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => savePrice(item.key)}
                              className="rounded-full border border-white/20 px-3 py-1 text-xs text-white transition hover:bg-white/10 disabled:opacity-40"
                            >
                              Save price
                            </button>
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </th>
                  {COLUMNS.map((column) => {
                    const on = current === column.value;
                    return (
                      <td key={column.value} className="px-2 py-3 text-center">
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={`${item.label}: ${column.label}`}
                          disabled={pending}
                          onClick={() => choose(item.key, column.value)}
                          className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full border-2 transition disabled:opacity-50 ${
                            on ? "border-[#b5f5da] bg-[#b5f5da]" : "border-white/25 hover:border-white/60"
                          }`}
                        >
                          {on ? <span className="h-2 w-2 rounded-full bg-[#2a1f4a]" aria-hidden="true" /> : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-rose-300">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-xs text-[#b5f5da]">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

export function AccessPanel({ avatars, customStamps, papers, stamps, avatarRules, features }: AccessPanelProps) {
  return (
    <div className="space-y-8">
      <Section
        title="Profile picture library"
        hint="Members pick these from the Choose avatar pop-up. Select several files at once, then set which tiers can use each picture in the grid below."
      >
        <Uploader
          title="Add pictures"
          hint="PNG or JPEG. Resized to 256 pixels automatically. Hold Ctrl or Shift to select several files."
          fileLabel="Pictures (PNG or JPEG)"
          buttonLabel="Add to library"
          accept={["image/png", "image/jpeg"]}
          maxSide={256}
          fallbackName="Picture"
          upload={uploadAvatarAction}
        />
        <AvatarManager avatars={avatars} />
      </Section>

      <Section
        title="Stamps"
        hint="Upload PNG or SVG stamps only. SVG files containing scripts or links to other content are refused."
      >
        <Uploader
          title="Add stamps"
          hint="PNG is resized to 240 pixels. SVG is saved as it is. Select several files at once."
          fileLabel="Stamps (PNG or SVG)"
          buttonLabel="Add stamps"
          accept={["image/png", "image/svg+xml"]}
          maxSide={240}
          fallbackName="Stamp"
          upload={uploadStampAction}
        />
        <StampManager stamps={customStamps} />
      </Section>

      <Section
        title="Permissions"
        hint="Choose who can use each item. Default keeps the built-in rule. Admins always have everything."
      >
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Features</h3>
          <RuleGrid items={features} />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Profile pictures</h3>
          <RuleGrid items={avatarRules} />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Paper materials</h3>
          <RuleGrid items={papers} />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Stamps</h3>
          <RuleGrid items={stamps} />
        </div>
      </Section>
    </div>
  );
}