import { checkImageDataUrl } from "@/lib/social/socialRules";

export const SIGNATURE_TEXT_MAX = 60;

export type SignatureKind = "image" | "text";

export interface Signature {
  readonly kind: SignatureKind;
  /** Base64 data URL for drawn or uploaded signatures. Null for typed ones. */
  readonly data: string | null;
  /** The typed name. Null for image signatures. */
  readonly text: string | null;
}

export type SignatureCheck = { ok: true; value: Signature | null } | { ok: false; message: string };

/** Validates a signature before it is saved or used. Images get the same format and size checks as photos. */
export function checkSignature(input: unknown): SignatureCheck {
  if (input === null || input === undefined) return { ok: true, value: null };
  if (typeof input !== "object") return { ok: false, message: "That signature couldn't be read." };

  const candidate = input as { kind?: unknown; data?: unknown; text?: unknown };

  if (candidate.kind === "text") {
    const text = typeof candidate.text === "string" ? candidate.text.trim() : "";
    if (!text) return { ok: false, message: "Type your signature first." };
    if (text.length > SIGNATURE_TEXT_MAX) {
      return { ok: false, message: `Signatures can be up to ${SIGNATURE_TEXT_MAX} characters.` };
    }
    return { ok: true, value: { kind: "text", data: null, text } };
  }

  if (candidate.kind === "image") {
    const image = checkImageDataUrl(candidate.data);
    if (!image.ok) return { ok: false, message: image.message };
    if (!image.value) return { ok: false, message: "Draw or upload a signature first." };
    return { ok: true, value: { kind: "image", data: image.value, text: null } };
  }

  return { ok: false, message: "That signature type isn't supported." };
}

/** Rebuilds a signature from the three database columns. Returns null if the row has none. */
export function signatureFromColumns(
  kind: string | null | undefined,
  data: string | null | undefined,
  text: string | null | undefined,
): Signature | null {
  if (kind === "image" && data) return { kind: "image", data, text: null };
  if (kind === "text" && text) return { kind: "text", data: null, text };
  return null;
}