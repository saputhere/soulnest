export const MAX_ORIGINAL_IMAGE_BYTES = 10 * 1024 * 1024;
/** Roughly 3 MB of image data after compression. Keeps each request under Vercel's body limit. */
export const MAX_STORED_IMAGE_CHARS = 4_000_000;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_MESSAGE_LENGTH = 1000;

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export type ImageCheck = { readonly ok: true; readonly value: string | null } | { readonly ok: false; readonly message: string };

/** Accepts only JPG, PNG, or WebP images stored as base64 data URLs. Anything else is rejected. */
export function checkImageDataUrl(value: unknown): ImageCheck {
  if (value === null || value === undefined || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, message: "That image couldn't be read." };
  if (value.length > MAX_STORED_IMAGE_CHARS) {
    return { ok: false, message: "That image is too large. Try a smaller photo." };
  }
  if (!DATA_URL.test(value)) return { ok: false, message: "Only JPG, PNG, and WebP images are allowed." };
  return { ok: true, value };
}