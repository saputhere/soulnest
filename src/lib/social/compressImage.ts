import { ALLOWED_IMAGE_TYPES, MAX_ORIGINAL_IMAGE_BYTES } from "./socialRules";

const MAX_SIDE_PX = 1600;
const JPEG_QUALITY = 0.85;

export class ImageError extends Error {}

/**
 * Checks the file, then shrinks it to a JPEG no larger than 1600px on its longest side.
 * Transparent areas become white. Returns a base64 data URL.
 */
export async function prepareImage(file: File): Promise<string> {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new ImageError("Only JPG, PNG, and WebP images are allowed.");
  }
  if (file.size > MAX_ORIGINAL_IMAGE_BYTES) {
    throw new ImageError("Images must be under 10 MB.");
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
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

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}