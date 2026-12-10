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
import type { AccessRule, AdminResult } from "@/lib/access/accessRules";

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
  readonly rule: AccessRule | null;
}

interface AccessPanelProps {
  readonly avatars: readonly AvatarItem[];
  readonly customStamps: readonly StampAdminItem[];
  readonly papers: readonly RuleItem[];
  readonly stamps: readonly RuleItem[];
}

const INPUT =
  "w-full min-w-0 rounded-xl border border-white/15 bg-[#1e1638]/80 px-3 py-2 text-sm text-white focus:border-[#b5f5da]/60 focus:outline-none";
const BUTTON =
  "rounded-full bg-gradient-to-r from-[#ff9e8a] to-[#ffd29a] px-5 py-2.5 text-sm font-semibold text-[#3b1f3a] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-40";
const SMALL_BUTTON =
  "rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-40";

const RULE_OPTIONS = [
  { value: "default", label: "Default (built-in rule)" },
  { value: "free", label: "Everyone (Free and up)" },
  { value: "seed", label: "Seed and up" },
  { value: "heart", label: "Heart and up" },
  { value: "keepsake", label: "Keepsake and up" },
  { value: "admin", label: "Admins only" },
] as const;

/** Reads a chosen PNG or JPEG, shrinks it, and returns it as a base64 data URL. */
async function fileToDataUrl(file: File, maxSide: number): Promise<string> {
  if (file.type !== "image/png" && file.type !== "image/jpeg") {
    throw new Error("Upload a PNG or JPEG picture.");
  }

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
  readonly buttonLabel: string;
  readonly maxSide: number;
  readonly upload: (formData: FormData) => Promise<AdminResult>;
}

function Uploader({ title, hint, buttonLabel, maxSide, upload }: UploaderProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const form = formRef.current;
    if (!form) return;

    const label = (form.elements.namedItem("label") as HTMLInputElement).value.trim();
    const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
    if (!label || !file) {
      setMessage({ status: "error", message: "Add a name and choose a picture." });
      return;
    }

    start(async () => {
      setMessage(null);
      try {
        const imageData = await fileToDataUrl(file, maxSide);
        const formData = new FormData();
        formData.set("label", label);
        formData.set("imageData", imageData);

        const result = await upload(formData);
        setMessage(result);
        if (result.status === "ok") form.reset();
      } catch (error) {
        setMessage({ status: "error", message: error instanceof Error ? error.message : "Upload failed." });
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
          Name
          <input name="label" maxLength={40} required className={INPUT} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-white/60">
          Picture (PNG or JPEG)
          <input
            name="file"
            type="file"
            accept="image/png,image/jpeg"
            required
            className="text-xs text-white/70 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "Uploading..." : buttonLabel}
        </button>
        {message ? (
          <p role="status" className={`text-xs ${message.status === "ok" ? "text-[#b5f5da]" : "text-rose-300"}`}>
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

function RuleRow({ item }: { readonly item: RuleItem }) {
  const [value, setValue] = useState<string>(item.rule ?? "default");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function change(next: string): void {
    setValue(next);
    setMessage(null);
    start(async () => {
      const formData = new FormData();
      formData.set("key", item.key);
      formData.set("rule", next);
      const result = await setRuleAction(formData);
      setMessage(result.message);
    });
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{item.label}</p>
        <p className="text-xs text-white/45">Built-in rule: {item.note}</p>
      </div>
      <div className="flex items-center gap-3">
        <select
          aria-label={`Who can use ${item.label}`}
          value={value}
          disabled={pending}
          onChange={(event) => change(event.target.value)}
          className={`${INPUT} w-auto`}
        >
          {RULE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {message ? (
          <span role="status" className="text-xs text-[#b5f5da]">
            {message}
          </span>
        ) : null}
      </div>
    </li>
  );
}

export function AccessPanel({ avatars, customStamps, papers, stamps }: AccessPanelProps) {
  return (
    <div className="space-y-8">
      <Section
        title="Profile picture library"
        hint="Members choose one of these as their profile picture. Pictures are saved as text inside the database."
      >
        <Uploader
          title="Add a picture"
          hint="Resized to 256 pixels automatically."
          buttonLabel="Add to library"
          maxSide={256}
          upload={uploadAvatarAction}
        />
        <AvatarManager avatars={avatars} />
      </Section>

      <Section title="Stamps" hint="Upload a stamp, then choose who can use it in the permissions below.">
        <Uploader
          title="Add a stamp"
          hint="Resized to 240 pixels automatically. A PNG with a transparent background looks best."
          buttonLabel="Add stamp"
          maxSide={240}
          upload={uploadStampAction}
        />
        <StampManager stamps={customStamps} />
      </Section>

      <Section
        title="Permissions"
        hint="Choose who can use each item. Default keeps the built-in rule. Admins always have everything."
      >
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Paper materials</h3>
          <ul className="space-y-2">
            {papers.map((item) => (
              <RuleRow key={item.key} item={item} />
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-white/50">Stamps</h3>
          <ul className="space-y-2">
            {stamps.map((item) => (
              <RuleRow key={item.key} item={item} />
            ))}
          </ul>
        </div>
      </Section>
    </div>
  );
}