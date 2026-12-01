import { NextResponse } from "next/server";
import { z } from "zod";
import { getViewer } from "@/lib/community/viewer";
import { addPenPalLetter, getPenPalStatus, listPenPalLetters } from "@/lib/social/penPalRepository";
import { checkImageDataUrl, MAX_MESSAGE_LENGTH } from "@/lib/social/socialRules";

const letterSchema = z.object({
  body: z.string().trim().max(MAX_MESSAGE_LENGTH),
  imageData: z.unknown().optional(),
});

export async function GET(): Promise<NextResponse> {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  return NextResponse.json({ messages: await listPenPalLetters(viewer.id) });
}

export async function POST(request: Request): Promise<NextResponse> {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = letterSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Letter is too long." }, { status: 400 });

  const image = checkImageDataUrl(parsed.data.imageData);
  if (!image.ok) return NextResponse.json({ error: image.message }, { status: 400 });

  if (!parsed.data.body && !image.value) {
    return NextResponse.json({ error: "Write a letter or add a photo." }, { status: 400 });
  }

  const status = await getPenPalStatus(viewer.id);
  if (status.status !== "matched") {
    return NextResponse.json({ error: "You don't have a pen pal yet." }, { status: 403 });
  }

  const sent = await addPenPalLetter(viewer.id, parsed.data.body, image.value);
  if (!sent) return NextResponse.json({ error: "Your pen pal link has ended." }, { status: 403 });

  return NextResponse.json({ status: "sent" }, { status: 201 });
}