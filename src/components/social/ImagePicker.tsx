"use client";

import { ImagePlus, X } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { ImageError, prepareImage } from "@/lib/social/compressImage";

interface ImagePickerProps {
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
  readonly compact?: boolean;
}

export function ImagePicker({ value, onChange, compact = false }: ImagePickerProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      onChange(await prepareImage(file));
    } catch (caught) {
      setError(caught instanceof ImageError ? caught.message : "Couldn't prepare that image.");
    } finally {
      setBusy(false);
    }
  }

  if (value) {
    return (
      <div className="relative overflow-hidden rounded-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="Selected photo" className={`w-full object-cover ${compact ? "max-h-40" : "max-h-64"}`} />
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Remove photo"
          className="absolute right-2 top-2 rounded-full bg-[#241a40]/90 p-1.5 text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <label
        className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 px-4 text-sm text-white/70 transition hover:bg-white/5 ${
          compact ? "py-2" : "py-3"
        }`}
      >
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
        {busy ? "Preparing photo..." : "Add a photo (JPG, PNG, or WebP, under 10 MB)"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={handleFile}
          disabled={busy}
        />
      </label>
      {error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}