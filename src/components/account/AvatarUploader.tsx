"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { removeAvatarAction, saveAvatarAction, type AvatarResult } from "@/app/account/avatarActions";
import { BTN_PRIMARY, BTN_SECONDARY } from "@/components/ui/buttonStyles";
import { ImageError, prepareAvatar } from "@/lib/social/compressImage";

interface AvatarUploaderProps {
  readonly current: string | null;
  readonly name: string;
}

export function AvatarUploader({ current, name }: AvatarUploaderProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AvatarResult | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    setResult(null);
    try {
      const dataUrl = await prepareAvatar(file);
      const saved = await saveAvatarAction(dataUrl);
      setResult(saved);
      if (saved.status === "ok") router.refresh();
    } catch (caught) {
      setResult({
        status: "error",
        message: caught instanceof ImageError ? caught.message : "Couldn't prepare that photo.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function remove(): Promise<void> {
    setBusy(true);
    const removed = await removeAvatarAction();
    setResult(removed);
    setBusy(false);
    if (removed.status === "ok") router.refresh();
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-white/15 bg-gradient-to-br from-[#ffd1e5] to-[#cfeaff] shadow-lg">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current} alt="Your profile photo" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-serif text-3xl font-semibold text-[#2a1f4a]">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 sm:items-start">
        <div className="flex flex-wrap gap-2">
          <label className={`${BTN_PRIMARY} cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            {busy ? "Saving..." : current ? "Change photo" : "Upload photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleFile}
              disabled={busy}
            />
          </label>
          {current ? (
            <button type="button" onClick={remove} disabled={busy} className={BTN_SECONDARY}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
        <p className="text-xs text-white/45">JPG, PNG, or WebP. Photos are cropped to a small square.</p>
        {result ? (
          <p role="status" className={`text-xs ${result.status === "error" ? "text-rose-300" : "text-[#b5f5da]"}`}>
            {result.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}