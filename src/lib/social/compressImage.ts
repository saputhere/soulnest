import { ALLOWED_IMAGE_TYPES, MAX_ORIGINAL_IMAGE_BYTES } from "./socialRules";

const POST_SIDE_PX = 1600;
const AVATAR_SIDE_PX = 512;
const JPEG_QUALITY = 0.85;

export class ImageError extends Error {}

async function encode(file: File, maxSide: number): Promise<string> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageError("Only JPG, PNG, and WebP images are allowed.");
  }
  if (file.size > MAX_ORIGINAL_IMAGE_BYTES) {
    throw new ImageError("Images must be under 10 MB.");
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new ImageError("Your browser couldn't prepare this image.");
  }

  // Redrawing the image removes any hidden data the original file carried, and flattens transparency to white.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

/** Post and message photos, up to 1600px. */
export function prepareImage(file: File): Promise<string> {
  return encode(file, POST_SIDE_PX);
}

/** Profile photos, up to 512px. Square crop is applied in the uploader's preview. */
export function prepareAvatar(file: File): Promise<string> {
  return encode(file, AVATAR_SIDE_PX);
}