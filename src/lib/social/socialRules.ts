export const MAX_ORIGINAL_IMAGE_BYTES = 10 * 1024 * 1024;
/** Roughly 3 MB of image data after compression. Keeps each request under Vercel's body limit. */
export const MAX_STORED_IMAGE_CHARS = 4_000_000;
/** Profile photos are small: about 150 KB after compression. */
export const MAX_AVATAR_CHARS = 200_000;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_MESSAGE_LENGTH = 1000;

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

export type ImageCheck =
  | { readonly ok: true; readonly value: string | null }
  | { readonly ok: false; readonly message: string };

/** Reads the real format from the first bytes of the file, not from the label the browser sent. */
function sniffFormat(base64Head: string): "jpeg" | "png" | "webp" | null {
  const binary = atob(base64Head);
  const byte = (index: number) => binary.charCodeAt(index);

  if (byte(0) === 0xff && byte(1) === 0xd8 && byte(2) === 0xff) return "jpeg";
  if (binary.slice(1, 4) === "PNG" && byte(0) === 0x89) return "png";
  if (binary.slice(0, 4) === "RIFF" && binary.slice(8, 12) === "WEBP") return "webp";
  return null;
}

/** Accepts only JPG, PNG, or WebP images stored as base64 data URLs whose contents match the format. */
export function checkImageDataUrl(value: unknown): ImageCheck {
  if (value === null || value === undefined || value === "") return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false, message: "That image couldn't be read." };
  if (value.length > MAX_STORED_IMAGE_CHARS) {
    return { ok: false, message: "That image is too large. Try a smaller photo." };
  }

  const match = DATA_URL.exec(value);
  if (!match || match[2].length < 24) {
    return { ok: false, message: "Only JPG, PNG, and WebP images are allowed." };
  }

  const actual = sniffFormat(match[2].slice(0, 24));
  if (actual === null || actual !== match[1]) {
    return { ok: false, message: "That file isn't a valid image in the format it claims to be." };
  }

  return { ok: true, value };
}

/** Profile photos: the same checks as images, with a smaller size limit. */
export function checkAvatarDataUrl(value: unknown): ImageCheck {
  if (typeof value === "string" && value.length > MAX_AVATAR_CHARS) {
    return { ok: false, message: "Profile photos must be under about 150 KB. Try a smaller picture." };
  }
  return checkImageDataUrl(value);
}