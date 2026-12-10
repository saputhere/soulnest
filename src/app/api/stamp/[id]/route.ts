import { z } from "zod";
import { getCustomStampImage } from "@/lib/library/libraryRepository";

const SAFE_HEADERS = {
  "Cache-Control": "public, max-age=3600",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });

  const stamp = await getCustomStampImage(id);
  if (!stamp || !stamp.active) return new Response("Not found", { status: 404 });

  const match = /^data:(image\/(?:png|svg\+xml));base64,(.+)$/.exec(stamp.imageData);
  if (!match) return new Response("Not found", { status: 404 });

  const bytes = Buffer.from(match[2], "base64");
  return new Response(new Uint8Array(bytes), {
    headers: { ...SAFE_HEADERS, "Content-Type": match[1] },
  });
}